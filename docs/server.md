# Setting up hraimo.seacode.dev

From an empty Debian 12 container to the working address. The app is only static files: Caddy serves them on `127.0.0.1:8080`, and the Cloudflare Tunnel is the only way in. Every minute cron looks for a new commit on `main`, builds it and switches over.

The container needs 1 GB of memory, 4 GB of disk and access to the internet. It needs no open port. All commands run as root unless they say otherwise. Every step ends with its check and its undo.

| Where | What |
|---|---|
| `/opt/hraimo` | the repository, owned by the user `hraimo` |
| `/opt/hraimo/releases/` | the running build and the one before |
| `/opt/hraimo/current`, `previous` | links to these two; Caddy serves `current` |
| `/opt/hraimo/deploy.log` | what the deploys did |
| `/etc/caddy/Caddyfile` | a copy of `server/Caddyfile` |

Two things have to be known before the start: the address of the GitHub repository (`OWNER/REPO` below), and who can log in to Cloudflare for `seacode.dev` (step 5).

## 1. Programs

Caddy comes from Debian, Node 24 from NodeSource, because Debian 12 has only Node 18.

```bash
apt-get update
apt-get install -y caddy cron curl git gnupg openssh-client ca-certificates
curl -fsSL https://deb.nodesource.com/gpgkey/nodesource.gpg.key | gpg --dearmor -o /usr/share/keyrings/nodesource.gpg
echo 'deb [signed-by=/usr/share/keyrings/nodesource.gpg] https://deb.nodesource.com/node_24.x nodistro main' > /etc/apt/sources.list.d/nodesource.list
apt-get update && apt-get install -y nodejs
npm install -g pnpm@10.5.0
```

Check:

```bash
node --version && pnpm --version && caddy version   # v24…, 10.5.0, 2.6.2 or newer
```

Undo: `npm uninstall -g pnpm; apt-get purge -y caddy nodejs; rm /etc/apt/sources.list.d/nodesource.list /usr/share/keyrings/nodesource.gpg`

## 2. The user and the repository

The build runs as a user of its own, never as root.

```bash
adduser --system --group --home /var/lib/hraimo --shell /bin/bash hraimo
install -d -o hraimo -g hraimo -m 755 /opt/hraimo
```

Public repository:

```bash
runuser -u hraimo -- git clone https://github.com/OWNER/REPO.git /opt/hraimo
```

Private repository: a key that can only read this one repository.

```bash
runuser -u hraimo -- mkdir -p -m 700 /var/lib/hraimo/.ssh
runuser -u hraimo -- ssh-keygen -t ed25519 -N '' -C hraimo-server -f /var/lib/hraimo/.ssh/id_ed25519
cat /var/lib/hraimo/.ssh/id_ed25519.pub
```

Maksym adds the printed line on GitHub: repository, Settings, Deploy keys, Add deploy key, "Allow write access" stays off. Then compare the fingerprint of GitHub with https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/githubs-ssh-key-fingerprints and clone:

```bash
runuser -u hraimo -- sh -c 'ssh-keyscan -t ed25519 github.com > ~/.ssh/known_hosts && ssh-keygen -lf ~/.ssh/known_hosts'
runuser -u hraimo -- git clone git@github.com:OWNER/REPO.git /opt/hraimo
```

Check:

```bash
runuser -u hraimo -- git -C /opt/hraimo fetch origin main && echo ok
```

Undo: `deluser --remove-home hraimo; rm -r /opt/hraimo`, and delete the deploy key on GitHub.

## 3. The first build, then cron

```bash
runuser -u hraimo -- /opt/hraimo/server/deploy.sh
```

It ends with `deployed <commit>` after about a minute. Then:

```bash
runuser -u hraimo -- /opt/hraimo/server/install-cron.sh
```

Check:

```bash
ls -l /opt/hraimo/current                  # a link to releases/…
runuser -u hraimo -- crontab -l            # one line with # hraimo-deploy
sleep 65; journalctl -u cron -n 3          # (hraimo) CMD …; deploy.log stays empty while nothing is new
```

Undo: `runuser -u hraimo -- sh -c "crontab -l | grep -vF '# hraimo-deploy' | crontab -"`

## 4. The web server

```bash
cp /etc/caddy/Caddyfile /etc/caddy/Caddyfile.debian
cp /opt/hraimo/server/Caddyfile /etc/caddy/Caddyfile
caddy validate --config /etc/caddy/Caddyfile
systemctl reload caddy
```

Check:

```bash
curl -sI http://127.0.0.1:8080/ | grep -iE '^HTTP|cache-control|content-security|x-robots'
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8080/sw.js      # 200
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8080/nothing    # 404
ss -ltn | grep 8080                                                       # only 127.0.0.1
```

The first command must show `200`, `Cache-Control: no-store, no-transform`, the security policy and `noindex, nofollow`.

Undo: `cp /etc/caddy/Caddyfile.debian /etc/caddy/Caddyfile && systemctl reload caddy`

## 5. The Cloudflare Tunnel

`seacode.dev` is already in the Cloudflare account. Install `cloudflared` from Cloudflare's own package source:

```bash
curl -fsSL https://pkg.cloudflare.com/cloudflare-main.gpg -o /usr/share/keyrings/cloudflare-main.gpg
echo 'deb [signed-by=/usr/share/keyrings/cloudflare-main.gpg] https://pkg.cloudflare.com/cloudflared any main' > /etc/apt/sources.list.d/cloudflared.list
apt-get update && apt-get install -y cloudflared
```

Log in. The command prints a link: Maksym opens it, chooses `seacode.dev` and taps Authorize.

```bash
cloudflared tunnel login
cloudflared tunnel create hraimo           # prints the tunnel ID
cloudflared tunnel route dns hraimo hraimo.seacode.dev
```

Write `/etc/cloudflared/config.yml` with the tunnel ID in both places:

```yaml
tunnel: TUNNEL_ID
credentials-file: /etc/cloudflared/TUNNEL_ID.json
ingress:
  - hostname: hraimo.seacode.dev
    service: http://127.0.0.1:8080
  - service: http_status:404
```

```bash
cp /root/.cloudflared/TUNNEL_ID.json /etc/cloudflared/
chmod 600 /etc/cloudflared/TUNNEL_ID.json
cloudflared --config /etc/cloudflared/config.yml tunnel ingress validate
cloudflared --config /etc/cloudflared/config.yml service install
systemctl status cloudflared --no-pager
rm /root/.cloudflared/cert.pem
```

`cert.pem` can manage the whole domain and the running tunnel doesn't need it. The files in `/etc/cloudflared` are secret and never go into the repository.

In the Cloudflare dashboard, for `seacode.dev`:

- SSL/TLS, Edge Certificates: "Always Use HTTPS" is on. Without https there is no service worker and no installing.
- Rocket Loader, Email Address Obfuscation and the automatic Web Analytics script are off for this address. They change the page, and the app refuses a changed page: it would work, but never store a new version for offline use.
- No cache rule "Cache Everything" for this address, and Browser Cache TTL is "Respect Existing Headers".

Undo: `systemctl disable --now cloudflared; cloudflared service uninstall`, then delete the tunnel `hraimo` and the DNS record `hraimo` in the dashboard.

## 6. Checks from outside

From any computer:

```bash
U=https://hraimo.seacode.dev
for p in / /sw.js /manifest.webmanifest; do curl -s -o /dev/null -D - $U$p | grep -iE '^HTTP|cache-control|cf-cache-status'; done
A=$(curl -s $U/ | grep -o '/assets/index-[^"]*\.js'); curl -s -o /dev/null -D - $U$A | grep -iE '^HTTP|cache-control|cf-cache-status'
curl -sI http://hraimo.seacode.dev/ | head -1
```

- The first three: `200`, `no-store`, and `cf-cache-status` is `DYNAMIC` or `BYPASS`, never `HIT`.
- The file with a hash: `200`, `max-age=31536000, immutable`, and `HIT` from the second time on.
- The last one: `301`.
- The page that arrives is the one that was built. Both lines must be the same:

```bash
curl -s https://hraimo.seacode.dev/ | sha256sum
sha256sum < /opt/hraimo/current/index.html      # on the server
```

Then on a phone: open the address, wait ten seconds, switch on flight mode and open it again. The game must start. An app on the Home Screen of an iPhone has a storage of its own: it has to be opened once with internet before it works without.

## Everyday

**A new version** needs nothing: push to `main`, and within about two minutes it is on the server. A phone loads it in the background and uses it at the next start; an app that is never closed takes it when it is left or opened again on the shelf.

**What happened:** `tail -20 /opt/hraimo/deploy.log`. A failed build leaves the running version alone. It is tried again after 15 minutes, or at once after a new push. To try at once by hand: `rm /opt/hraimo/.git/deploy-failed`.

**Back to the version before**, until the next commit on `main`:

```bash
runuser -u hraimo -- ln -sfn "$(readlink /opt/hraimo/previous)" /opt/hraimo/current
```

For good: revert the commit on `main`.

**A new Caddyfile.** Changes in `server/Caddyfile` are not taken over by themselves, because that needs root. `deploy.log` says when the two differ. Repeat the last three commands of step 4.

## The way out: switching the service worker off for everybody

If phones are stuck on a broken version:

```bash
touch /opt/hraimo/sw-off
```

From now on `/sw.js` is a small script that deletes everything stored and removes itself. Phones look for it at every start and once an hour, always past their own storage and past every cache. A phone may need two starts: the first one fetches the script, the second one comes from the server. The game works as before, but only with internet.

Check: `curl -s https://hraimo.seacode.dev/sw.js | head -1` shows "The way out".

When the repaired version is deployed: `rm /opt/hraimo/sw-off`. Every phone stores the app again at its next start.

## Removing everything

The undo of steps 5, 4, 3, 2 and 1, in this order. Apps that are already installed keep working offline until they are deleted from the phone; to end that too, do `touch /opt/hraimo/sw-off` a few weeks earlier.
