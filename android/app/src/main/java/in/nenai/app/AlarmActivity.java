package in.nenai.app;

import android.app.Activity;
import android.app.KeyguardManager;
import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.animation.ObjectAnimator;
import android.view.WindowManager;
import android.view.animation.AccelerateDecelerateInterpolator;
import android.widget.ImageView;
import android.widget.TextView;
import org.json.JSONObject;

/**
 * The full-screen dose alarm — shown over the lock screen, with the screen turned on.
 * The only ways out are Taken and Snooze; Back is deliberately dead, because a dose
 * dismissed by accident is a dose silently skipped.
 */
public class AlarmActivity extends Activity {
    private String key = "";
    private final Handler handler = new Handler(Looper.getMainLooper());
    private Runnable cutoff;

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        showOverLockScreen();
        setContentView(R.layout.activity_alarm);

        JSONObject spec = parse(getIntent());
        key = spec.optString("key");

        ((TextView) findViewById(R.id.alarm_time)).setText(timeOf(spec.optLong("at", System.currentTimeMillis())));
        ((TextView) findViewById(R.id.alarm_title)).setText(spec.optString("title", "Nenai"));
        ((TextView) findViewById(R.id.alarm_body)).setText(spec.optString("body", ""));

        TextView note = findViewById(R.id.alarm_note);
        String n = spec.optString("note", "");
        if (n.isEmpty()) note.setVisibility(android.view.View.GONE); else note.setText(n);

        // A drop for a medicine, a bell for a daily routine — recognisable before the words are read.
        ImageView illus = findViewById(R.id.alarm_illus);
        illus.setImageResource("act".equals(spec.optString("kind", "med"))
                ? R.drawable.illus_bell : R.drawable.illus_drop);
        pulse(illus);

        int snoozeMin = spec.optInt("snooze", 10);
        SwipeAnswerView swipe = findViewById(R.id.swipe);
        swipe.configure(getString(R.string.word_snooze, snoozeMin), getString(R.string.word_taken),
                new SwipeAnswerView.OnAnswer() {
                    @Override public void taken() { answer("taken"); }
                    @Override public void snooze() { answer("snooze"); }
                });

        // The ringer is already going (the receiver starts it so sound begins even if
        // the system refuses to launch this activity). Start it here too when launched
        // straight from the full-screen intent.
        AlarmRinger.start(this, spec.optString("sound"), spec.optBoolean("vibrate", true), spec.optBoolean("loud", true));

        int ringFor = spec.optInt("ringFor", 0);
        TextView status = findViewById(R.id.alarm_status);
        if (ringFor > 0) {
            status.setText(getString(R.string.ringing_for, ringFor / 60));
            cutoff = () -> { AlarmRinger.stop(); status.setText(R.string.ringing_stopped); };
            handler.postDelayed(cutoff, ringFor * 1000L);
        } else {
            status.setText(R.string.ringing_until_answered);
        }
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
    }

    /** A slow breath on the illustration, so the screen reads as live rather than frozen. */
    private void pulse(android.view.View v) {
        ObjectAnimator a = ObjectAnimator.ofPropertyValuesHolder(v,
                android.animation.PropertyValuesHolder.ofFloat("scaleX", 1f, 1.055f),
                android.animation.PropertyValuesHolder.ofFloat("scaleY", 1f, 1.055f));
        a.setDuration(1600);
        a.setRepeatMode(ObjectAnimator.REVERSE);
        a.setRepeatCount(ObjectAnimator.INFINITE);
        a.setInterpolator(new AccelerateDecelerateInterpolator());
        a.start();
    }

    private void answer(String how) {
        if (cutoff != null) handler.removeCallbacks(cutoff);
        ((SwipeAnswerView) findViewById(R.id.swipe)).freeze();
        AlarmRinger.stop();
        AlarmStore store = new AlarmStore(this);
        store.addAction(key, how);
        store.remove(key);
        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) nm.cancel(AlarmReceiver.NOTIF_ID);
        AlarmScheduler.rearm(this);
        finish();
    }

    /** Back must not dismiss a dose. */
    @Override
    public void onBackPressed() { /* intentionally ignored */ }

    @Override
    protected void onDestroy() {
        if (cutoff != null) handler.removeCallbacks(cutoff);
        super.onDestroy();
    }

    private void showOverLockScreen() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
            setShowWhenLocked(true);
            setTurnScreenOn(true);
            KeyguardManager km = (KeyguardManager) getSystemService(Context.KEYGUARD_SERVICE);
            if (km != null) km.requestDismissKeyguard(this, null);
        } else {
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED
                    | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON);
        }
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    }

    private JSONObject parse(Intent i) {
        try {
            String s = i == null ? null : i.getStringExtra("spec");
            if (s != null) return new JSONObject(s);
        } catch (Exception ignored) { }
        JSONObject n = new AlarmStore(this).next();
        return n == null ? new JSONObject() : n;
    }

    private String timeOf(long epoch) {
        java.util.Calendar c = java.util.Calendar.getInstance();
        c.setTimeInMillis(epoch);
        int h = c.get(java.util.Calendar.HOUR);
        return (h == 0 ? 12 : h) + ":" + String.format(java.util.Locale.US, "%02d", c.get(java.util.Calendar.MINUTE))
                + (c.get(java.util.Calendar.AM_PM) == java.util.Calendar.AM ? " am" : " pm");
    }
}
