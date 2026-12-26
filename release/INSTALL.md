# Nenai 1.1.1 — install guide

**File:** `Nenai-1.1.1.apk` (4.8 MB) · **Requires:** Android 7.0 or newer · phones and tablets

A drops-and-routines tracker with an alarm that does not give up. Everything stays on the
phone — the app has no INTERNET permission at all, so nothing can leave it.

---

## Installing

1. Open `Nenai-1.1.1.apk` on the phone.
2. Android will say **"For your security, your phone isn't allowed to install unknown apps
   from this source."** Tap **Settings** → turn on **Allow from this source** → press back.
3. Tap **Install**.
4. Play Protect may warn **"Unsafe app blocked"** or **"App not scanned"**. Every app that does
   not come from the Play Store gets this. Tap **More details → Install anyway**.
5. Open **Nenai**.

---

## Let the alarm actually ring — do this once

Nenai shows an orange bar at the top until Android has granted what an alarm clock needs.
**Tap "Fix" and follow it through.** There are up to three prompts:

| What Android asks | Why it matters |
|---|---|
| **Notifications** | Without this, no dose can reach you at all. |
| **Alarms & reminders** (exact alarms) | Without this, Android may delay a dose by up to 15 minutes. |
| **Full-screen notifications** | **The important one.** Without it the alarm cannot take over the screen, so a dose only buzzes quietly in the notification shade. Android 14 and newer do **not** grant this to a sideloaded app automatically. |

On some phones (Xiaomi, Oppo, Vivo, Samsung) also set **Battery → Unrestricted** for Nenai, or
the system may stop it overnight.

---

## How the alarm behaves

When a dose is due the phone wakes and the alarm screen takes over, even on the lock screen. It
shows which medicine, which eye, the cap colour, and any note like "shake the bottle first".

**You answer by dragging the button in the middle** — right to confirm you took it, left to
snooze. The button turns amber with a ✓ as you pull right, grey with a clock as you pull left, so
you can see which way you are going before you let go. A short drag springs back and changes
nothing. This is deliberate: an alarm goes off next to a sleeping person, and a button gets
dismissed by a knuckle or a pocket without anyone reading it.

It **keeps ringing until you answer**. It does not fall silent by itself — silence would look
exactly like a dose you had already taken.

The sound rides Android's alarm stream, so silent mode and Do Not Disturb cannot mute it. You can
change the tone, volume, snooze length and how long it rings under the 🔔 button.

Answers tapped on the lock screen are recorded even if the app was closed. Alarms survive a
reboot.

Each medicine and each activity can override the global setting — a steroid can take the full
screen while a lubricant or a water reminder stays a quiet notification.

---

## What it asks for, and why

| Permission | Used for |
|---|---|
| Notifications | Showing the dose reminder |
| Exact alarms, full-screen notifications | Ringing on time, over the lock screen |
| Wake lock, vibrate | Waking the screen and buzzing |
| Run at boot | Re-arming the next dose after a restart |

There is **no INTERNET permission**, no account and no cloud. Dose history never leaves the phone
and is excluded from Android backup and device transfer.

---

## Troubleshooting

**"App not installed as package conflicts with an existing package"** — a different build of Nenai
is already on the phone. Settings → Apps → Nenai → Uninstall, then install again. If Nenai is not
in the list, check Settings → Apps → ⋮ Show system, and any secure or work profile (Samsung Secure
Folder, Motorola Vault Profile, Private Space) — apps installed there are invisible from the main
profile.

**The alarm only buzzes, it never takes over the screen** — the full-screen notification permission
is not granted. Settings → Apps → Nenai → **Full-screen notifications** → allow. Or tap **Fix** on
the orange bar in the app.

**A dose rings late** — exact alarms are off, or the phone is restricting Nenai's battery usage.

---

## Your schedule

Nenai starts with a sample schedule of four: a **steroid drop** (7× a day, 8 am to 8 pm, every
two hours), a **lubricant drop** (7× a day, 8:30 am to 8:30 pm — deliberately offset by half an
hour so two drops never land together), an **antibiotic drop** (8 am and 8 pm) and an **ointment** at
9 pm.

Rename them to your own medicines under **Drops → Edit**. Everything else — times, which eye, how many
drops, whether it is drops or ointment, and the reminder style — is editable there too.

Daily activity starts empty; add your own routines when you want them.

## Updating later

New versions install over 1.1.1 and keep your history, as long as they are built with the same
keystore. Bump the version each time:

```bash
./release-apk.sh 1.2 4      # versionName 1.2, versionCode 4
```

`versionCode` must increase every release or Android refuses the update.

## Build details

| | |
|---|---|
| Package | `in.nenai.app` |
| Version | 1.1.1 (versionCode 3) |
| Min / target SDK | 24 (Android 7.0) / 36 |
| Signed with | `android/keystore/nenai-release.jks`, alias `nenai`, v2 + v3 |
| Certificate | `CN=Nenai, O=Kannan, C=IN` · SHA-256 `11d418c3…c4d1de86` |
| Stack | Vite + React + TypeScript, Capacitor 8, native Java alarm plugin |
