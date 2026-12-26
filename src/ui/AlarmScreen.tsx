import { useEffect, useState } from 'react';
import { useStore } from '../store/store';
import { fmt } from '../domain/time';
import type { Dose, Item } from '../domain/types';
import { isMed } from '../domain/types';
import { startRing, stopRing } from '../platform/sound';
import { AlarmIllustration, SwipeAnswer } from './SwipeAnswer';
import { doseWord } from './labels';

/** In-app alarm. It repeats until answered — falling silent would read as "already taken". */
export function AlarmScreen({ dose, item, onClose }: { dose: Dose; item: Item; onClose: () => void }) {
  const { db, update } = useStore();
  const s = db.settings;
  const [cut, setCut] = useState(false);

  useEffect(() => {
    startRing(s.sound, s.vol, s.vibrate, s.ringFor, () => setCut(true));
    return () => stopRing();
  }, [s.sound, s.vol, s.vibrate, s.ringFor]);

  const answer = (how: 'taken' | 'snooze') => {
    stopRing();
    update((d) => {
      if (how === 'taken') d.events[dose.key] = 'taken';
      else d.snoozed[dose.key] = (d.snoozed[dose.key] ?? dose.base) + d.settings.snooze;
    });
    onClose();
  };

  const med = isMed(item);
  return (
    <div className="alarm" role="alertdialog" aria-modal="true" aria-label={`${item.name} due`}>
      <div className="ringing">
        {cut ? 'Stopped ringing — still waiting for you'
          : s.ringFor ? `Ringing — for ${s.ringFor / 60} more minutes`
            : "Ringing — it won't stop until you answer"}
      </div>

      <div className="alarm-mid">
        <AlarmIllustration kind={med ? 'med' : 'act'} />
        <div className="time tnum">{fmt(dose.at)}</div>
        <div className="nm">{med ? item.name.split(' ')[0] : item.name}</div>
        <div className="meta">
          {med
            ? `${doseWord(item)} · ${item.eye} · ${item.capName}`
            : `${item.dur ? item.dur + ' · ' : ''}${item.cls}`}
        </div>
        {item.note && <div className="note-pill">{item.note}</div>}
      </div>

      <div className="acts">
        <SwipeAnswer
          snoozeWord={`Snooze ${s.snooze} min`}
          takenWord="Taken"
          onTaken={() => answer('taken')}
          onSnooze={() => answer('snooze')}
        />
        <p className="swipe-hint">Drag right to confirm you took it · left to snooze</p>
      </div>
    </div>
  );
}
