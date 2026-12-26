export type Domain = 'medical' | 'daily';
export type AlarmMode = 'full' | 'notify' | 'off';
/** A dose is pending until it is answered; an unanswered one past its grace window is missed. */
export type Status = 'taken' | 'missed' | 'skipped' | 'pending';

/** One step of a taper: "weeks 1–2, six times a day at these times". */
export interface Phase { from: number; to: number; times: number[] }

export interface Medicine {
  kind: 'med';
  id: string;
  name: string;
  cls: string;        // Steroid, Antibiotic, Lubricant, NSAID, Glaucoma
  capVar: string;     // CSS var holding the standard ophthalmic cap colour
  capName: string;    // "Pink cap" — what the bottle looks like in your hand
  eye: 'Left eye' | 'Right eye' | 'Both eyes';
  /** Ointment is applied, not counted in drops, and goes last because it blurs vision. */
  form: 'drop' | 'ointment';
  drops: number;
  note: string;       // shown on the alarm, e.g. "Shake the bottle first"
  alarm: AlarmMode;
  phases: Phase[];
}

export interface Activity {
  kind: 'act';
  id: string;
  name: string;
  cls: string;        // Health, Recovery, Personal, Home
  capVar: string;
  icon: string;
  dur: string;        // "20 min", "1 glass"
  times: number[];    // minutes past midnight
  days: number[];     // 0=Sun … 6=Sat
  note: string;
  alarm: AlarmMode;
}

export type Item = Medicine | Activity;
export const isMed = (i: Item): i is Medicine => i.kind === 'med';

export interface Course { startISO: string; weeks: number }

export interface Settings {
  style: AlarmMode;
  sound: string;
  vol: number;
  vibrate: boolean;
  silentOverride: boolean;
  snooze: number;      // minutes
  missAfter: number;   // minutes before an unanswered dose counts as missed
  ringFor: number;     // seconds; 0 = ring until answered
  theme: 'system' | 'light' | 'dark';
}

export interface DB {
  v: 2;
  course: Course;
  meds: Medicine[];
  acts: Activity[];
  events: Record<string, Status>;
  snoozed: Record<string, number>;
  settings: Settings;
}

/** One scheduled occurrence on one day. */
export interface Dose {
  key: string;        // domain|yyyy-mm-dd|itemId|baseTime — stable across snoozes
  itemId: string;
  at: number;         // minutes past midnight, after any snooze
  base: number;
}
