#!/bin/sh
# Runs every Android flow, REPEAT times (default once). On failure, prints what is needed to
# understand it from the job log alone.
failed=0
for round in $(seq "${REPEAT:-1}"); do
  out="maestro-debug/round-$round"
  mkdir -p "$out"
  adb logcat -c
  echo "=== round $round"
  if ! maestro test e2e/android --debug-output "$out"; then
    failed=1
    adb logcat -d -v time > "$out/logcat.txt"
    echo '--- windows'
    adb shell dumpsys window | grep -E 'mCurrentFocus|mFocusedApp|mImeShowing' | sort -u
    echo '--- app log'
    grep -E 'AndroidRuntime|ReactNative|app\.koalander|ANR in|maestro|UiAutomation|Accessibility' "$out/logcat.txt" | tail -90
    echo '--- what the test saw'
    python3 e2e/android/explain.py "$out"
    echo '--- screen now'
    maestro hierarchy | grep -E '"(text|accessibilityText)" : "[^"]' | cut -c1-120 | tr -s ' ' | tr '\n' ';'
    echo
  fi
done
exit $failed
