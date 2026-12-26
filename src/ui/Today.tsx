import { useStore } from '../store/store';
import { dosesOn, itemsOf, statusOf } from '../domain/schedule';
import { bandOf, fmt, fmtShort, nowMins } from '../domain/time';
import type { Dose, Item } from '../domain/types';
import { Dot } from './bits';
import { rowSub, shortName, subLine, tagOf } from './labels';

export function Today({ onRing }: { onRing: (d: Dose, i: Item) => void }) {
  const { db, domain, update } = useStore();
  const today = new Date();
  const doses = dosesOn(db, domain, today);
  const items = itemsOf(db, domain);
  const byId = (id: string) => items.find((x) => x.id === id);

  const statuses = doses.map((d) => statusOf(db, d, today));
  const nextIdx = statuses.findIndex((s) => s === 'pending');
  const next = nextIdx >= 0 ? doses[nextIdx] : null;
  const nextItem = next ? byId(next.itemId) : null;

  const taken = statuses.filter((s) => s === 'taken').length;
  const missed = statuses.filter((s) => s === 'missed').length;
  const mins = nowMins();

  const mark = (d: Dose, to: 'taken' | 'missed') =>
    update((x) => { if (x.events[d.key] === to) delete x.events[d.key]; else x.events[d.key] = to; });

  const snooze = (d: Dose) =>
    update((x) => { x.snoozed[d.key] = (x.snoozed[d.key] ?? d.base) + x.settings.snooze; });

  let band = '';
  return (
    <section className="stack">
      <div className="hero">
        <div className="eyebrow">{domain === 'medical' ? 'Next drop' : 'Next up'}</div>
        {next && nextItem ? (
          <>
            <div className="when">
              <span className="time tnum">{fmt(next.at)}</span>
              <span className="in">
                {next.at > mins
                  ? `in ${next.at - mins >= 60 ? `${Math.floor((next.at - mins) / 60)}h ${(next.at - mins) % 60}m` : `${next.at - mins} min`}`
                  : 'due now'}
              </span>
            </div>
            <div className="med-line">
              <Dot item={nextItem} />
              <span style={{ minWidth: 0 }}>
                <span className="nm">{shortName(nextItem)}</span><br />
                <span className="sub">{subLine(nextItem)}</span>
              </span>
              <span className="eye-tag">{tagOf(nextItem)}</span>
            </div>
            <div className="actions">
              <button className="btn" onClick={() => mark(next, 'taken')}>Mark as taken</button>
              <button className="btn ghost" style={{ flex: '0 0 42%' }} onClick={() => snooze(next)}>Snooze</button>
            </div>
            <button className="addt" style={{ width: '100%' }} onClick={() => onRing(next, nextItem)}>
              ▶ Preview the alarm
            </button>
          </>
        ) : (
          <>
            <div className="when"><span className="time">{doses.length ? 'All done' : 'Nothing today'}</span></div>
            <p className="lead" style={{ margin: '12px 0 0' }}>
              {doses.length ? 'Every dose answered. Next one tomorrow.' : 'No schedule for today in this section.'}
            </p>
          </>
        )}
      </div>

      {doses.length > 0 && (
        <div className="card">
          <div className="prog">
            <div className="bar"><i style={{ width: `${(taken / doses.length) * 100}%` }} /></div>
            <strong className="tnum">{taken} / {doses.length}</strong>
          </div>
          <p className="lead" style={{ margin: '10px 0 0' }}>
            {missed ? `${missed} missed today — tap it below if you did take it.` : 'On track. Tap any row to mark it done.'}
          </p>
        </div>
      )}

      <div>
        {doses.map((d, i) => {
          const item = byId(d.itemId);
          if (!item) return null;
          const s = statuses[i];
          const b = bandOf(d.at);
          const head = b !== band ? ((band = b), b) : null;
          return (
            <div key={d.key}>
              {head && <div className="sep">{head}</div>}
              <button
                className={`dose ${s === 'taken' ? 'taken' : s === 'missed' ? 'missed' : i === nextIdx ? 'due' : ''}`}
                onClick={() => mark(d, 'taken')}
              >
                <span className="t tnum">{fmtShort(d.at)}</span>
                <Dot item={item} />
                <span className="body"><b>{shortName(item)}</b><span>{rowSub(item)}</span></span>
                <span className="mark">{s === 'taken' ? '✓' : s === 'missed' ? '✕' : ''}</span>
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
