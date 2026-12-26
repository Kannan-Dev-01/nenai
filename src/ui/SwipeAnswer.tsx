import { useCallback, useEffect, useRef, useState } from 'react';

const COMMIT_AT = 0.62;

/**
 * One knob in the middle: drag right to take the dose, left to snooze.
 *
 * An alarm goes off next to a sleeping person, so a button is the wrong control — a knuckle
 * or a pocket dismisses it without anyone reading it, and a dismissed dose looks exactly like
 * a taken one. A deliberate drag cannot happen by accident.
 */
export function SwipeAnswer(
  { snoozeWord, takenWord, onTaken, onSnooze }:
  { snoozeWord: string; takenWord: string; onTaken: () => void; onSnooze: () => void },
) {
  const track = useRef<HTMLDivElement>(null);
  const [x, setX] = useState(0);
  const [done, setDone] = useState(false);
  const drag = useRef<{ grab: number } | null>(null);
  const [sway, setSway] = useState(0);

  const travel = () => Math.max(1, ((track.current?.clientWidth ?? 0) - 68) / 2 - 8);
  const frac = x / travel();

  // A small sway both ways, so the knob reads as draggable in either direction.
  useEffect(() => {
    if (done) return;
    let alive = true;
    const t = setInterval(() => {
      if (drag.current) return;
      setSway(12);
      setTimeout(() => alive && setSway(-12), 550);
      setTimeout(() => alive && setSway(0), 1100);
    }, 2400);
    return () => { alive = false; clearInterval(t); };
  }, [done]);

  const end = useCallback(() => {
    drag.current = null;
    const max = travel();
    const f = x / max;
    if (f >= COMMIT_AT || f <= -COMMIT_AT) {
      const taken = f > 0;
      setDone(true);
      setX(taken ? max : -max);
      try { navigator.vibrate?.(30); } catch { /* ignore */ }
      setTimeout(taken ? onTaken : onSnooze, 110);
    } else setX(0);
  }, [x, onTaken, onSnooze]);

  const tone = frac > 0.04 ? 'var(--accent)' : frac < -0.04 ? 'var(--fg-dim)' : 'var(--fg-faint)';
  const ink = frac > 0.04 ? 'var(--accent-ink)' : frac < -0.04 ? 'var(--bg)' : 'var(--fg)';
  const glyph = frac > 0.04 ? '✓' : frac < -0.04 ? '⏲' : '↔';

  return (
    <div
      ref={track}
      className="swipe"
      role="group"
      aria-label={`Drag right for ${takenWord}, left for ${snoozeWord}`}
      onPointerDown={(e) => {
        if (done) return;
        (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
        const r = track.current!.getBoundingClientRect();
        drag.current = { grab: (e.clientX - r.left - r.width / 2) - x };
      }}
      onPointerMove={(e) => {
        if (!drag.current || done) return;
        const r = track.current!.getBoundingClientRect();
        const max = travel();
        setX(Math.max(-max, Math.min(e.clientX - r.left - r.width / 2 - drag.current.grab, max)));
      }}
      onPointerUp={end}
      onPointerCancel={end}
    >
      <span className="end" style={{ opacity: frac > 0 ? Math.max(0.25, 1 - frac * 2) : 1 }}>◂&nbsp;&nbsp;{snoozeWord}</span>
      <span className="end" style={{ opacity: frac < 0 ? Math.max(0.25, 1 + frac * 2) : 1 }}>{takenWord}&nbsp;&nbsp;▸</span>
      <span
        className="knob"
        style={{
          background: tone,
          color: ink,
          transform: `translateX(${(x || sway)}px)`,
          transition: drag.current ? 'background .12s' : 'transform .22s ease, background .12s',
        }}
      >{glyph}</span>
    </div>
  );
}

/** A drop for a medicine, a bell for a routine — recognisable before the words are read. */
export function AlarmIllustration({ kind }: { kind: 'med' | 'act' }) {
  return (
    <svg className="illus" viewBox="0 0 200 200" role="img" aria-hidden="true">
      <circle cx="100" cy="100" r="94" fill="none" stroke="var(--accent)" strokeWidth="2" opacity="0.16" />
      <circle cx="100" cy="100" r="76" fill="none" stroke="var(--accent)" strokeWidth="2" opacity="0.3" />
      <circle cx="100" cy="100" r="56" fill="var(--accent)" opacity="0.1" />
      {kind === 'med' ? (
        <>
          <path d="M100,60 C100,60 72,94 72,112 A28,28 0 1,0 128,112 C128,94 100,60 100,60 Z" fill="var(--accent)" />
          <ellipse cx="88" cy="108" rx="7" ry="9" fill="#fff" opacity="0.38" />
        </>
      ) : (
        <>
          <path d="M100,58 C85,58 75,70 75,85 L75,105 L65,120 L135,120 L125,105 L125,85 C125,70 115,58 100,58 Z" fill="var(--accent)" />
          <path d="M90,128 A10,10 0 0,0 110,128 Z" fill="var(--accent)" />
          <path d="M96,48 a4,4 0 1,1 8,0 l0,10 l-8,0 Z" fill="var(--accent)" />
        </>
      )}
    </svg>
  );
}
