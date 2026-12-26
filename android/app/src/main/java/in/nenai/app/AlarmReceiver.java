package in.nenai.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import androidx.core.app.NotificationCompat;
import org.json.JSONObject;

/** Fired by AlarmManager at dose time. Shows the alarm, then arms the next dose. */
public class AlarmReceiver extends BroadcastReceiver {
    static final String CH_ALARM = "nenai.alarm";
    static final String CH_NOTIFY = "nenai.reminder";
    static final int NOTIF_ID = 7301;

    static final String ACTION_TAKEN = "in.nenai.app.TAKEN";
    static final String ACTION_SNOOZE = "in.nenai.app.SNOOZE";
    static final String ACTION_STOP = "in.nenai.app.STOP";

    @Override
    public void onReceive(Context c, Intent intent) {
        String action = intent.getAction();
        AlarmStore store = new AlarmStore(c);

        if (ACTION_TAKEN.equals(action) || ACTION_SNOOZE.equals(action) || ACTION_STOP.equals(action)) {
            String key = intent.getStringExtra(AlarmScheduler.EXTRA_KEY);
            AlarmRinger.stop();
            NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) nm.cancel(NOTIF_ID);
            if (key != null && !ACTION_STOP.equals(action)) {
                store.addAction(key, ACTION_TAKEN.equals(action) ? "taken" : "snooze");
                store.remove(key);
            }
            AlarmScheduler.rearm(c);
            return;
        }

        String key = intent.getStringExtra(AlarmScheduler.EXTRA_KEY);
        JSONObject spec = key == null ? null : store.find(key);
        if (spec == null) spec = store.next();
        if (spec == null) return;

        key = spec.optString("key");
        ensureChannels(c);
        boolean full = "full".equals(spec.optString("mode", "notify"));

        if (full) {
            AlarmRinger.start(c, spec.optString("sound"), spec.optBoolean("vibrate", true), spec.optBoolean("loud", true));
            Intent ui = new Intent(c, AlarmActivity.class)
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP)
                    .putExtra("spec", spec.toString());
            try { c.startActivity(ui); } catch (Throwable ignored) { }
        }

        // Always post the notification too: from Android 10 a background app may not be
        // allowed to start an activity, and the full-screen intent is what gets it through.
        c.getSystemService(NotificationManager.class).notify(NOTIF_ID, build(c, spec, full));

        // This dose has had its moment; arm whatever comes next.
        store.remove(key);
        AlarmScheduler.rearm(c);
    }

    private Notification build(Context c, JSONObject spec, boolean full) {
        String key = spec.optString("key");
        String title = spec.optString("title", "Nenai");
        String body = spec.optString("body", "");
        String note = spec.optString("note", "");
        String text = note.isEmpty() ? body : body + " · " + note;

        Intent open = new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        int f = PendingIntent.FLAG_UPDATE_CURRENT
                | (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M ? PendingIntent.FLAG_IMMUTABLE : 0);

        NotificationCompat.Builder b = new NotificationCompat.Builder(c, full ? CH_ALARM : CH_NOTIFY)
                .setSmallIcon(android.R.drawable.ic_popup_reminder)
                .setContentTitle(title)
                .setContentText(text)
                .setStyle(new NotificationCompat.BigTextStyle().bigText(text))
                .setPriority(NotificationCompat.PRIORITY_MAX)
                .setCategory(NotificationCompat.CATEGORY_ALARM)
                .setAutoCancel(false)
                .setOngoing(full)
                .setContentIntent(PendingIntent.getActivity(c, 2001, open, f))
                .addAction(0, "Taken", action(c, ACTION_TAKEN, key, 2002))
                .addAction(0, "Snooze", action(c, ACTION_SNOOZE, key, 2003));

        if (full) {
            Intent ui = new Intent(c, AlarmActivity.class)
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    .putExtra("spec", spec.toString());
            b.setFullScreenIntent(PendingIntent.getActivity(c, 2004, ui, f), true);
        }
        return b.build();
    }

    private PendingIntent action(Context c, String act, String key, int req) {
        Intent i = new Intent(c, AlarmReceiver.class).setAction(act).putExtra(AlarmScheduler.EXTRA_KEY, key);
        int f = PendingIntent.FLAG_UPDATE_CURRENT
                | (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M ? PendingIntent.FLAG_IMMUTABLE : 0);
        return PendingIntent.getBroadcast(c, req, i, f);
    }

    static void ensureChannels(Context c) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        if (nm == null) return;

        NotificationChannel alarm = new NotificationChannel(CH_ALARM, "Dose alarms", NotificationManager.IMPORTANCE_HIGH);
        alarm.setDescription("Full-screen alarm when a dose is due");
        alarm.setBypassDnd(true);
        alarm.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        alarm.setSound(null, null); // AlarmRinger owns the looping sound
        alarm.enableVibration(false);
        nm.createNotificationChannel(alarm);

        NotificationChannel notify = new NotificationChannel(CH_NOTIFY, "Reminders", NotificationManager.IMPORTANCE_HIGH);
        notify.setDescription("Quieter reminders for lubricants and daily activities");
        notify.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        nm.createNotificationChannel(notify);
    }
}
