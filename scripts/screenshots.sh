#!/bin/sh
# Re-takes the README screenshots in docs/ from the built site. Needs Chrome and Python 3.
# Usage: npm run build && sh scripts/screenshots.sh
set -eu
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
PORT=4329
python3 -m http.server "$PORT" --bind 127.0.0.1 --directory dist >/dev/null 2>&1 &
SERVER=$!
trap 'kill $SERVER' EXIT
sleep 1
shot() { # name path
  # alarm: a hung headless Chrome must not hang the script
  perl -e 'alarm 30; exec @ARGV' "$CHROME" --headless --disable-gpu --hide-scrollbars --force-device-scale-factor=1 \
    --window-size=1280,800 --virtual-time-budget=3000 --screenshot="docs/$1.png" "http://127.0.0.1:$PORT$2" 2>/dev/null
}
shot home /
shot app /apps/documenso/
shot compare /compare/chatwoot-vs-zammad/
