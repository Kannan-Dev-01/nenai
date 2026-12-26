import type { Item, Medicine } from '../domain/types';
import { isMed } from '../domain/types';

export const shortName = (i: Item) => (isMed(i) ? i.name.split(' ')[0] : i.name);

/** An ointment is applied, not dropped — counting drops would be wrong. */
export const doseWord = (m: Medicine) =>
  m.form === 'ointment' ? 'Apply' : `${m.drops} ${m.drops > 1 ? 'drops' : 'drop'}`;

export const subLine = (i: Item) =>
  isMed(i)
    ? `${doseWord(i)} · ${i.cls} · ${i.capName}`
    : `${i.dur ? i.dur + ' · ' : ''}${i.cls}`;

export const rowSub = (i: Item) =>
  isMed(i)
    ? `${doseWord(i)} · ${i.eye}`
    : `${i.dur ? i.dur + ' · ' : ''}${i.cls}`;

export const tagOf = (i: Item) => (isMed(i) ? i.eye : i.dur || i.cls);

export const alarmLabel = (m: string) =>
  m === 'full' ? 'Full-screen alarm' : m === 'notify' ? 'Notification' : 'Silent';
