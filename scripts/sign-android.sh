#!/bin/sh
# Signs the APKs that were just built, the whole one and the one for phones, with the app's own key instead of the public test key.
# Use: sh scripts/sign-android.sh [check]   `check` only tells whether the key opens, before a long build.
# Needs ANDROID_KEYSTORE_BASE64 and ANDROID_KEYSTORE_PASSWORD, which GitHub keeps as secrets.
set -eu
if [ -z "${ANDROID_KEYSTORE_BASE64:-}" ] || [ -z "${ANDROID_KEYSTORE_PASSWORD:-}" ]; then
  echo "::error::The secrets ANDROID_KEYSTORE_BASE64 and ANDROID_KEYSTORE_PASSWORD are missing. See \"Signing and size\" in README.md."
  exit 1
fi
umask 077
folder=$(mktemp -d)
trap 'rm -rf "$folder"' EXIT
key="$folder/key"
# Copying from a terminal can add spaces and line endings, which mean nothing here.
text=$(printf %s "$ANDROID_KEYSTORE_BASE64" | tr -d '[:space:]')
strange=$(printf %s "$text" | tr -d 'A-Za-z0-9+/=' | wc -m)
if [ "$strange" -gt 0 ] || ! printf %s "$text" | base64 -d > "$key" 2> /dev/null; then
  echo "::error::ANDROID_KEYSTORE_BASE64 is not the whole text of a key file and nothing else: $strange characters do not belong there. Copy it again."
  exit 1
fi
keytool -list -keystore "$key" -alias koalander -storepass:env ANDROID_KEYSTORE_PASSWORD > /dev/null 2>&1 || { echo "::error::The key does not open: the password is wrong, the text is not whole, or the key is not named koalander."; exit 1; }
echo "The key opens."
[ "${1:-}" = check ] && exit 0

signer=$(ls -d "$ANDROID_HOME"/build-tools/*/apksigner | sort -V | tail -n 1)
for apk in android/app/build/outputs/apk/release/app-*.apk; do
  "$signer" sign --ks "$key" --ks-key-alias koalander --ks-pass env:ANDROID_KEYSTORE_PASSWORD "$apk"
  rm -f "$apk.idsig"
  signed=$("$signer" verify --print-certs "$apk")
  echo "$apk"
  echo "$signed" | grep 'SHA-256'
  if echo "$signed" | grep -q 'CN=Android Debug'; then
    echo "::error::The app still has the test key."
    exit 1
  fi
done
