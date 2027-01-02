package com.yared.hymntracker;

import android.content.Intent;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "PlaybackNotification")
public class PlaybackNotificationPlugin extends Plugin implements PlaybackService.ControlListener {

    @Override
    public void load() {
        PlaybackService.setControlListener(this);
    }

    @Override
    protected void handleOnDestroy() {
        if(myRun!=null){
            final String token=myRun;
            PlaybackService.cancelPending(token);
            main.post(()->PlaybackService.control(token,"stop",0));
        }
        synchronized(this){for(java.io.File f:writing.values())f.delete();writing.clear();}
        PlaybackService.removeControlListener(this);
        super.handleOnDestroy();
    }

    @PluginMethod
    public void update(PluginCall call) {
        String title = call.getString("title", "Yared Hymn Tracker");
        boolean playing = Boolean.TRUE.equals(call.getBoolean("playing", false));
        boolean modeActive = Boolean.TRUE.equals(call.getBoolean("modeActive", false));
        String statusText = call.getString("statusText", "");
        Intent intent = new Intent(getContext(), PlaybackService.class);
        intent.setAction(PlaybackService.ACTION_UPDATE);
        intent.putExtra(PlaybackService.EXTRA_TITLE, title);
        intent.putExtra(PlaybackService.EXTRA_PLAYING, playing);
        intent.putExtra(PlaybackService.EXTRA_MODE_ACTIVE, modeActive);
        intent.putExtra(PlaybackService.EXTRA_STATUS_TEXT, statusText);
        try {
            ContextCompat.startForegroundService(getContext(), intent);
        } catch (IllegalStateException | SecurityException ex) {
            call.reject("Android did not allow a background playback notification", ex);
            return;
        }
        call.resolve();
    }

    @PluginMethod
    public void stop(PluginCall call) {
        Intent intent = new Intent(getContext(), PlaybackService.class);
        getContext().stopService(intent);
        call.resolve();
    }

    @Override
    public void onControl(String action) {
        JSObject data = new JSObject();
        if (PlaybackService.ACTION_PLAY.equals(action)) {
            notifyListeners("play", data);
        } else if (PlaybackService.ACTION_PAUSE.equals(action)) {
            notifyListeners("pause", data);
        } else if (PlaybackService.ACTION_NEXT.equals(action)) {
            notifyListeners("next", data);
        } else if (PlaybackService.ACTION_PREV.equals(action)) {
            notifyListeners("previous", data);
        } else if (PlaybackService.ACTION_MODE_NEXT.equals(action)) {
            notifyListeners("modenext", data);
        } else if (PlaybackService.ACTION_MODE_PREV.equals(action)) {
            notifyListeners("modeprev", data);
        }
    }
    // A WebView blob URL is private to the renderer. Transfer one bounded
    // chunk at a time to a private cache file; only generated IDs are accepted.
    private final java.util.HashMap<String,java.io.File> writing = new java.util.HashMap<>();
    private final android.os.Handler main = new android.os.Handler(android.os.Looper.getMainLooper());
    private volatile boolean visible = true;
    private volatile String myRun;
    private static String id(PluginCall call) {
        String token=call.getString("token","");
        if(!token.matches("[a-zA-Z0-9_-]{6,70}"))throw new IllegalArgumentException("Invalid session");
        return token;
    }
    @PluginMethod public synchronized void appendLesson(PluginCall call){
        try{
            String token=id(call);
            java.io.File dir=getContext().getCacheDir();
            java.io.File f=writing.get(token);
            if(f==null){
                if(!Boolean.TRUE.equals(call.getBoolean("first",false)))throw new java.io.IOException("Missing lesson");
                f=java.io.File.createTempFile("lesson-", ".media",dir);writing.put(token,f);
            }
            byte[] bytes=android.util.Base64.decode(call.getString("chunk",""),android.util.Base64.DEFAULT);
            if(bytes.length>524288||f.length()+bytes.length>512L*1024*1024)throw new java.io.IOException("Too large");
            try(java.io.FileOutputStream out=new java.io.FileOutputStream(f,true)){out.write(bytes);}
            call.resolve();
        }catch(Exception e){call.reject("Could not prepare local lesson",e);}
    }
    @PluginMethod public synchronized void beginLesson(PluginCall call){
        java.io.File file=null;
        try{
            String token=id(call);
            file=writing.remove(token);
            String remote=call.getString("remote","");
            if(file==null){
                java.net.URL url=new java.net.URL(remote);
                if(!"https".equals(url.getProtocol()) || url.getUserInfo()!=null) throw new java.io.IOException("Unsupported link");
            } else if(file.length()!=call.getData().optLong("size",-1))throw new java.io.IOException("Incomplete audio");
            Intent intent=new Intent(getContext(),PlaybackService.class);
            intent.setAction(PlaybackService.ACTION_LESSON);
            intent.putExtra("token",token);
            PlaybackService.pending.put(token,new PlaybackService.Config(call.getData(),file));
            myRun=token;
            ContextCompat.startForegroundService(getContext(),intent);
            call.resolve();
        }catch(Exception e){
            PlaybackService.pending.remove(call.getString("token",""));
            if(file!=null)file.delete();
            call.reject("Could not start background teaching",e);
        }
    }
    @PluginMethod public synchronized void lessonControl(PluginCall call){
        String token=call.getString("token","");
        String action=call.getString("action","");
        if("stop".equals(action)){
            java.io.File file=writing.remove(token);
            if(file!=null)file.delete();
            if(token.equals(myRun))myRun=null;
            PlaybackService.cancelPending(token);
        }
        double value=call.getData().optDouble("value",0);
        main.post(()->PlaybackService.control(token,action,value));
        call.resolve();
    }
    @Override public boolean wantsTicks(){return visible;}
    @Override protected void handleOnPause(){visible=false;}
    @Override protected void handleOnResume(){
        visible=true;
        main.post(()->{ if(myRun!=null)PlaybackService.control(myRun,"sync",0); });
    }
    @Override public void onLesson(JSObject data) {
        if(visible || !"time".equals(data.optString("event"))) notifyListeners("lesson",data);
    }
    @PluginMethod public void hearStart(PluginCall call){
        Intent ask=new Intent(android.speech.RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        ask.putExtra(android.speech.RecognizerIntent.EXTRA_LANGUAGE_MODEL,android.speech.RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        ask.putExtra(android.speech.RecognizerIntent.EXTRA_LANGUAGE,"en-US");
        ask.putExtra(android.speech.RecognizerIntent.EXTRA_PREFER_OFFLINE,true);
        ask.putExtra(android.speech.RecognizerIntent.EXTRA_PROMPT,"Say Start to continue this section");
        try{ startActivityForResult(call,ask,"heardStart"); }
        catch(Exception e){call.reject("Speech input unavailable",e);}
    }
    @com.getcapacitor.annotation.ActivityCallback
    private void heardStart(PluginCall call, androidx.activity.result.ActivityResult result){
        if(call==null)return;
        Intent answer=result.getData();
        java.util.ArrayList<String> list=answer==null?null:answer.getStringArrayListExtra(android.speech.RecognizerIntent.EXTRA_RESULTS);
        JSObject value=new JSObject();
        value.put("text",result.getResultCode()==android.app.Activity.RESULT_OK&&list!=null&&!list.isEmpty()?list.get(0):"");
        call.resolve(value);
    }

}
