#!/bin/sh
# Runs every Android flow, REPEAT times (default once). On failure, prints what is needed to
# understand it from the job log alone.
failed=0
# Widgets stay on the home screen when the app's data is cleared, and would fill it round after round.
# Only on an emulator: this resets the whole home screen.
reset_home() {
  [ "$(adb shell getprop ro.boot.qemu | tr -d '\r')" = 1 ] && adb shell pm clear com.android.launcher3 > /dev/null
}
for round in $(seq "${REPEAT:-1}"); do
  for flow in e2e/android/*.yaml; do
    out="maestro-debug/$round-$(basename "$flow" .yaml)"
    mkdir -p "$out"
    reset_home
    adb shell pm clear app.koalander > /dev/null
    adb logcat -c
    echo "=== round $round: $flow"
    maestro test "$flow" --debug-output "$out" && continue
    failed=1
    adb logcat -d -v time > "$out/logcat.txt"
    echo '--- app started and stopped'
    grep -E 'START u0|Start proc.*koalander|Killing.*koalander|Force stopping app\.koalander|Displayed app\.koalander|ANR in|AndroidRuntime.*(FATAL|Exception)|ReactNativeJS' "$out/logcat.txt"
    echo '--- what the test saw'
    python3 e2e/android/explain.py "$out"
    echo '--- files'
    find "$out" -type f
  done
done
exit $failed
