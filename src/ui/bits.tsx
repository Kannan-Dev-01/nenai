import { useEffect, type ReactNode } from 'react';
import type { Item } from '../domain/types';
import { isMed } from '../domain/types';
import { fmt } from '../domain/time';

export const DORDER = [1, 2, 3, 4, 5, 6, 0];
export const DNAME = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

export function Dot({ item, big }: { item: Item; big?: boolean }) {
  if (isMed(item)) {
    return <span className="cap" style={{ background: `var(${item.capVar})`, ...(big ? { width: 26, height: 26, borderWidth: 3 } : {}) }} />;
  }
  return (
    <span className="ico" style={{
      background: `color-mix(in srgb, var(${item.capVar}) 24%, transparent)`,
      ...(big ? { width: 36, height: 36, fontSize: 19 } : {}),
    }}>{item.icon}</span>
  );
}

export function Seg<T extends string | number>(
  { label, opts, value, onChange }: { label?: string; opts: { l: string; v: T }[]; value: T; onChange: (v: T) => void },
) {
  return (
    <div className="field">
      {label && <label>{label}</label>}
      <div className="seg">
        {opts.map((o) => (
          <button key={String(o.v)} aria-pressed={o.v === value} onClick={() => onChange(o.v)}>{o.l}</button>
        ))}
      </div>
    </div>
  );
}

export function Toggle({ title, sub, value, onChange }: { title: string; sub: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="row">
      <span className="lbl"><b>{title}</b><span>{sub}</span></span>
      <button className="sw" aria-pressed={value} aria-label={title} onClick={() => onChange(!value)}><i /></button>
    </div>
  );
}

export function Stepper({ value, min, max, format, onChange }:
{ value: number; min: number; max: number; format: (v: number) => string; onChange: (v: number) => void }) {
  return (
    <div className="step">
      <button aria-label="Less" onClick={() => value > min && onChange(value - 1)}>−</button>
      <b>{format(value)}</b>
      <button aria-label="More" onClick={() => value < max && onChange(value + 1)}>+</button>
    </div>
  );
}

export function Sheet({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="sheetwrap" role="dialog" aria-modal="true">
      <div className="sheetbg" onClick={onClose} />
      <div className="sheet"><div className="grab" />{children}</div>
    </div>
  );
}

/** Times are nudged in 15-minute steps — no native picker, which no OEM themes the same way. */
export function TimeEditor({ times, onChange }: { times: number[]; onChange: (t: number[]) => void }) {
  const sorted = [...times].sort((a, b) => a - b);
  const set = (i: number, v: number) => { const n = [...sorted]; n[i] = Math.min(1439, Math.max(0, v)); onChange(n.sort((a, b) => a - b)); };
  return (
    <>
      <div className="timelist">
        {sorted.map((t, i) => (
          <span className="tchip" key={`${t}-${i}`}>
            <span className="tnum">{fmt(t)}</span>
            <button aria-label="15 minutes earlier" onClick={() => set(i, t - 15)}>▾</button>
            <button aria-label="15 minutes later" onClick={() => set(i, t + 15)}>▴</button>
            <button className="x" aria-label="Remove this time" onClick={() => onChange(sorted.filter((_, j) => j !== i))}>×</button>
          </span>
        ))}
      </div>
      <button className="addt" onClick={() => onChange([...sorted, Math.min(1439, (sorted[sorted.length - 1] ?? 480) + 120)])}>
        + Add a time
      </button>
    </>
  );
}

export function DayPicker({ days, onChange }: { days: number[]; onChange: (d: number[]) => void }) {
  return (
    <div className="dayset">
      {DORDER.map((d, i) => (
        <button key={d} className="dayb" aria-pressed={days.includes(d)} aria-label={`Day ${DNAME[i]}`}
          onClick={() => onChange(days.includes(d) ? days.filter((x) => x !== d) : [...days, d])}>
          {DNAME[i]}
        </button>
      ))}
    </div>
  );
}

export const describeDays = (days: number[]) =>
  days.length === 7 ? 'Every day'
    : days.length === 0 ? 'No days'
      : DORDER.filter((d) => days.includes(d)).map((d) => DNAME[DORDER.indexOf(d)]).join(' ');
