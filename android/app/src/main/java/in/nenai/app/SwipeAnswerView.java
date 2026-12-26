package in.nenai.app;

import android.animation.ArgbEvaluator;
import android.animation.ValueAnimator;
import android.content.Context;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.util.AttributeSet;
import android.view.Gravity;
import android.view.HapticFeedbackConstants;
import android.view.MotionEvent;
import android.widget.FrameLayout;
import android.widget.TextView;

/**
 * One knob in the middle: drag it right to take the dose, left to snooze.
 *
 * A dose alarm goes off next to a sleeping person, so a button is the wrong control — it is
 * dismissed by a knuckle or a pocket without anyone reading it, and a dismissed dose looks
 * exactly like a taken one. A deliberate drag cannot happen by accident, and it is the
 * gesture every phone already uses to answer a call.
 */
public class SwipeAnswerView extends FrameLayout {

    public interface OnAnswer { void taken(); void snooze(); }

    private static final float COMMIT_AT = 0.62f;   // fraction of the travel either way

    private static final int TONE_TAKEN = Color.parseColor("#F0A830");
    private static final int INK_TAKEN = Color.parseColor("#20160A");
    private static final int TONE_SNOOZE = Color.parseColor("#93A2B2");
    private static final int INK_SNOOZE = Color.parseColor("#0D1218");
    private static final int TONE_REST = Color.parseColor("#44546A");
    private static final int INK_REST = Color.parseColor("#E8EEF4");

    private TextView leftEnd, rightEnd, knob;
    private OnAnswer listener;
    private final ArgbEvaluator argb = new ArgbEvaluator();
    private float travel = 0f;
    private boolean dragging = false, done = false;
    private float grabOffset = 0f;
    private int knobSize;
    private ValueAnimator hint;

    public SwipeAnswerView(Context c) { this(c, null); }
    public SwipeAnswerView(Context c, AttributeSet a) { super(c, a); init(); }

    private int dp(float v) { return Math.round(v * getResources().getDisplayMetrics().density); }

    private void init() {
        int h = dp(84), pad = dp(8);
        knobSize = h - pad * 2;

        GradientDrawable track = new GradientDrawable();
        track.setCornerRadius(h / 2f);
        track.setColor(Color.parseColor("#151D26"));
        track.setStroke(dp(1), Color.parseColor("#2B3745"));
        setBackground(track);

        leftEnd = end(Gravity.START | Gravity.CENTER_VERTICAL, dp(20));
        rightEnd = end(Gravity.END | Gravity.CENTER_VERTICAL, dp(20));

        knob = new TextView(getContext());
        knob.setGravity(Gravity.CENTER);
        knob.setTextSize(25f);
        LayoutParams kp = new LayoutParams(knobSize, knobSize, Gravity.CENTER);
        addView(knob, kp);

        setClickable(true);
        setFocusable(true);
    }

    private TextView end(int gravity, int inset) {
        TextView t = new TextView(getContext());
        t.setTextSize(14.5f);
        t.setTextColor(Color.parseColor("#6B7988"));
        t.setTypeface(t.getTypeface(), android.graphics.Typeface.BOLD);
        LayoutParams lp = new LayoutParams(LayoutParams.WRAP_CONTENT, LayoutParams.WRAP_CONTENT, gravity);
        lp.leftMargin = inset; lp.rightMargin = inset;
        addView(t, lp);
        return t;
    }

    public void configure(String snoozeWord, String takenWord, OnAnswer l) {
        listener = l;
        leftEnd.setText("◂  " + snoozeWord);
        rightEnd.setText(takenWord + "  ▸");
        paintKnob(0f);
    }

    /** Knob colour and glyph follow the drag, so the outcome is obvious before letting go. */
    private void paintKnob(float frac) {
        int tone, ink; String glyph;
        if (frac > 0.04f) {
            tone = (Integer) argb.evaluate(Math.min(1f, frac / COMMIT_AT), TONE_REST, TONE_TAKEN);
            ink = INK_TAKEN; glyph = "✓";
        } else if (frac < -0.04f) {
            tone = (Integer) argb.evaluate(Math.min(1f, -frac / COMMIT_AT), TONE_REST, TONE_SNOOZE);
            ink = INK_SNOOZE; glyph = "⏲";
        } else {
            tone = TONE_REST; ink = INK_REST; glyph = "↕";
        }
        GradientDrawable k = new GradientDrawable();
        k.setShape(GradientDrawable.OVAL);
        k.setColor(tone);
        knob.setBackground(k);
        knob.setTextColor(ink);
        knob.setText(glyph);
        leftEnd.setAlpha(frac > 0 ? Math.max(0.25f, 1f - frac * 2f) : 1f);
        rightEnd.setAlpha(frac < 0 ? Math.max(0.25f, 1f + frac * 2f) : 1f);
    }

    @Override
    protected void onLayout(boolean changed, int l, int t, int r, int b) {
        super.onLayout(changed, l, t, r, b);
        travel = (getWidth() - knobSize) / 2f - dp(8);
        if (hint == null && travel > 0) startHint();
    }

    /** A small sway both ways, so the knob reads as draggable in either direction. */
    private void startHint() {
        hint = ValueAnimator.ofFloat(0f, dp(12), 0f, -dp(12), 0f);
        hint.setDuration(2200);
        hint.setStartDelay(700);
        hint.setRepeatCount(ValueAnimator.INFINITE);
        hint.addUpdateListener(a -> {
            if (!dragging && !done) knob.setTranslationX((float) a.getAnimatedValue());
        });
        hint.start();
    }

    @Override
    public boolean onTouchEvent(MotionEvent e) {
        if (done || travel <= 0) return super.onTouchEvent(e);
        switch (e.getActionMasked()) {
            case MotionEvent.ACTION_DOWN:
                dragging = true;
                getParent().requestDisallowInterceptTouchEvent(true);
                grabOffset = (e.getX() - getWidth() / 2f) - knob.getTranslationX();
                return true;

            case MotionEvent.ACTION_MOVE: {
                if (!dragging) return true;
                float x = clamp(e.getX() - getWidth() / 2f - grabOffset);
                knob.setTranslationX(x);
                paintKnob(x / travel);
                return true;
            }

            case MotionEvent.ACTION_UP:
            case MotionEvent.ACTION_CANCEL: {
                dragging = false;
                float frac = knob.getTranslationX() / travel;
                if (frac >= COMMIT_AT) commit(true);
                else if (frac <= -COMMIT_AT) commit(false);
                else springBack();
                return true;
            }
        }
        return super.onTouchEvent(e);
    }

    private float clamp(float x) { return Math.max(-travel, Math.min(x, travel)); }

    private void commit(boolean taken) {
        done = true;
        if (hint != null) hint.cancel();
        performHapticFeedback(HapticFeedbackConstants.LONG_PRESS);
        paintKnob(taken ? 1f : -1f);
        knob.animate().translationX(taken ? travel : -travel).setDuration(110).withEndAction(() -> {
            if (listener == null) return;
            if (taken) listener.taken(); else listener.snooze();
        }).start();
    }

    private void springBack() {
        knob.animate().translationX(0f).setDuration(220).withEndAction(() -> paintKnob(0f)).start();
        paintKnob(0f);
    }

    public void freeze() {
        done = true;
        if (hint != null) hint.cancel();
        setAlpha(0.4f);
    }

    @Override
    protected void onDetachedFromWindow() {
        if (hint != null) hint.cancel();
        super.onDetachedFromWindow();
    }
}
