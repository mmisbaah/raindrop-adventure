#!/bin/sh
# Assembles the single-file game from src/.
#   dist/raindrop-adventure.html  page body only (for hosts that add their own <html>/<head>, e.g. Claude Artifacts)
#   dist/index.html               standalone page you can open directly or deploy as a static site
set -e
cd "$(dirname "$0")"
OUT=dist/raindrop-adventure.html
mkdir -p dist
{
  cat src/head.html
  cat src/shell.html
  cat src/scene-kit.js src/engines.js \
      src/content/grade-1.js src/content/grade-2.js src/content/grade-3.js \
      src/content/grade-4.js src/content/grade-5.js src/content/grade-6.js \
      src/state.js src/views.js src/engine-screens.js src/home.js src/page-art.js src/controller.js
  echo '})();'
  echo '</script>'
} > "$OUT"
{
  echo '<!doctype html>'
  echo '<html lang="en">'
  echo '<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><style>body{margin:0}[hidden]{display:none!important}</style></head>'
  echo '<body>'
  cat "$OUT"
  echo '</body>'
  echo '</html>'
} > dist/index.html
echo "Built $OUT and dist/index.html"
