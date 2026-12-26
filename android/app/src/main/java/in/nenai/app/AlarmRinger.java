package in.nenai.app;

import android.content.Context;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.VibratorManager;

/**
 * The ringing itself. It loops until stop() is called — a dose alarm that falls silent
 * by itself reads exactly like one that was already answered.
 */
final class AlarmRinger {
    private static MediaPlayer player;
    private static Vibrator vibrator;

    private AlarmRinger() { }

    static synchronized void start(Context c, String sound, boolean vibrate, boolean loud) {
        stop();
        try {
            Uri uri = resolve(c, sound);
            MediaPlayer mp = new MediaPlayer();
            mp.setDataSource(c, uri);
            // USAGE_ALARM rides the alarm stream, which silent mode and Do Not Disturb
            // do not mute — the whole point of "ring in silent mode".
            mp.setAudioAttributes(new AudioAttributes.Builder()
                    .setUsage(loud ? AudioAttributes.USAGE_ALARM : AudioAttributes.USAGE_NOTIFICATION)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .build());
            mp.setLooping(true);
            mp.prepare();
            mp.start();
            player = mp;

            if (loud) {
                AudioManager am = (AudioManager) c.getSystemService(Context.AUDIO_SERVICE);
                if (am != null && am.getStreamVolume(AudioManager.STREAM_ALARM) == 0) {
                    am.setStreamVolume(AudioManager.STREAM_ALARM,
                            Math.max(1, am.getStreamMaxVolume(AudioManager.STREAM_ALARM) / 2), 0);
                }
            }
        } catch (Throwable ignored) { }

        if (!vibrate) return;
        try {
            Vibrator v;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                VibratorManager vm = (VibratorManager) c.getSystemService(Context.VIBRATOR_MANAGER_SERVICE);
                v = vm == null ? null : vm.getDefaultVibrator();
            } else {
                v = (Vibrator) c.getSystemService(Context.VIBRATOR_SERVICE);
            }
            if (v == null) return;
            long[] pattern = { 0, 500, 700 };
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                v.vibrate(VibrationEffect.createWaveform(pattern, 0));
            } else {
                v.vibrate(pattern, 0);
            }
            vibrator = v;
        } catch (Throwable ignored) { }
    }

    static synchronized void stop() {
        if (player != null) {
            try { player.stop(); } catch (Throwable ignored) { }
            try { player.release(); } catch (Throwable ignored) { }
            player = null;
        }
        if (vibrator != null) {
            try { vibrator.cancel(); } catch (Throwable ignored) { }
            vibrator = null;
        }
    }

    /** The chosen tone from res/raw, falling back to the system alarm sound. */
    private static Uri resolve(Context c, String sound) {
        if (sound != null && !sound.isEmpty()) {
            int id = c.getResources().getIdentifier(sound, "raw", c.getPackageName());
            if (id != 0) return Uri.parse("android.resource://" + c.getPackageName() + "/" + id);
        }
        Uri u = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM);
        return u != null ? u : RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION);
    }
}
