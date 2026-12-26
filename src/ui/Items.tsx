import { useStore } from '../store/store';
import { itemsOf, phaseTimes, streakOf, weekOf } from '../domain/schedule';
import { fmt } from '../domain/time';
import type { Activity, Item, Medicine } from '../domain/types';
import { isMed } from '../domain/types';
import { Dot, describeDays } from './bits';
import { alarmLabel, doseWord } from './labels';

export function Items({ onEdit, onAdd }: { onEdit: (i: Item) => void; onAdd: () => void }) {
  const { db, domain } = useStore();
  const items = itemsOf(db, domain);
  const week = weekOf(db, new Date());

  return (
    <section className="stack">
      <p className="lead" style={{ margin: 0 }}>
        {domain === 'medical'
          ? 'The dot matches the cap colour on the real bottle, so you can pick the right one without reading the label.'
          : 'Each routine keeps its own days, times and reminder style.'}
      </p>

      {items.map((item) => (
        <div className="card" key={item.id}>
          <div className="medcard">
            <Dot item={item} big />
            <div style={{ minWidth: 0, flex: 1 }}>
              <b style={{ fontSize: 16.5 }}>{item.name || 'Untitled'}</b>
              <div style={{ color: 'var(--fg-dim)', fontSize: 13.5, marginTop: 2 }}>
                {isMed(item) ? `${item.cls} · ${item.capName}` : `${item.cls}${item.dur ? ' · ' + item.dur : ''}`}
              </div>
              <div className="chips">
                {isMed(item) ? <MedChips m={item} week={week} /> : <ActChips a={item} />}
                <span className="chip">{alarmLabel(item.alarm)}</span>
              </div>
              <div className="chips" style={{ marginTop: 7 }}>
                <span className="chip tnum" style={{ background: 'transparent' }}>
                  {isMed(item)
                    ? (phaseTimes(item, week).map(fmt).join('  ·  ') || 'not scheduled this week')
                    : item.times.map(fmt).join('  ·  ')}
                </span>
              </div>
              {item.note && <div className="note">{item.note}</div>}
            </div>
          </div>
          <button className="btn ghost sm" style={{ marginTop: 13 }} onClick={() => onEdit(item)}>Edit</button>
        </div>
      ))}

      {!items.length && (
        <div className="card"><p className="lead" style={{ margin: 0, textAlign: 'center' }}>Nothing here yet.</p></div>
      )}

      <button className="btn" onClick={onAdd}>
        {domain === 'medical' ? '+ Add a medicine' : '+ Add an activity'}
      </button>
    </section>
  );
}

function MedChips({ m, week }: { m: Medicine; week: number }) {
  const span = m.phases.length
    ? `${Math.min(...m.phases.map((p) => p.from))}–${Math.max(...m.phases.map((p) => p.to))}`
    : '—';
  return (
    <>
      <span className="chip">{doseWord(m)}</span>
      <span className="chip">{m.eye}</span>
      <span className="chip">Weeks {span}</span>
      <span className="chip">{phaseTimes(m, week).length}× this week</span>
    </>
  );
}

function ActChips({ a }: { a: Activity }) {
  const { db } = useStore();
  return (
    <>
      <span className="chip">{describeDays(a.days)}</span>
      <span className="chip">{a.times.length}× a day</span>
      <span className="chip">{streakOf(db, 'daily', a.id)}-day streak</span>
    </>
  );
}
