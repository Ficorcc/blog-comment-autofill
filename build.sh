#!/bin/bash
set -euo pipefail

cd "$(dirname "$0")"

NAME="博客评论自动填充"
VERSION="$(node -p "require('./manifest.json').version")"
OUT_DIR="dist"
OUT_FILE="$OUT_DIR/${NAME}-firefox-${VERSION}.xpi"

node --check matcher.js
node --check content.js
node --check popup.js
node --check options.js
node -e "JSON.parse(require('fs').readFileSync('manifest.json','utf8'))"

mkdir -p "$OUT_DIR"
rm -f "$OUT_FILE"
zip -r -X -q "$OUT_FILE" manifest.json matcher.js content.js popup.html popup.js popup.css options.html options.js options.css icons README.md

echo "已生成：$OUT_FILE"
