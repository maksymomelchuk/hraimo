#!/usr/bin/env bash
# Installs (or replaces) the crontab entry that runs deploy.sh every few minutes, for the user who
# runs this script: server/install-cron.sh [minutes, 1 by default]
set -euo pipefail

cd "$(dirname "$(readlink -f "$0")")/.."
DIR=$(pwd)
INTERVAL="${1:-1}"
if ! [[ "$INTERVAL" =~ ^[0-9]+$ ]] || [ "$INTERVAL" -lt 1 ] || [ "$INTERVAL" -gt 59 ]; then
  echo "The interval must be a number of minutes from 1 to 59. Got: '$INTERVAL'" >&2
  exit 1
fi

MARKER="# hraimo-deploy"
# Cron has a short PATH; the one of now knows node and pnpm. A build that hangs is ended after 20 minutes.
LINE="*/$INTERVAL * * * * cd $DIR && PATH=$PATH timeout 20m server/deploy.sh >> $DIR/deploy.log 2>&1 $MARKER"
{ crontab -l 2>/dev/null | grep -vF "$MARKER" || true; echo "$LINE"; } | crontab -

echo "Installed: $LINE"
echo "Log: $DIR/deploy.log"
echo "Remove with: crontab -l | grep -vF '$MARKER' | crontab -"
