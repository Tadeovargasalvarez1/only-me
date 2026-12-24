# onlyme

App personal de entrenamiento para iPhone y Android: planes por objetivo (perder grasa, ganar músculo, tonificar, fuerza, salud), en casa o en el gimnasio, caminatas, proteína, agua, peso y recordatorios. Todo se guarda en el teléfono, sin cuenta ni servidor.

Hecha con Expo SDK 58, React Native, TypeScript y SQLite.

## 1. Usarla en cualquier iPhone (versión web pública)

**https://tadeovargasalvarez1.github.io/only-me/**

Ábrela en **Safari**, toca **Compartir > Añadir a pantalla de inicio** y entra desde el icono. Después funciona sin conexión. Los registros se guardan solo en ese teléfono: si borras el icono, se borran. Esta versión no envía recordatorios.

Para publicar cambios, desde Git Bash:

```bash
bash scripts/publicar-web.sh
```

### Versión con recordatorios, en un servidor propio

**Ahora mismo no está montada en ningún sitio.** Es opcional, solo para tener recordatorios en iPhone. Usa un servidor propio con Docker (aquí, «mini PC»), dentro de una red Tailscale, en `~/forma85`. Su dirección va en `.servidor.local`, que no se sube al repositorio.

1. En el iPhone, enciende **Tailscale**.
2. Abre la dirección en **Safari** (no en modo privado).
3. Toca **Compartir > Añadir a pantalla de inicio**.
4. Abre onlyme desde el icono y completa tus datos **ahí**: Safari y la app instalada guardan sus datos por separado.

Después funciona sin conexión y sin Tailscale; solo lo necesita para recibir versiones nuevas.

- Tus registros y fotos se guardan en el iPhone. El mini PC solo entrega los archivos de la app.
- **Si borras el icono, se borran tus registros.** Todavía no hay copia de seguridad.
- La versión web no tiene vibración.

#### Recordatorios

Actívalos al empezar o en **Perfil > Recordatorios**, y pulsa **Enviar un aviso de prueba**. Necesitan iOS 16.4 o posterior y abrir la app desde el icono.

El iPhone prepara los avisos de las próximas 4 semanas y le da al mini PC solo las horas. A cada hora, el mini PC lo despierta a través de Apple y el iPhone pone el texto. Llegan aunque Tailscale esté apagado, pero hay que abrir la app con Tailscale encendido:

- al menos una vez cada 4 semanas, para renovarlos;
- después de cambiar un horario. Si entrenas sin Tailscale, puede llegarte igual el aviso de ese día.

El mini PC no recibe textos, registros ni fotos. Si un aviso dice solo «Tienes un recordatorio», abre la app con Tailscale encendido para ponerlo al día.

Para publicar cambios, desde Git Bash:

```bash
bash scripts/publicar.sh
```

Necesita un archivo `.servidor.local` en la raíz con `host=usuario@equipo` y `web=https://dirección:puerto`.

Por dentro conserva el nombre anterior, `forma85`: cambiarlo haría perder los datos guardados. En el mini PC usa los contenedores `forma85` (la app, puerto local 8093) y `forma85-avisos` (los recordatorios), definidos en `deploy/`. Si no llegan avisos: `docker logs forma85-avisos`. Para retirarla: `docker compose down -v` en esa carpeta y `tailscale serve --https=8444 off`.

## 2. Instalarla en Android

1. En el teléfono, abre [Releases](https://github.com/Tadeovargasalvarez1/only-me/releases).
2. Descarga **onlyme.apk**, ábrelo y permite instalar apps de ese origen cuando Android lo pida.

Necesita Android 7 o posterior y un procesador de 64 bits (arm64), como casi todos los teléfonos actuales. No usa el mini PC ni Tailscale: los registros y los recordatorios están en el teléfono. No comparte datos con la versión del iPhone, y desinstalarla borra lo registrado.

Para sacar una versión nueva, sube `expo.version` y `expo.android.versionCode` en `app.json`, confirma los cambios en git y ejecuta desde Git Bash:

```bash
bash scripts/apk.sh
```

Compila en esta computadora y deja `dist/onlyme.apk` firmado. Usa Java 17 y el SDK de Android de `C:\Users\User\Android` y la carpeta de trabajo `C:\o`. Se instala encima de la versión anterior sin perder datos.

**Actions > Compilar Android** hace lo mismo en GitHub y además prueba la app en un emulador, pero tarda bastante más. La prueba del emulador aún no se ha ejecutado nunca, y antes hay que actualizar allí los secretos `ANDROID_KEYSTORE` y `ANDROID_KEYSTORE_PASS` con la llave de `.firma`.

**Guarda una copia de la carpeta `.firma`** en un lugar seguro. No está en el repositorio. Contiene la llave que firma la app: sin ella, Android no acepta versiones nuevas encima de la instalada.

## 3. Probar la versión nativa en tu iPhone (sin compilar)

1. Instala **Expo Go** desde el App Store.
2. Conecta el iPhone y la computadora a la misma red wifi.
3. En esta carpeta, la primera vez:

```powershell
npm install
```

4. Arranca la app y escanea el código QR con la cámara del iPhone:

```powershell
npx expo start
```

Si no conecta, usa `npx expo start --tunnel`. Para juzgar la fluidez, arranca con `npx expo start --no-dev --minify`: el modo de desarrollo es más lento que la app final.

Expo Go necesita la computadora encendida, y lo que registres allí **no pasa** a la app instalada.

## 4. Instalar la versión nativa en iPhone

Compilar para iOS exige un Mac. Sin uno, GitHub presta el Mac para compilar y [xtool](https://github.com/xtool-org/xtool) firma e instala desde Windows. xtool no puede compilar por sí solo un proyecto de Expo.

### Paso A: generar `Forma85.ipa`

1. Sube esta carpeta a un repositorio **privado** de GitHub.
2. En la pestaña **Actions**, abre **Compilar iOS** y pulsa **Run workflow**.
3. Al terminar, descarga **Forma85** y descomprímelo: dentro está `Forma85.ipa`.

En repositorios privados, los minutos de Mac gastan la cuota gratuita de GitHub mucho más rápido que los de Linux. Revisa tu cuota en Settings > Billing.

### Paso B: preparar Windows (una sola vez)

En PowerShell como administrador, y reinicia si lo pide:

```powershell
wsl --install -d Ubuntu
```

```powershell
winget install usbipd
```

Dentro de Ubuntu:

```bash
sudo apt-get update && sudo apt-get install -y usbmuxd libimobiledevice-utils
curl -fL "https://github.com/xtool-org/xtool/releases/latest/download/xtool-$(uname -m).AppImage" -o xtool
chmod +x xtool && sudo mv xtool /usr/local/bin/
xtool auth
```

Si Ubuntu dice que falta FUSE, añade `--appimage-extract-and-run` justo después de `xtool`.

`xtool auth` pide tu Apple ID. Con una cuenta gratuita elige **Password**: usa interfaces no públicas de Apple y un servicio externo para simular un Mac, por lo que los autores de xtool aconsejan un Apple ID secundario. No hacen falta Swift ni Xcode para instalar un `.ipa` ya compilado.

### Paso C: instalar

1. Conecta el iPhone por USB y acepta «Confiar en esta computadora».
2. En PowerShell como administrador, busca el iPhone y anota su BUSID (por ejemplo `2-4`):

```powershell
usbipd list
```

3. Cambia `2-4` por el tuyo:

```powershell
usbipd bind --busid 2-4
```

```powershell
usbipd attach --wsl --busid 2-4
```

4. En Ubuntu, con la ruta donde guardaste el archivo:

```bash
xtool devices
xtool install /mnt/c/Users/User/Downloads/Forma85.ipa
```

5. En el iPhone activa **Ajustes > Privacidad y seguridad > Modo de desarrollador**, y confía en tu cuenta en **Ajustes > General > VPN y gestión de dispositivos**.

Si aparece `muxError`, sigue [esta solución](https://github.com/xtool-org/xtool/issues/19#issuecomment-2898986718).

**Con un Apple ID gratuito la app caduca a los 7 días.** Repite el paso C para renovarla, sin borrarla antes: al borrarla se pierden tus registros.

### Alternativa con cuenta de desarrollador de Apple (de pago)

Es más simple y dura mucho más. Expo compila, firma y te da un enlace de instalación:

```powershell
npx eas-cli@latest device:create
```

```powershell
npx eas-cli@latest build --platform ios --profile preview
```

La primera vez pedirá crear el proyecto y `eas.json`; el perfil `preview` debe tener `"distribution": "internal"`.

### Con un Mac

```bash
npm install && npx expo run:ios --device --configuration Release
```

## Código

| Carpeta | Contenido |
| --- | --- |
| `src/app` | Pantallas (Expo Router) |
| `src/components` | Diseño (`theme.ts`), componentes y animaciones |
| `src/lib` | Plan semanal, base de datos, fotos, recordatorios y sus pruebas |
| `src/lib/programs.ts` | Objetivos, rutinas por lugar y fuentes |
| `src/lib/exercises.ts` | Los 34 ejercicios: técnica y errores frecuentes |

```powershell
npm test
```

```powershell
npm run typecheck
```

```powershell
npm run lint
```

`npm run web` abre la versión web en modo de desarrollo.

## Qué debes saber

- En la versión nativa, los avisos de entrenamiento y caminata se programan para 28 días y se renuevan al abrir la app. Si pasas más tiempo sin abrirla, dejan de llegar.
- En la versión nativa, las fotos se guardan solo en la app, pero entran en la copia de seguridad de tu iPhone (iCloud o computadora) si la tienes activada.
- No es un dispositivo médico. El medicamento es un dato tuyo: la app no lo usa ni da indicaciones sobre él.
