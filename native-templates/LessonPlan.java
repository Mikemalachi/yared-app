package com.yared.hymntracker;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** The section cursor also runs when the WebView is suspended. All times in ms. */
final class LessonPlan {
    final boolean continuous, phrases;
    final int group, repeats;
    final long[] starts, ends;
    int index, done, sinceReview, every;
    long at, length, duration, extra, beginning, reviewStart, reviewEnd;
    boolean review, periodic, blind, blindEnabled;
    float speed;

    LessonPlan(JSONObject cfg) throws JSONException {
        continuous = "continuous".equals(cfg.getString("pane"));
        phrases = "phrases".equals(cfg.getString("subMode"));
        duration = cfg.getLong("duration");
        group = Math.max(1, cfg.optInt("group",1));
        repeats = Math.max(1,cfg.optInt("repeats",1));
        index = cfg.optInt("index");
        at = cfg.getLong("at");
        length = cfg.getLong("length");
        extra = Math.max(0,cfg.optLong("extra"));
        speed = (float)Math.min(2,Math.max(.5,cfg.optDouble("speed",1)));
        sinceReview = Math.max(0,cfg.optInt("since"));
        every = Math.max(0,cfg.optInt("every"));
        beginning = cfg.optLong("beginning");
        review = cfg.optBoolean("review");
        periodic = cfg.optBoolean("periodic");
        reviewStart = cfg.optLong("reviewStart");
        reviewEnd = cfg.optLong("reviewEnd");
        blindEnabled = cfg.optBoolean("blindEnabled");
        done = Math.min(repeats-1, Math.max(0,cfg.optInt("done")));
        blind = continuous && !review && blindEnabled && done%2==1;
        JSONArray parts = cfg.optJSONArray("sections");
        int n = phrases && parts!=null ? parts.length() : 0;
        starts = new long[n]; ends = new long[n];
        for (int i=0;i<n;i++) {
            JSONArray part = parts.getJSONArray(i);
            starts[i] = part.getLong(0);
            ends[i] = part.getLong(1);
            if (starts[i]<0 || starts[i]>=ends[i]) throw new IllegalArgumentException("Invalid phrase");
        }
        if (phrases) select(index);
        if (at<0 || length<20 || at>=duration || start()<0 || end()<=start()) {
            throw new IllegalArgumentException("Outside recording");
        }
    }
    private void select(int i) {
        if (i < 0 || i >= starts.length) throw new IllegalArgumentException("Unknown phrase");
        index=i;
        at=starts[i];
        length=Math.max(20,ends[i+Math.min(group,ends.length-i)-1]-at);
    }
    long start() { return review ? reviewStart : at; }
    long end() { return Math.min(duration,review ? reviewEnd : at+length); }
    long gap() { return Math.max(0,Math.round((end()-start())/(double)speed)+extra); }
    private void beginReview(long from,boolean auto) {
        review=true;
        periodic=auto;
        reviewEnd=Math.min(duration,at+length);
        reviewStart=from>=0 && from<reviewEnd-15 ? from : 0;
        done=0;
        blind=false;
    }
    void fromStart() { beginReview(0,false); }
    private boolean move(int dir) {
        if (phrases) {
            if (dir>0 && (group>=starts.length-index || starts[index+group]>=duration-15)) return false;
            select(Math.max(0,index+dir*group));
        } else {
            if (dir>0 && at+length>=duration-15) return false;
            at=Math.max(0,at+dir*length);
        }
        return true;
    }
    void step(int dir) {
        done=0; blind=false;
        if (dir>0 && review && periodic) { review=false;periodic=false;move(1);return; }
        if (dir>0 && !continuous && every>0 && ++sinceReview>=every) {
            sinceReview=0;beginReview(beginning,true);return;
        }
        if (review && !phrases) {
            reviewEnd=Math.min(duration,Math.max(reviewStart+length,reviewEnd+dir*length));
        } else if (move(dir) && review) {
            reviewEnd=Math.min(duration,Math.max(reviewStart+20,at+length));
        }
    }
    /** One completed response interval. False means that all repeats are complete. */
    boolean afterGap() {
        if (!continuous) return true;
        if (++done<repeats) {
            blind=blindEnabled && !review && done%2==1;
            return true;
        }
        done=0; blind=false;
        if (!periodic && every>0 && ++sinceReview>=every) {
            sinceReview=0;beginReview(beginning,true);return true;
        }
        review=periodic=false;
        return move(1);
    }
}
