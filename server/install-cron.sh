#!/usr/bin/env bash
# Installs (or replaces) the crontab entry that runs deploy.sh every minute, for the user who
# runs this script.
set -euo pipefail

cd "$(dirname "$(readlink -f "$0")")/.."
DIR=$(pwd)

MARKER="# hraimo-deploy"
# Cron has a short PATH; the one of now knows node and pnpm. After 20 minutes everything the deploy
# started is killed. The gentler signal (also with -k) would end only the script: a build that
# ignores it would live on and hold the lock for ever.
LINE="* * * * * cd $DIR && PATH=$PATH timeout -s KILL 20m server/deploy.sh >> $DIR/deploy.log 2>&1 $MARKER"
{ crontab -l 2>/dev/null | grep -vF "$MARKER" || true; echo "$LINE"; } | crontab -

echo "Installed: $LINE"
echo "Log: $DIR/deploy.log"
echo "Remove with: crontab -l | grep -vF '$MARKER' | crontab -"
