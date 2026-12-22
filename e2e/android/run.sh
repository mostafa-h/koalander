#!/bin/sh
# Runs every Android flow. On failure, prints what is needed to understand it from the job log alone.
mkdir -p maestro-debug
adb logcat -c
maestro test e2e/android --debug-output maestro-debug
status=$?
adb logcat -d -v time > maestro-debug/logcat.txt
if [ $status -ne 0 ]; then
  echo '--- app log'
  grep -E 'AndroidRuntime|ReactNative|app\.koalander|ANR|Choreographer' maestro-debug/logcat.txt | tail -120
  echo '--- test log'
  find maestro-debug -name 'maestro.log' -exec grep -E 'RUNNING|COMPLETED|FAILED|not found|Exception' {} + | tail -80
  echo '--- screen'
  maestro hierarchy | grep -E '"(text|accessibilityText)" : "[^"]'
fi
exit $status
