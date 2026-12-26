package in.nenai.app;

import android.annotation.SuppressLint;
import android.app.AlarmManager;
import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.core.app.NotificationManagerCompat;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import org.json.JSONArray;
import org.json.JSONObject;

/** The bridge the web layer uses to hand its schedule to Android. */
@CapacitorPlugin(name = "NenaiAlarm")
public class AlarmPlugin extends Plugin {

    @PluginMethod
    public void schedule(PluginCall call) {
        JSArray arr = call.getArray("alarms");
        JSONArray out = new JSONArray();
        if (arr != null) {
            for (int i = 0; i < arr.length(); i++) {
                JSONObject o = arr.optJSONObject(i);
                if (o != null) out.put(o);
            }
        }
        Context c = getContext();
        AlarmReceiver.ensureChannels(c);
        new AlarmStore(c).setAlarms(out);
        AlarmScheduler.rearm(c);

        JSObject ret = new JSObject();
        ret.put("count", out.length());
        call.resolve(ret);
    }

    @PluginMethod
    public void cancelAll(PluginCall call) {
        new AlarmStore(getContext()).setAlarms(new JSONArray());
        AlarmScheduler.cancelAll(getContext());
        call.resolve();
    }

    @PluginMethod
    public void drainActions(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("actions", toArray(new AlarmStore(getContext()).drainActions()));
        call.resolve(ret);
    }

    @PluginMethod
    public void permissions(PluginCall call) {
        call.resolve(state());
    }

    @SuppressLint("BatteryLife")
    @PluginMethod
    public void requestPermissions(PluginCall call) {
        Context c = getContext();
        // Exact alarms: Android 12–13 need the user to grant it in Settings.
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
            if (am != null && !am.canScheduleExactAlarms()) {
                try {
                    c.startActivity(new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM,
                            Uri.parse("package:" + c.getPackageName()))
                            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
                } catch (Throwable ignored) { }
                call.resolve(state());
                return;
            }
        }
        if (!NotificationManagerCompat.from(c).areNotificationsEnabled()) {
            try {
                c.startActivity(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
                        .putExtra(Settings.EXTRA_APP_PACKAGE, c.getPackageName())
                        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            } catch (Throwable ignored) { }
            call.resolve(state());
            return;
        }
        // Android 14+ does not auto-grant full-screen intents to a sideloaded app, so the
        // alarm screen is refused and the dose quietly degrades to a heads-up notification.
        // This is the one permission that decides whether Nenai behaves like an alarm clock.
        if (Build.VERSION.SDK_INT >= 34 && !canFullScreen(c)) {
            try {
                c.startActivity(new Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT,
                        Uri.parse("package:" + c.getPackageName()))
                        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            } catch (Throwable ignored) { }
        }
        call.resolve(state());
    }

    @PluginMethod
    public void preview(PluginCall call) {
        AlarmRinger.start(getContext(), call.getString("sound", ""), Boolean.TRUE.equals(call.getBoolean("vibrate", true)), true);
        new android.os.Handler(android.os.Looper.getMainLooper()).postDelayed(AlarmRinger::stop, 2500);
        call.resolve();
    }

    private JSObject state() {
        Context c = getContext();
        boolean exact = true;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
            exact = am != null && am.canScheduleExactAlarms();
        }
        JSObject o = new JSObject();
        o.put("exactAlarm", exact);
        o.put("notifications", NotificationManagerCompat.from(c).areNotificationsEnabled());
        o.put("fullScreen", canFullScreen(c));
        return o;
    }

    /** Whether the OS will let the alarm screen take over the display. */
    private boolean canFullScreen(Context c) {
        if (Build.VERSION.SDK_INT < 34) return true;
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        return nm != null && nm.canUseFullScreenIntent();
    }

    /** Rebuilt field by field: JSObject.fromJSONObject throws, and these are three known keys. */
    private JSArray toArray(JSONArray a) {
        JSArray out = new JSArray();
        for (int i = 0; i < a.length(); i++) {
            JSONObject o = a.optJSONObject(i);
            if (o == null) continue;
            JSObject j = new JSObject();
            j.put("key", o.optString("key"));
            j.put("action", o.optString("action"));
            j.put("at", o.optLong("at"));
            out.put(j);
        }
        return out;
    }
}
