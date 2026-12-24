#!/usr/bin/env bash
# Recorre el APK instalado en el emulador. Lo lanza .github/workflows/android.yml.
set -uo pipefail
mkdir -p capturas
app=com.forma85.app
adb install onlyme.apk || exit 1
adb logcat -c
( cd capturas && maestro test --format junit --output informe.xml ../pruebas/android.yaml ); fallo=$?
adb exec-out screencap -p > capturas/final.png
# Los avisos programados deben quedar en el sistema.
adb shell dumpsys alarm | grep -A3 "$app" > capturas/alarmas.txt
echo "alarmas: $(grep -c "$app" capturas/alarmas.txt)"
adb shell dumpsys package $app | grep -E "POST_NOTIFICATIONS|EXACT_ALARM" | sort -u
adb shell dumpsys gfxinfo $app | grep -E "Total frames|Janky frames:|percentile" | tee capturas/fluidez.txt
adb logcat -d > capturas/logcat.txt
grep -E "FATAL EXCEPTION|ReactNativeJS.*(Error|error)" capturas/logcat.txt && fallo=1
[ "$(grep -c "$app" capturas/alarmas.txt)" -gt 0 ] || { echo "No hay avisos programados"; fallo=1; }
exit $fallo
