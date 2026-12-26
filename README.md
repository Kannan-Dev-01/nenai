# Nenai

**நினை** — "remember". A drops-and-routines tracker for recovering from eye surgery, and for
everything else in the day. Android app, fully offline.

<p align="center">
  <img src="docs/screenshots/today.jpg" width="240" alt="Today screen with the next drop and the day's doses">
  <img src="docs/screenshots/plan.jpg" width="240" alt="Plan screen: 17 doses a day as four staggered medicines">
  <img src="docs/screenshots/drops.jpg" width="240" alt="Drops screen with cap colours and schedules">
</p>

**[Download the APK (Android 7.0+)](https://github.com/Kannan-Dev-01/nenai/releases/latest)** ·
[Install guide](release/INSTALL.md) · Built by [Gokulakannan A](https://kannan-dev-01.github.io/portfolio-2.0/)

The app starts with a sample four-medicine schedule (shown above) so the first screen is not
empty; rename or delete it under **Drops → Edit**.

Two domains share one engine:

- **Medical** — medicines with their own schedules and their own tapers, which eye each goes in,
  and the standard ophthalmic cap colour so the right bottle can be picked up without reading a
  label.
- **Daily activity** — recurring routines with days of the week and streaks.

Both get the same reminders, the same day/month log and the same editing.

## Why it is built the way it is

- **A schedule per medicine, not one list of times.** Two drops cannot go in together — the second
  washes the first out — so a prescription of "13 times a day" is really three medicines staggered.
  Each one also tapers on its own clock: an antibiotic stops after a week while a steroid steps
  down over ten.
- **The alarm rings until it is answered.** A dose alarm that falls silent by itself looks exactly
  like one that was already taken. It uses Android's alarm stream, so Do Not Disturb cannot mute it.
- **Dark by default.** Light sensitivity is a real post-op symptom.
- **Atkinson Hyperlegible**, designed by the Braille Institute for low-vision readers, with large
  type and big targets throughout.
- **Offline, with no INTERNET permission.** Dose history is health data; it never leaves the phone,
  and it is excluded from Android backup and device transfer.

## Stack

Vite + React + TypeScript, Capacitor 8, and a native Java alarm plugin (`android/app/src/main/java/in/nenai/app`).

| Layer | Where |
|---|---|
| Scheduling, tapers, statuses, streaks | `src/domain/schedule.ts` |
| State + persistence + alarm arming | `src/store/store.tsx` |
| Native alarm bridge | `src/platform/alarm.ts` ↔ `AlarmPlugin.java` |
| The alarm itself | `AlarmScheduler` → `AlarmReceiver` → `AlarmActivity` + `AlarmRinger` |

Only **one** OS alarm is ever armed — the next dose. It re-arms itself on every fire, every
schedule edit and every boot, which keeps it correct without burning the platform's alarm quota.

## Build

```bash
npm install
npm run dev              # browser; the alarm can only ring while the page is open
./release-apk.sh         # signed APK into release/
./release-apk.sh 1.1 2   # bump versionName/versionCode first
```

Signing comes from `android/keystore.properties` + `android/keystore/nenai-release.jks`, both
git-ignored and not in this repository (debug builds need no key). **Every release must use that same key** or users have to uninstall before they can
update. The build script refuses to emit an unsigned APK, and fails if INTERNET creeps back in.

`android/app/src/debug/AndroidManifest.xml` exports the alarm receiver and screen so they can be
driven from `adb` during testing. The release manifest keeps both unexported.

Built by [Gokulakannan A](https://kannan-dev-01.github.io/portfolio-2.0/).
