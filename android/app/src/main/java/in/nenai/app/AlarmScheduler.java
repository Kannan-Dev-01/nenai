package in.nenai.app;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import org.json.JSONObject;

/**
 * Arms exactly one OS alarm — the next dose — and re-arms the following one when it fires.
 *
 * Scheduling the whole week up front would burn through the platform's alarm quota and
 * go stale the moment the schedule is edited. One live alarm, re-armed on every fire,
 * boot and edit, stays correct and costs nothing.
 */
final class AlarmScheduler {
    static final String ACTION_FIRE = "in.nenai.app.FIRE";
    static final String EXTRA_KEY = "key";

    private AlarmScheduler() { }

    static PendingIntent intentFor(Context c, String key) {
        Intent i = new Intent(c, AlarmReceiver.class).setAction(ACTION_FIRE).putExtra(EXTRA_KEY, key);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT
                | (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M ? PendingIntent.FLAG_IMMUTABLE : 0);
        return PendingIntent.getBroadcast(c, 1001, i, flags);
    }

    /** Cancel whatever is armed and arm the earliest future dose, if any. */
    static void rearm(Context c) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;

        AlarmStore store = new AlarmStore(c);
        JSONObject next = store.next();
        PendingIntent pi = intentFor(c, next == null ? "" : next.optString("key"));

        if (next == null) {
            am.cancel(pi);
            return;
        }
        long at = next.optLong("at");

        // setAlarmClock is the only scheduling that Doze never defers and that needs no
        // SCHEDULE_EXACT_ALARM grant on Android 12+. A missed steroid dose is exactly the
        // user-visible alarm it is meant for.
        try {
            Intent show = new Intent(c, MainActivity.class);
            int flags = PendingIntent.FLAG_UPDATE_CURRENT
                    | (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M ? PendingIntent.FLAG_IMMUTABLE : 0);
            PendingIntent showPi = PendingIntent.getActivity(c, 1002, show, flags);
            am.setAlarmClock(new AlarmManager.AlarmClockInfo(at, showPi), pi);
        } catch (SecurityException e) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
            } else {
                am.setExact(AlarmManager.RTC_WAKEUP, at, pi);
            }
        }
    }

    static void cancelAll(Context c) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (am != null) am.cancel(intentFor(c, ""));
    }
}
