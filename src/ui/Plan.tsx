import { useStore } from '../store/store';
import { phaseTimes, streakOf, weekOf } from '../domain/schedule';
import { fmtTight } from '../domain/time';
import type { Activity, Medicine } from '../domain/types';
import { DNAME, DORDER } from './bits';

export function Plan({ onPhase, onAct }: { onPhase: (m: Medicine, idx: number) => void; onAct: (a: Activity) => void }) {
  const { db, domain, update } = useStore();
  return domain === 'medical' ? <MedicalPlan onPhase={onPhase} /> : <DailyPlan onAct={onAct} db={db} update={update} />;
}

function MedicalPlan({ onPhase }: { onPhase: (m: Medicine, idx: number) => void }) {
  const { db, update } = useStore();
  const today = new Date();
  const thisWeek = weekOf(db, today);
  const week1 = db.meds.flatMap((m) => phaseTimes(m, 1)).sort((a, b) => a - b);

  const editWeek = (m: Medicine, week: number) => {
    let idx = m.phases.findIndex((p) => week >= p.from && week <= p.to);
    if (idx < 0) {
      update((d) => {
        const med = d.meds.find((x) => x.id === m.id)!;
        med.phases.push({ from: week, to: week, times: [480] });
      });
      idx = m.phases.length;
    }
    onPhase(m, idx);
  };

  return (
    <section className="stack">
      <div className="card">
        <div className="eyebrow">Your schedule</div>
        <h2 style={{ margin: '6px 0 10px', fontSize: 19 }}>
          {week1.length} times a day is {db.meds.length} medicines, staggered
        </h2>
        <p className="lead" style={{ margin: '0 0 14px' }}>
          Two drops can&apos;t go in together — the second washes the first out. The gaps are the stagger.
        </p>
        {db.meds.map((m) => (
          <div className="mrow" key={m.id}>
            <span className="cap" style={{ background: `var(${m.capVar})` }} />
            <span style={{ minWidth: 0 }}>
              <b>{m.name.split(' ')[0]}</b><br />
              <span style={{ fontSize: 12.5, color: 'var(--fg-dim)' }}>{m.cls} · {phaseTimes(m, 1).length}× a day</span>
            </span>
            <span className="times tnum">{phaseTimes(m, 1).map(fmtTight).join(' · ')}</span>
          </div>
        ))}
        <div className="total">
          <strong className="tnum">{week1.length} times</strong>
          <span style={{ color: 'var(--fg-dim)' }}>{week1.map(fmtTight).join(' · ')}</span>
        </div>
      </div>

      <div className="card">
        <div className="eyebrow">Taper · {db.course.weeks} weeks</div>
        <h2 style={{ margin: '6px 0 8px', fontSize: 19 }}>Each medicine tapers on its own clock</h2>
        <p className="lead" style={{ margin: '0 0 12px' }}>Tap any number to change that week&apos;s times.</p>
        <div className="scroll">
          <table>
            <thead>
              <tr><th>Week</th>{db.meds.map((m) => <th key={m.id}>{m.name.split(' ')[0].slice(0, 9)}</th>)}<th>Total</th></tr>
            </thead>
            <tbody>
              {Array.from({ length: db.course.weeks }, (_, i) => i + 1).map((w) => {
                const counts = db.meds.map((m) => phaseTimes(m, w).length);
                return (
                  <tr key={w} className={w === thisWeek ? 'now' : undefined}>
                    <td>{w}</td>
                    {db.meds.map((m, i) => (
                      <td key={m.id}>
                        <button className={`pill ${counts[i] === 0 ? 'off' : ''}`}
                          style={counts[i] ? { background: `var(${m.capVar})` } : undefined}
                          onClick={() => editWeek(m, w)}>
                          {counts[i] === 0 ? '—' : `${counts[i]}×`}
                        </button>
                      </td>
                    ))}
                    <td className="tot tnum">{counts.reduce((a, b) => a + b, 0)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

function DailyPlan({ onAct, db, update }: { onAct: (a: Activity) => void; db: ReturnType<typeof useStore>['db']; update: ReturnType<typeof useStore>['update'] }) {
  const toggle = (id: string, day: number) =>
    update((d) => {
      const a = d.acts.find((x) => x.id === id)!;
      a.days = a.days.includes(day) ? a.days.filter((x) => x !== day) : [...a.days, day];
    });

  return (
    <section className="stack">
      <div className="card">
        <div className="eyebrow">Your week</div>
        <h2 style={{ margin: '6px 0 8px', fontSize: 19 }}>Which days each routine runs</h2>
        {!db.acts.length ? (
          <p className="lead" style={{ margin: 0 }}>
            No routines yet. Add one under Activities and it will appear here.
          </p>
        ) : (
        <>
        <p className="lead" style={{ margin: '0 0 12px' }}>Tap any day to switch it on or off.</p>
        <div className="scroll">
          <table>
            <thead><tr><th>Activity</th>{DNAME.map((n, i) => <th key={i}>{n}</th>)}<th>Times</th></tr></thead>
            <tbody>
              {db.acts.map((a) => (
                <tr key={a.id}>
                  <td style={{ maxWidth: 118, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    <button onClick={() => onAct(a)} style={{ font: 'inherit' }}>{a.icon} {a.name}</button>
                  </td>
                  {DORDER.map((d) => {
                    const on = a.days.includes(d);
                    return (
                      <td className="dcell" key={d}>
                        <button aria-label={`Toggle ${a.name}`}
                          style={{ background: on ? `var(${a.capVar})` : 'transparent', color: on ? '#10161c' : 'var(--fg-faint)' }}
                          onClick={() => toggle(a.id, d)}>{on ? '✓' : '·'}</button>
                      </td>
                    );
                  })}
                  <td className="tnum">{a.times.length}×</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </>
        )}
      </div>

      <div className="card">
        <div className="eyebrow">Streaks</div>
        <div style={{ marginTop: 10 }}>
          {db.acts.map((a) => {
            const n = streakOf(db, 'daily', a.id);
            return (
              <div className="strk" key={a.id}>
                <span className="ico" style={{ background: `color-mix(in srgb, var(${a.capVar}) 24%, transparent)` }}>{a.icon}</span>
                <b>{a.name}</b>
                <span className="n tnum">{n}</span>
                <span style={{ fontSize: 12, color: 'var(--fg-dim)' }}>day{n === 1 ? '' : 's'}</span>
              </div>
            );
          })}
          {!db.acts.length && <p className="lead" style={{ margin: 0 }}>No activities yet.</p>}
        </div>
      </div>
      <p className="lead" style={{ margin: 0, textAlign: 'center' }}>
        A streak counts back from yesterday, and breaks on the first day you missed one.
      </p>
    </section>
  );
}
