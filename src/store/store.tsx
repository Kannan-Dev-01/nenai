import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Preferences } from '@capacitor/preferences';
import { App as CapApp } from '@capacitor/app';
import type { DB, Domain } from '../domain/types';
import { freshDB } from '../domain/seed';
import { itemsOf, upcoming } from '../domain/schedule';
import { isMed } from '../domain/types';
import { doseWord } from '../ui/labels';
import { Alarm, type AlarmSpec } from '../platform/alarm';

const KEY = 'nenai.db.v1';
const clone = <T,>(o: T): T => JSON.parse(JSON.stringify(o)) as T;

interface Store {
  db: DB;
  ready: boolean;
  domain: Domain;
  setDomain: (d: Domain) => void;
  update: (fn: (d: DB) => void) => void;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<DB>(() => freshDB());
  const [ready, setReady] = useState(false);
  const [domain, setDomain] = useState<Domain>('medical');
  const saveT = useRef<number | null>(null);
  const armT = useRef<number | null>(null);

  const update = useCallback((fn: (d: DB) => void) => {
    setDb((prev) => { const next = clone(prev); fn(next); return next; });
  }, []);

  // load once
  useEffect(() => {
    (async () => {
      try {
        const { value } = await Preferences.get({ key: KEY });
        if (value) {
          const parsed = JSON.parse(value) as DB;
          // v1 held the demo schedule; anything older than v2 is replaced, not migrated.
          if (parsed?.v === 2) setDb({ ...freshDB(), ...parsed });
        }
      } catch { /* first run, or storage unavailable — seed stands */ }
      setReady(true);
    })();
  }, []);

  // persist, debounced
  useEffect(() => {
    if (!ready) return;
    if (saveT.current) clearTimeout(saveT.current);
    saveT.current = window.setTimeout(() => {
      void Preferences.set({ key: KEY, value: JSON.stringify(db) }).catch(() => {});
    }, 250);
  }, [db, ready]);

  // re-arm the OS alarms whenever the schedule or settings change
  useEffect(() => {
    if (!ready) return;
    if (armT.current) clearTimeout(armT.current);
    armT.current = window.setTimeout(() => { void armAlarms(db); }, 700);
  }, [db, ready]);

  // pick up Taken/Snooze tapped on the lock screen while the web layer was dead
  useEffect(() => {
    if (!ready) return;
    const drain = async () => {
      const actions = await Alarm.drainActions();
      if (!actions.length) return;
      update((d) => {
        for (const a of actions) {
          if (a.action === 'taken') d.events[a.key] = 'taken';
          else {
            const base = Number(a.key.split('|')[3]);
            d.snoozed[a.key] = (d.snoozed[a.key] ?? base) + d.settings.snooze;
          }
        }
      });
    };
    void drain();
    const sub = CapApp.addListener('appStateChange', ({ isActive }) => { if (isActive) void drain(); });
    return () => { void sub.then((s) => s.remove()); };
  }, [ready, update]);

  return <Ctx.Provider value={{ db, ready, domain, setDomain, update }}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore must be used inside StoreProvider');
  return s;
}

/** Arm the next week of unanswered doses across both domains. */
async function armAlarms(db: DB) {
  const list = upcoming(db, 7, 120);
  const specs: AlarmSpec[] = list.map(({ dose, domain, item, when }) => {
    const mode = item.alarm === 'full' && db.settings.style === 'full' ? 'full' : 'notify';
    const body = isMed(item)
      ? `${doseWord(item)} · ${item.eye} · ${item.capName}`
      : `${item.dur ? item.dur + ' · ' : ''}${item.cls}`;
    return {
      key: dose.key,
      at: when.getTime(),
      title: isMed(item) ? item.name.split(' ')[0] : item.name,
      body,
      note: item.note,
      kind: item.kind,
      mode: db.settings.style === 'off' ? 'notify' : mode,
      sound: db.settings.sound,
      vibrate: db.settings.vibrate,
      ringFor: db.settings.ringFor,
      snooze: db.settings.snooze,
      loud: db.settings.silentOverride,
      domain,
    } as AlarmSpec;
  });
  await Alarm.schedule(specs);
}

export const useItems = () => {
  const { db, domain } = useStore();
  return itemsOf(db, domain);
};
