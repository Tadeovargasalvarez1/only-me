#!/usr/bin/env bash
# Compila y firma onlyme.apk en esta computadora (Git Bash). Queda en dist/onlyme.apk.
# Necesita Java 17 en ~/Android/jdk17, el SDK de Android en ~/Android/sdk y la llave en .firma/.
# Compila lo confirmado en git, en C:/o: una ruta corta y sin espacios (ver apk.init.gradle).
set -euo pipefail
cd "$(dirname "$0")/.."
raiz=$(pwd)
export JAVA_HOME="$(cygpath -w ~/Android/jdk17)" ANDROID_HOME="$(cygpath -w ~/Android/sdk)"
export PATH="$(cygpath "$JAVA_HOME")/bin:$PATH"
tools=$(ls -d ~/Android/sdk/build-tools/* | sort -V | tail -1)

# La llave se comprueba antes de compilar: si no abre, no se pierde tiempo.
export PASS="$(cat .firma/clave.txt)"
keytool -list -keystore .firma/onlyme.p12 -storetype PKCS12 -storepass:env PASS > /dev/null

[ -d /c/o/.git ] || git clone -q "$raiz" /c/o
git -C /c/o fetch -q origin && git -C /c/o reset -q --hard origin/HEAD
cd /c/o
cmp -s package-lock.json node_modules/.lock-usado || { npm ci --no-audit --no-fund; cp package-lock.json node_modules/.lock-usado; }
npx expo prebuild --platform android
# arm64: el procesador de casi todos los teléfonos Android actuales.
(cd android && ./gradlew :app:assembleRelease --console=plain --priority low --build-cache \
  -I "$(cygpath -m "$raiz/scripts/apk.init.gradle")" -PreactNativeArchitectures=arm64-v8a \
  "-Dorg.gradle.jvmargs=-Xmx5g -XX:MaxMetaspaceSize=1g")
cd "$raiz"
mkdir -p dist
java -jar "$tools/lib/apksigner.jar" sign --ks .firma/onlyme.p12 --ks-type PKCS12 --ks-pass env:PASS \
  --out dist/onlyme.apk /c/o/android/app/build/outputs/apk/release/app-release.apk
java -jar "$tools/lib/apksigner.jar" verify --print-certs dist/onlyme.apk
"$tools/zipalign.exe" -c -P 16 4 dist/onlyme.apk
ls -la dist/onlyme.apk
