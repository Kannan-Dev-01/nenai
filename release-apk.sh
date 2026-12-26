#!/bin/sh
# Builds the signed, distributable Nenai APK into release/.
#
#   ./release-apk.sh            build at the version in android/app/build.gradle
#   ./release-apk.sh 1.1 2      set versionName 1.1 / versionCode 2, then build
#
# Signing comes from android/keystore.properties + android/keystore/nenai-release.jks.
# Every release MUST use that same key or users have to uninstall before they can update.
set -e
cd "$(dirname "$0")"

export JAVA_HOME="${JAVA_HOME:-/Applications/Android Studio.app/Contents/jbr/Contents/Home}"
export ANDROID_HOME="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
[ -s "$HOME/.nvm/nvm.sh" ] && . "$HOME/.nvm/nvm.sh" && nvm use >/dev/null 2>&1 || true

G=android/app/build.gradle

if [ -n "$1" ]; then
  NAME="$1"
  CODE="${2:?give a versionCode too, e.g. ./release-apk.sh 1.1 2}"
  sed -i '' "s/versionName \".*\"/versionName \"$NAME\"/" "$G"
  sed -i '' "s/versionCode [0-9]*/versionCode $CODE/" "$G"
  echo "Version set to $NAME (code $CODE)"
fi
VERSION=$(grep -o 'versionName "[^"]*"' "$G" | head -1 | cut -d'"' -f2)

# Refuse to ship unsigned: build.gradle leaves `release` unsigned when the keystore is
# missing, and an unsigned APK cannot be installed at all.
if [ ! -f android/keystore.properties ] || [ ! -f "android/$(grep '^storeFile=' android/keystore.properties | cut -d= -f2-)" ]; then
  echo "ERROR: android/keystore.properties or its .jks is missing — the APK would be unsigned." >&2
  exit 1
fi

echo "Building web…"
npm run build
echo "Syncing to Android…"
npx cap sync android >/dev/null
echo "Building signed APK…"
(cd android && ./gradlew assembleRelease --console=plain -q)

mkdir -p release
cp android/app/build/outputs/apk/release/app-release.apk "release/Nenai-$VERSION.apk"
echo ""
echo "Done: release/Nenai-$VERSION.apk"
ls -lh "release/Nenai-$VERSION.apk"

BT=$(ls -d "$ANDROID_HOME"/build-tools/* 2>/dev/null | sort -V | tail -1)
if [ -n "$BT" ] && [ -x "$BT/apksigner" ]; then
  echo ""
  PATH="$JAVA_HOME/bin:$PATH" "$BT/apksigner" verify --print-certs "release/Nenai-$VERSION.apk" \
    | grep -iE "^Verifies|scheme|DN:" || true
fi

# Nenai is offline-only. INTERNET creeping back in would be a real regression.
if [ -n "$BT" ] && [ -x "$BT/aapt2" ]; then
  if "$BT/aapt2" dump badging "release/Nenai-$VERSION.apk" 2>/dev/null | grep -q "android.permission.INTERNET"; then
    echo "ERROR: INTERNET permission is in the APK — Nenai is meant to be offline." >&2
    exit 1
  fi
  echo "No INTERNET permission — nothing can leave the phone."
fi
