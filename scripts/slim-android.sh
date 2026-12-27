#!/bin/sh
# Makes a copy of the APK that was just built, for phones: without what only an emulator on a computer needs.
# Run before sign-android.sh, because any change breaks a signature.
set -eu
folder=android/app/build/outputs/apk/release
whole="$folder/app-release.apk"
phone="$folder/app-phone.apk"
tools=$(ls -d "$ANDROID_HOME"/build-tools/*/ | sort -V | tail -n 1)
loose=$(mktemp -d)
trap 'rm -rf "$loose"' EXIT
cp "$whole" "$loose/app.apk"
zip -q -d "$loose/app.apk" 'lib/x86_64/*'
# Android refuses files whose parts do not start at even places.
"${tools}zipalign" -f -P 16 4 "$loose/app.apk" "$phone"
"${tools}zipalign" -c -P 16 4 "$phone"

# Nothing else may be missing.
unzip -Z1 "$whole" | grep -v '^lib/x86_64/' | sort > "$loose/expected"
unzip -Z1 "$phone" | sort > "$loose/found"
cmp "$loose/expected" "$loose/found"
grep -q '^lib/arm64-v8a/' "$loose/found" || { echo "::error::The APK for phones has no code for phones."; exit 1; }
unzip -tq "$phone"
ls -l "$whole" "$phone"
