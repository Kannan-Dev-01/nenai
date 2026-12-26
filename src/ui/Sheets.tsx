import { useState } from 'react';
import { useStore } from '../store/store';
import { ACT_CLASSES, ICONS, MED_CLASSES } from '../domain/seed';
import { fmt } from '../domain/time';
import type { Activity, AlarmMode, Medicine } from '../domain/types';
import { DayPicker, Seg, Sheet, Stepper, TimeEditor, Toggle } from './bits';
import { SOUNDS, preview } from '../platform/sound';
import { Alarm, isNative } from '../platform/alarm';

const newId = () => (crypto.randomUUID ? crypto.randomUUID().slice(0, 8) : `i${Date.now()}`);
const ALARM_OPTS: { l: string; v: AlarmMode }[] = [
  { l: 'Full screen', v: 'full' }, { l: 'Notification', v: 'notify' }, { l: 'Silent', v: 'off' },
];

export const blankMed = (): Medicine => ({
  kind: 'med', id: newId(), name: '', cls: 'Steroid', capVar: '--cap-steroid', capName: 'Pink cap',
  eye: 'Right eye', form: 'drop', drops: 1, note: '', alarm: 'full',
  phases: [{ from: 1, to: 1, times: [480, 720, 960, 1200] }],
});

export const blankAct = (): Activity => ({
  kind: 'act', id: newId(), name: '', cls: 'Health', capVar: '--act-health', icon: '⭐',
  dur: '', times: [540], days: [0, 1, 2, 3, 4, 5, 6], note: '', alarm: 'notify',
});

export function MedSheet({ seed, isNew, onClose }: { seed: Medicine; isNew: boolean; onClose: () => void }) {
  const { update } = useStore();
  const [m, setM] = useState<Medicine>(() => JSON.parse(JSON.stringify(seed)) as Medicine);
  const [phase, setPhase] = useState<number | null>(null);
  const set = (p: Partial<Medicine>) => setM((x) => ({ ...x, ...p }));

  const save = () => {
    update((d) => {
      const i = d.meds.findIndex((x) => x.id === m.id);
      if (i >= 0) d.meds[i] = m; else d.meds.push(m);
    });
    onClose();
  };
  const remove = () => { update((d) => { d.meds = d.meds.filter((x) => x.id !== m.id); }); onClose(); };

  if (phase !== null) {
    const ph = m.phases[phase];
    if (!ph) { setPhase(null); return null; }
    return (
      <>
        <h3>Taper step</h3>
        <p className="lead" style={{ margin: '4px 0 0' }}>{m.name || 'This medicine'}</p>
        <div className="field">
          <label>Applies to</label>
          <div style={{ display: 'flex', gap: 9, flexWrap: 'wrap', alignItems: 'center' }}>
            <span className="lead">From week</span>
            <Stepper value={ph.from} min={1} max={52} format={String}
              onChange={(v) => setM((x) => { const p = [...x.phases]; p[phase] = { ...p[phase], from: v, to: Math.max(v, p[phase].to) }; return { ...x, phases: p }; })} />
            <span className="lead">to</span>
            <Stepper value={ph.to} min={1} max={52} format={String}
              onChange={(v) => setM((x) => { const p = [...x.phases]; p[phase] = { ...p[phase], to: v, from: Math.min(v, p[phase].from) }; return { ...x, phases: p }; })} />
          </div>
        </div>
        <div className="field">
          <label>{ph.times.length} times a day</label>
          <TimeEditor times={ph.times}
            onChange={(t) => setM((x) => { const p = [...x.phases]; p[phase] = { ...p[phase], times: t }; return { ...x, phases: p }; })} />
        </div>
        <div style={{ display: 'flex', gap: 9, marginTop: 18 }}>
          <button className="btn" onClick={() => setPhase(null)}>Done</button>
          <button className="btn danger" style={{ flex: '0 0 32%' }}
            onClick={() => { setM((x) => ({ ...x, phases: x.phases.filter((_, i) => i !== phase) })); setPhase(null); }}>
            Remove
          </button>
        </div>
      </>
    );
  }

  return (
    <>
      <h3>{isNew ? 'Add a medicine' : 'Edit medicine'}</h3>
      {!isNew && <p className="lead" style={{ margin: '4px 0 0' }}>{m.name}</p>}

      <div className="field">
        <label htmlFor="med-name">Name</label>
        <input id="med-name" className="inp" value={m.name} placeholder="e.g. Prednisolone acetate 1%"
          onChange={(e) => set({ name: e.target.value })} />
      </div>

      <div className="field">
        <label>Type — sets the cap colour</label>
        <div className="timelist">
          {MED_CLASSES.map((c) => (
            <button key={c.n} className={`tchip ${m.cls === c.n ? 'sel' : ''}`}
              onClick={() => set({ cls: c.n, capVar: c.v, capName: c.c })}>
              <span className="cap" style={{ width: 13, height: 13, borderWidth: 2, background: `var(${c.v})` }} />
              {c.n}
            </button>
          ))}
        </div>
      </div>

      <Seg label="Which eye" value={m.eye}
        opts={[{ l: 'Left', v: 'Left eye' as const }, { l: 'Right', v: 'Right eye' as const }, { l: 'Both', v: 'Both eyes' as const }]}
        onChange={(v) => set({ eye: v })} />

      <Seg label="Form" value={m.form ?? 'drop'}
        opts={[{ l: 'Drops', v: 'drop' as const }, { l: 'Ointment', v: 'ointment' as const }]}
        onChange={(v) => set({ form: v })} />

      {m.form !== 'ointment' && (
        <div className="field">
          <label>Drops each time</label>
          <Stepper value={m.drops} min={1} max={4} format={(v) => `${v} ${v === 1 ? 'drop' : 'drops'}`} onChange={(v) => set({ drops: v })} />
        </div>
      )}

      <Seg label="Alarm for this medicine" value={m.alarm} opts={ALARM_OPTS} onChange={(v) => set({ alarm: v })} />

      <div className="field">
        <label>Schedule &amp; taper</label>
        {m.phases.map((p, i) => (
          <button className="snd" key={i} onClick={() => setPhase(i)}>
            <b>
              {p.from === p.to ? `Week ${p.from}` : `Weeks ${p.from}–${p.to}`}
              <br />
              <span style={{ fontSize: 12.5, color: 'var(--fg-dim)', fontWeight: 400 }}>
                {p.times.length}× · {p.times.map(fmt).join(' · ')}
              </span>
            </b>
            <span className="tick">›</span>
          </button>
        ))}
        <button className="addt" onClick={() => {
          const last = m.phases[m.phases.length - 1];
          const from = Math.min(52, (last?.to ?? 0) + 1);
          set({ phases: [...m.phases, { from, to: from, times: last ? last.times.slice(0, Math.max(1, last.times.length - 1)) : [480] }] });
        }}>+ Add a taper step</button>
      </div>

      <div className="field">
        <label htmlFor="med-note">Note shown on the alarm</label>
        <input id="med-note" className="inp" value={m.note} placeholder="e.g. Shake the bottle first"
          onChange={(e) => set({ note: e.target.value })} />
      </div>

      <div style={{ display: 'flex', gap: 9, marginTop: 18 }}>
        <button className="btn" onClick={save} disabled={!m.name.trim()}>{isNew ? 'Add medicine' : 'Save'}</button>
        {!isNew && <button className="btn danger" style={{ flex: '0 0 32%' }} onClick={remove}>Delete</button>}
      </div>
    </>
  );
}

export function ActSheet({ seed, isNew, onClose }: { seed: Activity; isNew: boolean; onClose: () => void }) {
  const { update } = useStore();
  const [a, setA] = useState<Activity>(() => JSON.parse(JSON.stringify(seed)) as Activity);
  const set = (p: Partial<Activity>) => setA((x) => ({ ...x, ...p }));

  const save = () => {
    update((d) => {
      const i = d.acts.findIndex((x) => x.id === a.id);
      if (i >= 0) d.acts[i] = a; else d.acts.push(a);
    });
    onClose();
  };

  return (
    <>
      <h3>{isNew ? 'Add an activity' : 'Edit activity'}</h3>
      {!isNew && <p className="lead" style={{ margin: '4px 0 0' }}>{a.name}</p>}

      <div className="field">
        <label htmlFor="act-name">Name</label>
        <input id="act-name" className="inp" value={a.name} placeholder="e.g. Morning walk" onChange={(e) => set({ name: e.target.value })} />
      </div>

      <div className="field">
        <label>Category</label>
        <div className="timelist">
          {ACT_CLASSES.map((c) => (
            <button key={c.n} className={`tchip ${a.cls === c.n ? 'sel' : ''}`} onClick={() => set({ cls: c.n, capVar: c.v })}>
              <span className="cap" style={{ width: 13, height: 13, borderWidth: 2, background: `var(${c.v})` }} />
              {c.n}
            </button>
          ))}
        </div>
      </div>

      <div className="field">
        <label>Icon</label>
        <div className="timelist">
          {ICONS.map((ic) => (
            <button key={ic} className={`tchip ${a.icon === ic ? 'sel' : ''}`} onClick={() => set({ icon: ic })}>{ic}</button>
          ))}
        </div>
      </div>

      <div className="field">
        <label htmlFor="act-dur">How long / how much</label>
        <input id="act-dur" className="inp" value={a.dur} placeholder="e.g. 20 min, 1 glass" onChange={(e) => set({ dur: e.target.value })} />
      </div>

      <div className="field">
        <label>Which days</label>
        <DayPicker days={a.days} onChange={(d) => set({ days: d })} />
      </div>

      <div className="field">
        <label>{a.times.length} times a day</label>
        <TimeEditor times={a.times} onChange={(t) => set({ times: t })} />
      </div>

      <Seg label="Reminder" value={a.alarm} opts={ALARM_OPTS} onChange={(v) => set({ alarm: v })} />

      <div className="field">
        <label htmlFor="act-note">Note shown on the reminder</label>
        <input id="act-note" className="inp" value={a.note} onChange={(e) => set({ note: e.target.value })} />
      </div>

      <div style={{ display: 'flex', gap: 9, marginTop: 18 }}>
        <button className="btn" onClick={save} disabled={!a.name.trim()}>{isNew ? 'Add activity' : 'Save'}</button>
        {!isNew && (
          <button className="btn danger" style={{ flex: '0 0 32%' }}
            onClick={() => { update((d) => { d.acts = d.acts.filter((x) => x.id !== a.id); }); onClose(); }}>
            Delete
          </button>
        )}
      </div>
    </>
  );
}

export function AlarmSheet({ onClose }: { onClose: () => void }) {
  const { db, update } = useStore();
  const s = db.settings;
  const set = (p: Partial<typeof s>) => update((d) => { d.settings = { ...d.settings, ...p }; });

  return (
    <>
      <h3>Alarm &amp; reminders</h3>
      <p className="lead" style={{ margin: '4px 0 0' }}>How Nenai gets your attention when something is due.</p>

      <Seg label="When something is due" value={s.style} opts={ALARM_OPTS} onChange={(v) => set({ style: v })} />

      <div className="field">
        <label>Sound</label>
        {SOUNDS.map((x) => (
          <button className="snd" key={x.id} aria-pressed={s.sound === x.id}
            onClick={() => { set({ sound: x.id }); preview(x.id, s.vol, s.vibrate); }}>
            <span className="pl">▶</span><b>{x.name}</b><span className="tick">{s.sound === x.id ? '✓' : ''}</span>
          </button>
        ))}
      </div>

      <div className="field">
        <label htmlFor="vol">Volume</label>
        <input id="vol" type="range" min={0} max={100} value={Math.round(s.vol * 100)}
          onChange={(e) => set({ vol: Number(e.target.value) / 100 })}
          onMouseUp={() => preview(s.sound, s.vol, false)}
          onTouchEnd={() => preview(s.sound, s.vol, false)} />
      </div>

      <div className="field">
        <Toggle title="Vibrate" sub="Buzz as well as ring" value={s.vibrate} onChange={(v) => set({ vibrate: v })} />
        <Toggle title="Ring in silent mode" sub="Use the alarm channel so Do Not Disturb can't mute a dose"
          value={s.silentOverride} onChange={(v) => set({ silentOverride: v })} />
      </div>

      <Seg label="Snooze length" value={s.snooze}
        opts={[{ l: '5 min', v: 5 }, { l: '10 min', v: 10 }, { l: '15 min', v: 15 }]} onChange={(v) => set({ snooze: v })} />

      <Seg label="Keep ringing" value={s.ringFor}
        opts={[{ l: 'Until I answer', v: 0 }, { l: '2 min', v: 120 }, { l: '5 min', v: 300 }]} onChange={(v) => set({ ringFor: v })} />

      <Seg label="Mark missed after" value={s.missAfter}
        opts={[{ l: '30 min', v: 30 }, { l: '1 hour', v: 60 }, { l: '2 hours', v: 120 }]} onChange={(v) => set({ missAfter: v })} />

      <Seg label="Theme" value={s.theme}
        opts={[{ l: 'System', v: 'system' as const }, { l: 'Light', v: 'light' as const }, { l: 'Dark', v: 'dark' as const }]}
        onChange={(v) => set({ theme: v })} />

      <div className="note" style={{ marginTop: 16 }}>
        The alarm repeats until you tap Taken or Snooze — it never falls silent on its own.
        {isNative()
          ? ' It fires through Android’s alarm manager, so it still rings when Nenai is closed, the screen is off, or the phone has just rebooted.'
          : ' In a browser it can only ring while this page is open; the installed Android app rings with the phone locked.'}
      </div>

      {isNative() && (
        <button className="btn ghost" style={{ marginTop: 12 }} onClick={() => void Alarm.requestPermissions()}>
          Check alarm permissions
        </button>
      )}

      <button className="btn" style={{ marginTop: 12 }} onClick={onClose}>Done</button>

      <p className="lead" style={{ margin: '18px 0 0', textAlign: 'center', fontSize: 12.5 }}>
        Nenai · developed by Kannan
      </p>
    </>
  );
}

export { Sheet };
