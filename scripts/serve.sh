#!/bin/sh
set -eu

port=${PORT-7300}
case "$port" in
  73[0-9][0-9]) ;;
  *) echo "Use PORT=7300 through 7399." >&2; exit 1 ;;
esac
if [ "$#" -ne 1 ]; then
  echo "Use PORT to select the site port." >&2
  exit 1
fi
export NEXT_PUBLIC_SERVER_URL="http://127.0.0.1:$port"
case "$1" in
  build) exec next build ;;
  dev|start) ;;
  https) export NEXT_PUBLIC_SERVER_URL="https://127.0.0.1:$port"; set -- dev --experimental-https ;;
  *) exit 1 ;;
esac
# macOS can bind loopback over a wildcard listener and hide a running server.
if [ "$(uname -s)" = Darwin ] && /usr/sbin/lsof -nP -iTCP:"$port" -sTCP:LISTEN -t >/dev/null; then
  echo "Port $port already has a listener. Choose another PORT." >&2
  exit 1
fi
echo "Starting on $NEXT_PUBLIC_SERVER_URL (Ctrl-C to stop)"
exec next "$@" --hostname 127.0.0.1 --port "$port"
