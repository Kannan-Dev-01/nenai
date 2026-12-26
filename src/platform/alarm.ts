import { Capacitor, registerPlugin } from '@capacitor/core';

export interface AlarmSpec {
  key: string;
  at: number;            // epoch ms
  title: string;         // "Prednisolone"
  body: string;          // "1 drop · Right eye · Pink cap"
  note: string;          // "Shake the bottle first"
  kind: 'med' | 'act';
  mode: 'full' | 'notify';
  sound: string;
  vibrate: boolean;
  ringFor: number;       // seconds; 0 = until answered
  snooze: number;        // minutes
  loud: boolean;         // use the alarm channel so DND can't mute a dose
}

export interface AlarmAction { key: string; action: 'taken' | 'snooze'; at: number }

/** fullScreen is the one that decides whether a dose takes over the screen or just buzzes. */
export interface Perms { exactAlarm: boolean; notifications: boolean; fullScreen: boolean }

export interface NenaiAlarmPlugin {
  schedule(o: { alarms: AlarmSpec[] }): Promise<{ count: number }>;
  cancelAll(): Promise<void>;
  /** Actions taken on the lock screen while the web layer wasn't running. */
  drainActions(): Promise<{ actions: AlarmAction[] }>;
  permissions(): Promise<Perms>;
  requestPermissions(): Promise<Perms>;
  preview(o: { sound: string; vibrate: boolean }): Promise<void>;
}

const native = registerPlugin<NenaiAlarmPlugin>('NenaiAlarm');

export const isNative = () => Capacitor.isNativePlatform();

/** On the web there is no OS alarm; the in-app screen is the only reminder. */
export const Alarm = {
  async schedule(alarms: AlarmSpec[]) {
    if (!isNative()) return { count: 0 };
    try { return await native.schedule({ alarms }); } catch { return { count: 0 }; }
  },
  async cancelAll() { if (isNative()) try { await native.cancelAll(); } catch { /* ignore */ } },
  async drainActions(): Promise<AlarmAction[]> {
    if (!isNative()) return [];
    try { return (await native.drainActions()).actions ?? []; } catch { return []; }
  },
  async permissions(): Promise<Perms> {
    const none = { exactAlarm: true, notifications: true, fullScreen: true };
    if (!isNative()) return none;
    try { return await native.permissions(); } catch { return none; }
  },
  async requestPermissions(): Promise<Perms> {
    const none = { exactAlarm: true, notifications: true, fullScreen: true };
    if (!isNative()) return none;
    try { return await native.requestPermissions(); } catch { return none; }
  },
};
