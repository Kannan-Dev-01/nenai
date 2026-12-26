import type { Activity, DB, Medicine } from './types';
import { dateKey, startOfDay } from './time';

/**
 * Standard ophthalmic cap colours — the dot in the app matches the cap on the
 * real bottle, so the right one can be picked up without reading a label.
 */
export const MED_CLASSES = [
  { n: 'Antibiotic', v: '--cap-antibiotic', c: 'Tan cap' },
  { n: 'Steroid', v: '--cap-steroid', c: 'Pink cap' },
  { n: 'Lubricant', v: '--cap-lubricant', c: 'Blue cap' },
  { n: 'NSAID', v: '--cap-nsaid', c: 'Grey cap' },
  { n: 'Glaucoma', v: '--cap-glaucoma', c: 'Green cap' },
  { n: 'Ointment', v: '--cap-ointment', c: 'Tube' },
];

export const ACT_CLASSES = [
  { n: 'Health', v: '--act-health' },
  { n: 'Recovery', v: '--act-recovery' },
  { n: 'Personal', v: '--act-personal' },
  { n: 'Home', v: '--act-home' },
];

export const ICONS = ['🚶', '💧', '👁', '📖', '🌙', '🏃', '🧘', '🍎', '💊', '☀️', '🧴', '⭐'];

/**
 * A sample post-op regimen, so a first run shows a real day. Rename or delete any of these
 * under Drops → Edit. Two drops on the hour and the half hour so they never land together —
 * a second drop within a few minutes washes the first one out — and the ointment last at
 * night, because it blurs vision for a while after it goes in.
 */
const meds: Medicine[] = [
  { kind: 'med', id: 'steroid', name: 'Steroid drop', cls: 'Steroid', capVar: '--cap-steroid',
    capName: 'Pink cap', eye: 'Right eye', form: 'drop', drops: 1, note: '', alarm: 'full',
    // 8 am to 8 pm, every two hours
    phases: [{ from: 1, to: 12, times: [480, 600, 720, 840, 960, 1080, 1200] }] },

  { kind: 'med', id: 'lubricant', name: 'Lubricant drop', cls: 'Lubricant', capVar: '--cap-lubricant',
    capName: 'Blue cap', eye: 'Right eye', form: 'drop', drops: 1, note: '', alarm: 'full',
    // 8:30 am to 8:30 pm, every two hours — offset from the steroid by half an hour
    phases: [{ from: 1, to: 12, times: [510, 630, 750, 870, 990, 1110, 1230] }] },

  { kind: 'med', id: 'antibiotic', name: 'Antibiotic drop', cls: 'Antibiotic', capVar: '--cap-antibiotic',
    capName: 'Tan cap', eye: 'Right eye', form: 'drop', drops: 1, note: '', alarm: 'full',
    phases: [{ from: 1, to: 12, times: [480, 1200] }] },

  { kind: 'med', id: 'ointment', name: 'Ointment', cls: 'Ointment', capVar: '--cap-ointment',
    capName: 'Tube', eye: 'Right eye', form: 'ointment', drops: 1, note: '', alarm: 'full',
    phases: [{ from: 1, to: 12, times: [1260] }] },
];

/** Nothing seeded here — add your own routines. */
const acts: Activity[] = [];

export const freshDB = (): DB => ({
  v: 2,
  course: { startISO: dateKey(startOfDay(new Date())), weeks: 12 },
  meds,
  acts,
  events: {},
  snoozed: {},
  settings: {
    style: 'full', sound: 'chime', vol: 0.8, vibrate: true, silentOverride: true,
    snooze: 10, missAfter: 60, ringFor: 0, theme: 'system',
  },
});
