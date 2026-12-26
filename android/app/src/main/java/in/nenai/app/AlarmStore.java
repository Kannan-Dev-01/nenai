package in.nenai.app;

import android.content.Context;
import android.content.SharedPreferences;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * The alarm queue, outside the WebView.
 *
 * The web layer hands over the next week of unanswered doses; this keeps them so the
 * receiver and the boot receiver can re-arm without the app ever having been opened.
 * Answers tapped on the lock screen queue up here until the web layer next runs.
 */
final class AlarmStore {
    private static final String PREFS = "nenai.alarms";
    private static final String K_ALARMS = "alarms";
    private static final String K_ACTIONS = "actions";

    private final SharedPreferences sp;

    AlarmStore(Context c) {
        sp = c.getApplicationContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    JSONArray alarms() {
        try {
            return new JSONArray(sp.getString(K_ALARMS, "[]"));
        } catch (Exception e) {
            return new JSONArray();
        }
    }

    void setAlarms(JSONArray arr) {
        sp.edit().putString(K_ALARMS, arr.toString()).apply();
    }

    /** The earliest alarm still in the future, or null. */
    JSONObject next() {
        long now = System.currentTimeMillis();
        JSONArray a = alarms();
        JSONObject best = null;
        for (int i = 0; i < a.length(); i++) {
            JSONObject o = a.optJSONObject(i);
            if (o == null) continue;
            long at = o.optLong("at", 0);
            if (at <= now) continue;
            if (best == null || at < best.optLong("at", Long.MAX_VALUE)) best = o;
        }
        return best;
    }

    JSONObject find(String key) {
        JSONArray a = alarms();
        for (int i = 0; i < a.length(); i++) {
            JSONObject o = a.optJSONObject(i);
            if (o != null && key.equals(o.optString("key"))) return o;
        }
        return null;
    }

    /** Drop one dose once it has been answered or fired, so it is never re-armed. */
    void remove(String key) {
        JSONArray a = alarms();
        JSONArray out = new JSONArray();
        for (int i = 0; i < a.length(); i++) {
            JSONObject o = a.optJSONObject(i);
            if (o != null && !key.equals(o.optString("key"))) out.put(o);
        }
        setAlarms(out);
    }

    void addAction(String key, String action) {
        try {
            JSONArray a = new JSONArray(sp.getString(K_ACTIONS, "[]"));
            JSONObject o = new JSONObject();
            o.put("key", key);
            o.put("action", action);
            o.put("at", System.currentTimeMillis());
            a.put(o);
            sp.edit().putString(K_ACTIONS, a.toString()).apply();
        } catch (Exception ignored) { }
    }

    JSONArray drainActions() {
        JSONArray a;
        try {
            a = new JSONArray(sp.getString(K_ACTIONS, "[]"));
        } catch (Exception e) {
            a = new JSONArray();
        }
        sp.edit().putString(K_ACTIONS, "[]").apply();
        return a;
    }
}
