import type { DB, Domain, Dose, Item, Medicine, Status } from './types';
import { isMed } from './types';
import { DAY_MS, dateKey, parseKey, startOfDay } from './time';

export const itemsOf = (db: DB, domain: Domain): Item[] => (domain === 'medical' ? db.meds : db.acts);

export const dayIndex = (db: DB, d: Date) =>
  Math.round((startOfDay(d).getTime() - startOfDay(parseKey(db.course.startISO)).getTime()) / DAY_MS);

/** 1-based course week. Day 0–6 is week 1. */
export const weekOf = (db: DB, d: Date) => Math.floor(dayIndex(db, d) / 7) + 1;

export const phaseTimes = (m: Medicine, week: number): number[] => {
  const p = m.phases.find((p) => week >= p.from && week <= p.to);
  return p ? [...p.times].sort((a, b) => a - b) : [];
};

/** Which times this item runs on this date — taper week for medicines, weekday for activities. */
export function timesOn(db: DB, item: Item, d: Date): number[] {
  if (isMed(item)) {
    const w = weekOf(db, d);
    return w < 1 || w > db.course.weeks ? [] : phaseTimes(item, w);
  }
  return item.days.includes(d.getDay()) ? [...item.times].sort((a, b) => a - b) : [];
}

export const doseKey = (domain: Domain, d: Date, itemId: string, base: number) =>
  `${domain}|${dateKey(d)}|${itemId}|${base}`;

/** Every occurrence on one day, in clock order, snoozes applied. */
export function dosesOn(db: DB, domain: Domain, d: Date): Dose[] {
  const out: Dose[] = [];
  for (const item of itemsOf(db, domain)) {
    for (const base of timesOn(db, item, d)) {
      const key = doseKey(domain, d, item.id, base);
      out.push({ key, itemId: item.id, base, at: db.snoozed[key] ?? base });
    }
  }
  return out.sort((a, b) => a.at - b.at);
}

/**
 * A dose is whatever it was answered as. Unanswered: pending until the grace
 * window closes, then missed. Nothing is ever invented — an empty log stays empty.
 */
export function statusOf(db: DB, dose: Dose, d: Date): Status {
  const rec = db.events[dose.key];
  if (rec) return rec;
  const today = startOfDay(new Date());
  const day = startOfDay(d);
  if (day.getTime() > today.getTime()) return 'pending';
  if (day.getTime() < today.getTime()) return 'missed';
  const now = new Date().getHours() * 60 + new Date().getMinutes();
  return dose.at + db.settings.missAfter < now ? 'missed' : 'pending';
}

export interface DayStats { total: number; taken: number; missed: number; skipped: number; pending: number }

export function dayStats(db: DB, domain: Domain, d: Date): DayStats | null {
  const ds = dosesOn(db, domain, d);
  if (!ds.length) return null;
  const s: DayStats = { total: ds.length, taken: 0, missed: 0, skipped: 0, pending: 0 };
  for (const dose of ds) s[statusOf(db, dose, d)]++;
  return s;
}

/** Consecutive days back from yesterday where every occurrence was taken. */
export function streakOf(db: DB, domain: Domain, itemId: string): number {
  const today = startOfDay(new Date());
  let n = 0;
  for (let i = 1; i <= 180; i++) {
    const d = new Date(today.getTime() - i * DAY_MS);
    const mine = dosesOn(db, domain, d).filter((x) => x.itemId === itemId);
    if (!mine.length) continue;
    if (mine.every((x) => statusOf(db, x, d) === 'taken')) n++;
    else break;
  }
  return n;
}

/** The next unanswered dose from now, today only. */
export function nextDose(db: DB, domain: Domain): Dose | null {
  const d = new Date();
  return dosesOn(db, domain, d).find((x) => statusOf(db, x, d) === 'pending') ?? null;
}

/** Upcoming occurrences across BOTH domains — what the native alarm scheduler arms. */
export function upcoming(db: DB, days: number, limit: number) {
  const out: { dose: Dose; domain: Domain; item: Item; when: Date }[] = [];
  const today = startOfDay(new Date());
  const now = Date.now();
  for (let i = 0; i < days; i++) {
    const d = new Date(today.getTime() + i * DAY_MS);
    for (const domain of ['medical', 'daily'] as Domain[]) {
      for (const dose of dosesOn(db, domain, d)) {
        if (db.events[dose.key]) continue;
        const item = itemsOf(db, domain).find((x) => x.id === dose.itemId);
        if (!item || item.alarm === 'off') continue;
        const when = new Date(d);
        when.setHours(0, dose.at, 0, 0);
        if (when.getTime() <= now) continue;
        out.push({ dose, domain, item, when });
      }
    }
  }
  return out.sort((a, b) => a.when.getTime() - b.when.getTime()).slice(0, limit);
}
