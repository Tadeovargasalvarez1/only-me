#!/usr/bin/env bash
# Compila la versión web pública y la sube a GitHub Pages (rama gh-pages, solo con el resultado).
set -euo pipefail
cd "$(dirname "$0")/.."
# El servicio de recordatorios está en avisos/.
EXPO_PUBLIC_AVISOS=https://onlyme-avisos.tadeovargasalvarez1.workers.dev BASE_URL=only-me npm run build:web
touch dist-web/.nojekyll # Sin esto, GitHub ignora la carpeta _expo.
export GIT_DIR=$(mktemp -d) GIT_WORK_TREE=$PWD/dist-web
trap 'rm -rf "$GIT_DIR"' EXIT
origen=$(env -u GIT_DIR -u GIT_WORK_TREE git remote get-url origin)
nombre=$(env -u GIT_DIR -u GIT_WORK_TREE git log -1 --format=%an) correo=$(env -u GIT_DIR -u GIT_WORK_TREE git log -1 --format=%ae)
cd dist-web
git init -q -b gh-pages
git -c core.autocrlf=false add -Af .
git -c user.name="$nombre" -c user.email="$correo" commit -qm "Versión web"
git push -qf "$origen" gh-pages
echo "Subida. GitHub la muestra en uno o dos minutos: https://tadeovargasalvarez1.github.io/only-me/"
