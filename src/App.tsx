import { useEffect, useState } from 'react';
import { StoreProvider, useStore } from './store/store';
import { Today } from './ui/Today';
import { Plan } from './ui/Plan';
import { Items } from './ui/Items';
import { Log } from './ui/Log';
import { AlarmScreen } from './ui/AlarmScreen';
import { ActSheet, AlarmSheet, MedSheet, Sheet, blankAct, blankMed } from './ui/Sheets';
import type { Activity, Dose, Domain, Item, Medicine } from './domain/types';
import { isMed } from './domain/types';
import { dayIndex, weekOf } from './domain/schedule';
import { initNative, syncStatusBar } from './platform/native';
import { Alarm, isNative } from './platform/alarm';
import mark from './assets/nenai-mark.png';

type Tab = 'today' | 'plan' | 'items' | 'log';
type SheetState =
  | { kind: 'med'; seed: Medicine; isNew: boolean }
  | { kind: 'act'; seed: Activity; isNew: boolean }
  | { kind: 'alarm' }
  | null;

const LABELS: Record<Domain, { plan: string; items: string }> = {
  medical: { plan: 'Plan', items: 'Drops' },
  daily: { plan: 'Routine', items: 'Activities' },
};

function Shell() {
  const { db, ready, domain, setDomain } = useStore();
  const [tab, setTab] = useState<Tab>('today');
  const [sheet, setSheet] = useState<SheetState>(null);
  const [ringing, setRinging] = useState<{ dose: Dose; item: Item } | null>(null);
  const [perm, setPerm] = useState<{ exactAlarm: boolean; notifications: boolean; fullScreen: boolean } | null>(null);

  // resolve the theme to a concrete attribute so CSS and the system bars can never disagree
  useEffect(() => {
    const apply = () => {
      const want = db.settings.theme === 'system'
        ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
        : db.settings.theme;
      document.documentElement.setAttribute('data-theme', want);
      void syncStatusBar(want === 'dark');
    };
    apply();
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [db.settings.theme]);

  useEffect(() => {
    void initNative(document.documentElement.getAttribute('data-theme') !== 'light');
    if (isNative()) void Alarm.permissions().then(setPerm);
  }, []);

  if (!ready) return null;

  const openEdit = (i: Item) =>
    setSheet(isMed(i) ? { kind: 'med', seed: i, isNew: false } : { kind: 'act', seed: i, isNew: false });
  const openAdd = () =>
    setSheet(domain === 'medical'
      ? { kind: 'med', seed: blankMed(), isNew: true }
      : { kind: 'act', seed: blankAct(), isNew: true });

  const sub = domain === 'medical'
    ? `Day ${dayIndex(db, new Date()) + 1} · Week ${weekOf(db, new Date())} of ${db.course.weeks}`
    : new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <div className="phone">
      <header className="appbar">
        <img className="logo" src={mark} alt="" width={42} height={42} />
        <div className="brand"><b>Nenai</b><small>{sub}</small></div>
        <button className="icon-btn first" aria-label="Alarm settings" onClick={() => setSheet({ kind: 'alarm' })}>🔔</button>
      </header>

      <nav className="domains" role="tablist" aria-label="Section">
        {(['medical', 'daily'] as Domain[]).map((d) => (
          <button key={d} className="dom" role="tab" aria-selected={domain === d}
            onClick={() => { setDomain(d); setTab('today'); }}>
            {d === 'medical' ? 'Medical' : 'Daily activity'}
          </button>
        ))}
        <button className="dom soon" role="tab" aria-selected={false} disabled>Games</button>
        <button className="dom soon" role="tab" aria-selected={false} disabled>+ Add</button>
      </nav>

      <main>
        {perm && !(perm.exactAlarm && perm.notifications && perm.fullScreen) && (
          <div className="banner" style={{ marginBottom: 14 }}>
            <span>
              {!perm.notifications ? 'Notifications are off, so no dose can reach you.'
                : !perm.exactAlarm ? 'Exact alarms are off, so a dose may ring late.'
                  : 'Android is blocking the full-screen alarm, so a dose will only buzz quietly.'}
            </span>
            <button onClick={() => void Alarm.requestPermissions().then(setPerm)}>Fix</button>
          </div>
        )}
        {tab === 'today' && <Today onRing={(dose, item) => setRinging({ dose, item })} />}
        {tab === 'plan' && (
          <Plan
            onPhase={(m) => setSheet({ kind: 'med', seed: m, isNew: false })}
            onAct={(a) => setSheet({ kind: 'act', seed: a, isNew: false })}
          />
        )}
        {tab === 'items' && <Items onEdit={openEdit} onAdd={openAdd} />}
        {tab === 'log' && <Log />}
      </main>

      <nav className="tabbar" role="tablist" aria-label="Screens">
        <TabBtn id="today" tab={tab} set={setTab} label="Today">
          <circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" />
        </TabBtn>
        <TabBtn id="plan" tab={tab} set={setTab} label={LABELS[domain].plan}>
          <rect x="3" y="4" width="18" height="17" rx="2.5" /><path d="M3 9h18M8 2v4M16 2v4" />
        </TabBtn>
        <TabBtn id="items" tab={tab} set={setTab} label={LABELS[domain].items}>
          <path d="M9 3h6l-1 4H10zM10 7h4v8a2 2 0 0 1-4 0z" /><path d="M12 19v2" />
        </TabBtn>
        <TabBtn id="log" tab={tab} set={setTab} label="Log">
          <path d="M4 19V9M10 19V5M16 19v-7M21 19H3" />
        </TabBtn>
      </nav>

      <Sheet open={!!sheet} onClose={() => setSheet(null)}>
        {sheet?.kind === 'med' && <MedSheet seed={sheet.seed} isNew={sheet.isNew} onClose={() => setSheet(null)} />}
        {sheet?.kind === 'act' && <ActSheet seed={sheet.seed} isNew={sheet.isNew} onClose={() => setSheet(null)} />}
        {sheet?.kind === 'alarm' && <AlarmSheet onClose={() => setSheet(null)} />}
      </Sheet>

      {ringing && <AlarmScreen dose={ringing.dose} item={ringing.item} onClose={() => setRinging(null)} />}
    </div>
  );
}

function TabBtn({ id, tab, set, label, children }:
{ id: Tab; tab: Tab; set: (t: Tab) => void; label: string; children: React.ReactNode }) {
  return (
    <button className="tab" role="tab" aria-selected={tab === id}
      onClick={() => { set(id); window.scrollTo({ top: 0 }); }}>
      <svg viewBox="0 0 24 24">{children}</svg>
      {label}
    </button>
  );
}

export default function App() {
  return <StoreProvider><Shell /></StoreProvider>;
}
