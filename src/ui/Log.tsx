import { useState } from 'react';
import { useStore } from '../store/store';
import { dayStats, dosesOn, itemsOf, statusOf } from '../domain/schedule';
import { addDays, bandOf, dateKey, fmtShort, startOfDay } from '../domain/time';
import type { Dose } from '../domain/types';
import { Dot } from './bits';
import { rowSub, shortName } from './labels';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'];

export function Log() {
  const [mode, setMode] = useState<'day' | 'month'>('day');
  const [day, setDay] = useState(() => startOfDay(new Date()));
  const [month, setMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });

  return (
    <section className="stack">
      <div className="seg">
        <button aria-pressed={mode === 'day'} onClick={() => setMode('day')}>Day</button>
        <button aria-pressed={mode === 'month'} onClick={() => setMode('month')}>Month</button>
      </div>
      {mode === 'day'
        ? <DayView day={day} setDay={setDay} />
        : <MonthView month={month} setMonth={setMonth} onPick={(d) => { setDay(d); setMode('day'); }} />}
    </section>
  );
}

function DayView({ day, setDay }: { day: Date; setDay: (d: Date) => void }) {
  const { db, domain, update } = useStore();
  const items = itemsOf(db, domain);
  const doses = dosesOn(db, domain, day);
  const st = dayStats(db, domain, day);
  const isToday = dateKey(day) === dateKey(new Date());

  const mark = (d: Dose, to: 'taken' | 'missed' | 'skipped') =>
    update((x) => { if (x.events[d.key] === to) delete x.events[d.key]; else x.events[d.key] = to; });

  let band = '';
  return (
    <>
      <div className="monthnav">
        <button className="navb" aria-label="Previous day" onClick={() => setDay(addDays(day, -1))}>‹</button>
        <b>{isToday ? 'Today' : day.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}</b>
        <button className="navb" aria-label="Next day" onClick={() => setDay(addDays(day, 1))}>›</button>
      </div>

      <div className="stats" style={{ marginBottom: 14 }}>
        <div className="stat"><b className="tnum">{st?.taken ?? '—'}</b><span>Taken</span></div>
        <div className="stat"><b className="tnum">{st?.missed ?? '—'}</b><span>Missed</span></div>
        <div className="stat"><b className="tnum">{st ? `${Math.round((st.taken / st.total) * 100)}%` : '—'}</b><span>Of the day</span></div>
      </div>

      {!st && <div className="card"><p className="lead" style={{ margin: 0, textAlign: 'center' }}>Nothing scheduled on this day.</p></div>}

      {doses.map((d) => {
        const item = items.find((x) => x.id === d.itemId);
        if (!item) return null;
        const s = statusOf(db, d, day);
        const b = bandOf(d.at);
        const head = b !== band ? ((band = b), b) : null;
        return (
          <div key={d.key}>
            {head && <div className="sep">{head}</div>}
            <button className={`dose ${s === 'taken' ? 'taken' : s === 'missed' ? 'missed' : ''}`} onClick={() => mark(d, 'taken')}>
              <span className="t tnum">{fmtShort(d.at)}</span>
              <Dot item={item} />
              <span className="body"><b>{shortName(item)}</b><span>{rowSub(item)}</span></span>
              <span className="taken-at" style={{
                color: s === 'taken' ? 'var(--ok)' : s === 'missed' ? 'var(--miss)' : 'var(--fg-faint)',
              }}>
                {s === 'taken' ? 'taken' : s === 'missed' ? 'missed' : 'pending'}
              </span>
            </button>
          </div>
        );
      })}
    </>
  );
}

function MonthView({ month, setMonth, onPick }: { month: Date; setMonth: (d: Date) => void; onPick: (d: Date) => void }) {
  const { db, domain } = useStore();
  const today = startOfDay(new Date());
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const lead = (first.getDay() + 6) % 7;
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();

  let taken = 0, missed = 0;
  const cells = Array.from({ length: days }, (_, i) => {
    const d = new Date(month.getFullYear(), month.getMonth(), i + 1);
    const st = dayStats(db, domain, d);
    if (st && d.getTime() <= today.getTime()) { taken += st.taken; missed += st.missed; }
    return { d, st, future: d.getTime() > today.getTime() };
  });

  return (
    <>
      <div className="monthnav">
        <button className="navb" aria-label="Previous month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}>‹</button>
        <b>{MONTHS[month.getMonth()]} {month.getFullYear()}</b>
        <button className="navb" aria-label="Next month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}>›</button>
      </div>

      <div className="card">
        <div className="cal">{['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((n, i) => <div className="hd" key={i}>{n}</div>)}</div>
        <div className="cal" style={{ marginTop: 5 }}>
          {Array.from({ length: lead }, (_, i) => <div className="cell blank" key={`b${i}`} />)}
          {cells.map(({ d, st, future }) => {
            if (!st) return <div className="cell blank" key={dateKey(d)}><span style={{ color: 'var(--fg-faint)', opacity: 0.4 }}>{d.getDate()}</span></div>;
            const answered = st.taken + st.missed;
            const cls = future ? 'future'
              : st.missed === 0 ? 'good'
                : answered && st.taken / answered >= 0.8 ? 'mid' : 'bad';
            return (
              <button className={`cell ${cls} ${dateKey(d) === dateKey(today) ? 'today' : ''}`} key={dateKey(d)} onClick={() => onPick(d)}>
                {d.getDate()}
                <small className="tnum">{future ? `${st.total}×` : `${st.taken}/${st.total}`}</small>
              </button>
            );
          })}
        </div>
        <div className="legend">
          <span><i className="sq" style={{ background: 'var(--ok)' }} />All taken</span>
          <span><i className="sq" style={{ background: 'var(--due)' }} />Some missed</span>
          <span><i className="sq" style={{ background: 'var(--miss)' }} />Poor day</span>
          <span><i className="sq" style={{ background: 'var(--surface-2)', border: '1px solid var(--line)' }} />Planned</span>
        </div>
      </div>

      <div className="stats" style={{ marginTop: 14 }}>
        <div className="stat"><b className="tnum">{taken + missed ? `${Math.round((taken / (taken + missed)) * 100)}%` : '—'}</b><span>Adherence</span></div>
        <div className="stat"><b className="tnum">{taken}</b><span>Taken</span></div>
        <div className="stat"><b className="tnum">{missed}</b><span>Missed</span></div>
      </div>
    </>
  );
}
