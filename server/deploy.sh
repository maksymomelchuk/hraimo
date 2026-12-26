#!/usr/bin/env bash
# Brings the newest commit of main to the web server: build into a new folder, then switch over in
# one step. A failed build leaves the running version alone and is tried again after 15 minutes, or
# at once when something new is pushed. Cron runs this every minute (server/install-cron.sh).
set -euo pipefail

cd "$(dirname "$(readlink -f "$0")")/.."

# Cron may start the next run while this one is still building.
if command -v flock >/dev/null; then
  exec 9>.git/deploy.lock
  flock -n 9 || exit 0
fi

BRANCH="${DEPLOY_BRANCH:-main}"
RETRY_AFTER_MIN=15
DEPLOYED=.git/deployed-commit
FAILED=.git/deploy-failed
say() { echo "[$(date '+%Y-%m-%d %H:%M:%S')] $*"; }
# Replaces a link in one step: there is no moment without a version.
point() { ln -sfn "$2" "$1.new" && node -e 'require("fs").renameSync(...process.argv.slice(1))' "$1.new" "$1"; }

# A connection that hangs must not hold the lock for ever.
git -c http.lowSpeedLimit=1000 -c http.lowSpeedTime=30 fetch --quiet origin "$BRANCH"
WANTED=$(git rev-parse "origin/$BRANCH")

[ "$(cat "$DEPLOYED" 2>/dev/null)" = "$WANTED" ] && exit 0
if [ "$(cat "$FAILED" 2>/dev/null)" = "$WANTED" ] && [ -n "$(find "$FAILED" -mmin -"$RETRY_AFTER_MIN")" ]; then
  exit 0
fi

say "building ${WANTED:0:7}"
# Written first and removed at the end, so it also counts when the build is killed.
echo "$WANTED" > "$FAILED"

git checkout --quiet --force --detach "$WANTED"
pnpm install --frozen-lockfile

mkdir -p releases
RUNNING=$(readlink current || true)
RELEASE="releases/$(date '+%Y%m%d-%H%M%S')-${WANTED:0:7}"
trap 'rm -rf "$RELEASE"' EXIT
pnpm build --outDir "$RELEASE"
for file in index.html sw.js sw-off.js manifest.webmanifest; do
  [ -s "$RELEASE/$file" ] || { say "the build has no $file"; exit 1; }
done

[ -z "$RUNNING" ] || point previous "$RUNNING"
point current "$RELEASE"
trap - EXIT
echo "$WANTED" > "$DEPLOYED"
rm -f "$FAILED"
say "deployed ${WANTED:0:7}"

# Everything below only tidies up.
for old in releases/*; do
  [ "$old" = "$RELEASE" ] || [ "$old" = "$RUNNING" ] || rm -rf "$old"
done
pnpm store prune >/dev/null || true
if [ -f /etc/caddy/Caddyfile ] && ! cmp -s server/Caddyfile /etc/caddy/Caddyfile; then
  say "server/Caddyfile differs from /etc/caddy/Caddyfile: see docs/server.md, \"A new Caddyfile\""
fi
