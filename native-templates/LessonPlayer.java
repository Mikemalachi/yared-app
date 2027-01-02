package com.yared.hymntracker;

import android.content.*;
import android.media.*;
import android.os.*;
import android.support.v4.media.MediaMetadataCompat;
import android.support.v4.media.session.MediaSessionCompat;
import android.support.v4.media.session.PlaybackStateCompat;
import com.getcapacitor.JSObject;
import java.io.File;
import java.util.Locale;
import org.json.JSONObject;

/** Main-looper owner of a single Teacher/Continuous run. No WebView timers. */
final class LessonPlayer {
    private final PlaybackService host;
    final String token;
    final LessonPlan plan;
    final File local;
    private final Handler clock = new Handler(Looper.getMainLooper());
    private final MediaPlayer player = new MediaPlayer();
    private final AudioManager audio;
    private final AudioAttributes attrs = new AudioAttributes.Builder()
        .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).setUsage(AudioAttributes.USAGE_MEDIA).build();
    private final PowerManager.WakeLock bridgeLock;
    private AudioFocusRequest focusRequest;
    private final AudioManager.OnAudioFocusChangeListener focus = change -> {
        if (change<0) clock.post(()->command("pause",0));
    };
    private boolean focused, ended, ready, seeking, playing, waiting, held, registered;
    private long position, gapEnd, sleepAt, lastTick, seekTarget, serial;
    private Long nextSeek;
    private MediaSessionCompat session;
    private ToneGenerator tones;
    private boolean cues;
    private final Runnable watch = this::tick;
    private final Runnable alarm = () -> { if(!expired())setAlarm(); };
    private final BroadcastReceiver unplug = new BroadcastReceiver() {
        @Override public void onReceive(Context c,Intent i) { command("pause",0); }
    };

    LessonPlayer(PlaybackService owner, JSONObject cfg, File file) throws Exception {
        host=owner;local=file;
        token=cfg.getString("token");
        plan=new LessonPlan(cfg);
        position=cfg.optLong("position",plan.start());
        sleepAt=cfg.optLong("sleepAt");
        cues=cfg.optBoolean("cues",true);
        held=cfg.optBoolean("held");
        audio=(AudioManager)host.getSystemService(Context.AUDIO_SERVICE);
        PowerManager pm=(PowerManager)host.getSystemService(Context.POWER_SERVICE);
        bridgeLock=pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK,"Yared:LessonInterval");
        bridgeLock.setReferenceCounted(false);
    }
    void prepare(String title,String remote) throws Exception {
        session=new MediaSessionCompat(host,"YaredLesson");
        session.setCallback(new MediaSessionCompat.Callback(){
            @Override public void onPlay(){command("resume",0);}
            @Override public void onPause(){command("pause",0);}
            @Override public void onStop(){command("stop",0);}
            @Override public void onSkipToPrevious(){command("previous",0);}
            @Override public void onSkipToNext(){command("next",0);}
            @Override public void onSeekTo(long pos){command("seek",pos);}
        },clock);
        session.setMetadata(new MediaMetadataCompat.Builder()
            .putString(MediaMetadataCompat.METADATA_KEY_TITLE,title)
            .putString(MediaMetadataCompat.METADATA_KEY_ARTIST,plan.continuous?"Continuous":"Teacher")
            .putLong(MediaMetadataCompat.METADATA_KEY_DURATION,plan.duration).build());
        session.setActive(true);
        IntentFilter f=new IntentFilter(AudioManager.ACTION_AUDIO_BECOMING_NOISY);
        if (Build.VERSION.SDK_INT>=33) host.registerReceiver(unplug,f,Context.RECEIVER_NOT_EXPORTED);
        else host.registerReceiver(unplug,f);
        registered=true;
        if(!held) holdFor(60000);
        player.setAudioAttributes(attrs);
        player.setWakeMode(host,PowerManager.PARTIAL_WAKE_LOCK);
        player.setOnErrorListener((mp,what,extra)->{exit("failure");return true;});
        player.setOnPreparedListener(mp->{
            if(ended)return;
            ready=true;
            if(mp.getDuration()>0)plan.duration=Math.min(plan.duration,mp.getDuration());
            if(plan.start()>=plan.end()){exit("failure");return;}
            if(held) publish("state"); else seek(position);
        });
        player.setOnSeekCompleteListener(mp->{
            if(ended||!seeking)return;
            seeking=false;
            if(nextSeek!=null){long target=nextSeek;nextSeek=null;seek(target);return;}
            if(held)return;
            position=seekTarget;
            play();
        });
        player.setOnCompletionListener(mp->{if(!ended&&playing&&!seeking&&!waiting&&!held) gap();});
        if(local!=null)player.setDataSource(local.getAbsolutePath());else player.setDataSource(remote);
        player.prepareAsync();
        publish("state");setAlarm();
        clock.postDelayed(()->{if(!ready&&!ended)exit("failure");},60000);
    }
    MediaSessionCompat.Token mediaToken(){return session!=null?session.getSessionToken():null;}
    private boolean takeFocus() {
        if(focused)return true;
        if(Build.VERSION.SDK_INT>=26) {
            focusRequest=new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN)
                .setAudioAttributes(attrs).setWillPauseWhenDucked(true).setOnAudioFocusChangeListener(focus,clock).build();
            focused=audio.requestAudioFocus(focusRequest)==AudioManager.AUDIOFOCUS_REQUEST_GRANTED;
        } else focused=audio.requestAudioFocus(focus,AudioManager.STREAM_MUSIC,AudioManager.AUDIOFOCUS_GAIN)==AudioManager.AUDIOFOCUS_REQUEST_GRANTED;
        return focused;
    }
    private void abandon(){
        if(focused) {
            if(Build.VERSION.SDK_INT>=26)audio.abandonAudioFocusRequest(focusRequest);
            else audio.abandonAudioFocus(focus);
            focused=false;
        }
    }
    private void holdFor(long ms) {
        bridgeLock.acquire(Math.max(1000,Math.min(600000,ms)));
    }
    private void releaseLock() { if(bridgeLock.isHeld())bridgeLock.release(); }
    private void setAlarm(){
        clock.removeCallbacks(alarm);
        if(sleepAt>0)clock.postDelayed(alarm,Math.max(0,sleepAt-System.currentTimeMillis()));
    }
    private boolean expired(){
        if(sleepAt<=0||System.currentTimeMillis()<sleepAt)return false;
        sleepAt=0;pause();return true;
    }
    private void seek(long target) {
        if(ended)return;
        long t=Math.max(plan.start(),Math.min(plan.end()-1,target));
        position=t;
        if(!ready||held){if(!held)holdFor(60000);publish("state");return;}
        if(expired())return;
        if(seeking){nextSeek=t;return;}
        try{
            holdFor(35000);
            if(playing)player.pause();
            playing=false;waiting=false;clock.removeCallbacks(watch);
            seeking=true;seekTarget=t;
            long id=++serial;
            if(Build.VERSION.SDK_INT>=26)player.seekTo(t,MediaPlayer.SEEK_CLOSEST);
            else player.seekTo((int)t);
            clock.postDelayed(()->{if(!ended&&seeking&&id==serial)exit("failure");},30000);
            publish("state");
        }catch(RuntimeException bad){exit("failure");}
    }
    private void play(){
        if(held||ended||expired())return;
        try{
            if(!takeFocus()){pause();return;}
            float v=plan.blind?0:1;player.setVolume(v,v);
            player.setPlaybackParams(player.getPlaybackParams().setSpeed(plan.speed));
            player.start();playing=true;waiting=false;
            releaseLock();publish("state");
            clock.removeCallbacks(watch);clock.postDelayed(watch,20);
        }catch(RuntimeException bad){exit("failure");}
    }
    private void beep(boolean begin){
        if(!cues)return;
        try{
            if(tones==null)tones=new ToneGenerator(AudioManager.STREAM_MUSIC,35);
            tones.startTone(begin?ToneGenerator.TONE_PROP_ACK:ToneGenerator.TONE_PROP_BEEP,110);
        }catch(RuntimeException ignored){}
    }
    private void gap(){
        if(ended||held||waiting||!playing)return;
        try{
            long ms=plan.gap();
            holdFor(ms+12000);
            if(player.isPlaying())player.pause();
            position=plan.end();playing=false;waiting=true;
            gapEnd=SystemClock.elapsedRealtime()+ms;
            beep(false);publish("state");
            clock.removeCallbacks(watch);clock.postDelayed(watch,Math.min(ms,240000));
        }catch(RuntimeException bad){exit("failure");}
    }
    private void tick(){
        if(ended||held||expired())return;
        try{
            long now=SystemClock.elapsedRealtime();
            if(waiting){
                long left=gapEnd-now;
                if(left>0){holdFor(left+12000);clock.postDelayed(watch,Math.min(left,240000));return;}
                waiting=false;
                if(!plan.afterGap()){exit("finished");return;}
                beep(true);seek(plan.start());return;
            }
            if(!playing||seeking)return;
            position=player.getCurrentPosition();
            long left=plan.end()-position;
            if(left<=10){gap();return;}
            if(now-lastTick>=270){if(host.wantsTicks())publish("time");lastTick=now;}
            clock.postDelayed(watch,Math.max(12,Math.min(140,(long)(left/plan.speed)-9)));
        }catch(RuntimeException bad){exit("failure");}
    }
    private void pause(){
        if(ended)return;
        clock.removeCallbacks(watch);
        if(playing){try{position=player.getCurrentPosition();player.pause();}catch(RuntimeException ignored){}}
        if(waiting||position>=plan.end()-15)position=plan.start();
        held=true;waiting=false;playing=false;nextSeek=null;
        releaseLock();abandon();publish("state");
    }
    void command(String action,double value) {
        if(ended)return;
        try{
            switch(action) {
                case "stop": exit("stopped");break;
                case "pause": pause();break;
                case "resume":
                    if(!held)return;
                    if(sleepAt>0&&sleepAt<=System.currentTimeMillis())sleepAt=0;
                    held=false;seek(position);break;
                case "next": case "previous": case "beginning": case "again":
                    if(action.equals("beginning"))plan.fromStart();
                    else if(!action.equals("again"))plan.step(action.equals("next")?1:-1);
                    waiting=false;seek(plan.start());break;
                case "seek": waiting=false;seek((long)value);break;
                case "speed":
                    plan.speed=(float)Math.min(2,Math.max(.5,value));
                    if(playing)player.setPlaybackParams(player.getPlaybackParams().setSpeed(plan.speed));break;
                case "sleep": sleepAt=(long)value;setAlarm();break;
                case "cues": cues=value!=0;break;
                case "blind": plan.blindEnabled=value!=0;break;
                case "every": plan.every=(int)value;break;
                case "origin": plan.beginning=(long)value;break;
                case "sync": publish("state");break;
            }
        }catch(RuntimeException bad){exit("failure");}
    }
    private static String fmt(long ms){
        return String.format(Locale.ROOT,"%d:%02d",ms/60000,ms/1000%60);
    }
    void publish(String event) {
        boolean running=!held&&!ended;
        String label=held?"Paused":waiting?"Your turn":!ready?"Loading":plan.blind?"Recall":plan.continuous?"Continuous":"Teacher";
        String detail=label+" · "+fmt(plan.start())+"–"+fmt(plan.end())+
            (plan.review?" · Review":"")+(plan.continuous?" · "+(plan.done+1)+"/"+plan.repeats:"");
        if(session!=null&&!"time".equals(event)) {
            int state=ended?PlaybackStateCompat.STATE_STOPPED:held?PlaybackStateCompat.STATE_PAUSED:!ready?PlaybackStateCompat.STATE_BUFFERING:PlaybackStateCompat.STATE_PLAYING;
            session.setPlaybackState(new PlaybackStateCompat.Builder().setActions(
                PlaybackStateCompat.ACTION_PLAY|PlaybackStateCompat.ACTION_PAUSE|PlaybackStateCompat.ACTION_PLAY_PAUSE|
                PlaybackStateCompat.ACTION_SKIP_TO_NEXT|PlaybackStateCompat.ACTION_SKIP_TO_PREVIOUS|PlaybackStateCompat.ACTION_STOP)
                .setState(state,position,playing?plan.speed:0).build());
        }
        JSObject data=new JSObject();
        data.put("token",token);data.put("event",event);data.put("position",position);
        data.put("held",held);data.put("ready",ready);data.put("waiting",waiting);
        data.put("remaining",waiting?Math.max(0,gapEnd-SystemClock.elapsedRealtime()):0L);
        data.put("playing",playing);data.put("at",plan.at);data.put("length",plan.length);
        data.put("index",plan.index);data.put("done",plan.done);data.put("since",plan.sinceReview);
        data.put("review",plan.review);data.put("periodic",plan.periodic);
        data.put("reviewStart",plan.reviewStart);data.put("reviewEnd",plan.reviewEnd);data.put("blind",plan.blind);
        host.lessonUpdate(this,data,running,detail);
    }
    void exit(String reason) {
        if(ended)return;
        ended=true;playing=false;waiting=false;
        clock.removeCallbacksAndMessages(null);
        if(registered){host.unregisterReceiver(unplug);registered=false;}
        player.release();releaseLock();abandon();
        if(tones!=null)tones.release();
        if(local!=null)local.delete();
        if(session!=null){session.setActive(false);session.release();session=null;}
        publish(reason);
    }
}
