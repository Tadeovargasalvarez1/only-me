#!/usr/bin/env bash
# Compila la versión web y la publica en el mini PC, junto con el servicio de avisos.
# Los iPhone reciben la versión nueva al cerrar y volver a abrir la app.
set -euo pipefail
cd "$(dirname "$0")/.."
. ./.servidor.local # host=usuario@equipo y web=https://dirección:puerto
npm run build:web
tar -cf - --exclude=node_modules -C deploy . | ssh "$host" 'tar -xmf - -C ~/forma85'
# Primero los archivos nuevos y al final sw.js, que es lo que activa la versión.
tar -cf - --exclude=metadata.json --exclude=sw.js -C dist-web . | ssh "$host" 'tar -xmf - -C ~/forma85/dist && chmod -R a+rX ~/forma85'
ssh "$host" 'cat > ~/forma85/dist/sw.js' < dist-web/sw.js
# --force-recreate: nginx solo ve su configuración nueva si se vuelve a montar el archivo.
ssh "$host" 'cd ~/forma85 && docker compose up -d --build --quiet-pull --force-recreate web avisos'
curl -fsS --retry 5 --retry-delay 1 --retry-all-errors "$web/api/avisos/clave" > /dev/null
echo "Publicada en $web"
