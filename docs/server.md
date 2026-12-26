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

Two things have to be known before the start: the address of the GitHub repository (`OWNER/REPO` below), and who can log in to Cloudflare for `seacode.dev` (step 6).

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

## 2. Closing the container in

From now on nothing can open a connection to the container, and the container reaches the internet but nothing else at home. So work through `pct enter` on the Proxmox host: SSH into the container ends here.

**Automatic updates** for Debian, Node and cloudflared, every night; what still runs an old version is restarted. Node stays on version 24, and pnpm on the version of `package.json`.

```bash
apt-get install -y unattended-upgrades needrestart nftables
cat > /etc/apt/apt.conf.d/51hraimo <<'EOF'
APT::Periodic::Update-Package-Lists "1";
APT::Periodic::Unattended-Upgrade "1";
Unattended-Upgrade::Origins-Pattern {
	"site=deb.nodesource.com";
	"site=pkg.cloudflare.com";
};
EOF
echo '$nrconf{restart} = "a";' > /etc/needrestart/conf.d/hraimo.conf
```

**DNS** through public resolvers, because the router is about to be out of reach. The second line keeps Proxmox from writing the file anew, the third does the same for DHCP.

```bash
printf 'nameserver 1.1.1.1\nnameserver 9.9.9.9\n' > /etc/resolv.conf
touch /etc/.pve-ignore.resolv.conf
[ ! -f /etc/dhcp/dhclient.conf ] || echo 'supersede domain-name-servers 1.1.1.1, 9.9.9.9;' >> /etc/dhcp/dhclient.conf
```

**The firewall.** IPv6 is closed completely: devices at home can have public IPv6 addresses, which no list of private ones would cover, and everything needed here also works over IPv4.

```bash
cp /etc/nftables.conf /etc/nftables.conf.debian
cat > /etc/nftables.conf <<'EOF'
#!/usr/sbin/nft -f
flush ruleset

table inet hraimo {
	chain input {
		type filter hook input priority filter; policy drop;
		iif lo accept
		meta nfproto ipv6 drop
		ct state established,related accept
		# The answer to a request for an address (DHCP)
		udp sport 67 udp dport 68 accept
	}

	chain forward {
		type filter hook forward priority filter; policy drop;
	}

	chain output {
		type filter hook output priority filter; policy accept;
		oif lo accept
		meta nfproto ipv6 reject
		udp sport 68 udp dport 67 accept
		ip daddr {
			0.0.0.0/8, 10.0.0.0/8, 100.64.0.0/10, 127.0.0.0/8, 169.254.0.0/16,
			172.16.0.0/12, 192.168.0.0/16, 224.0.0.0/4, 240.0.0.0/4
		} reject
	}
}
EOF
nft -c -f /etc/nftables.conf && systemctl enable nftables && systemctl restart nftables
```

Check, then restart the container and check again:

```bash
systemctl is-enabled nftables && nft list table inet hraimo | grep -c policy    # enabled, 3
cat /etc/resolv.conf                                                           # 1.1.1.1 and 9.9.9.9
curl -sS -o /dev/null -w '%{http_code}\n' https://github.com                    # 200
G=$(ip route | awk '/^default/ {print $3}'); curl -sS -m 5 "http://$G"          # fails at once: could not connect
apt-get update && npm ping --registry https://registry.npmjs.org                # no errors
unattended-upgrade --dry-run --debug 2>&1 | grep 'Allowed origins'              # names deb.nodesource.com and pkg.cloudflare.com
```

From another device at home, `ping` and `curl` to the address of the container get no answer.

The home also has a public address, which no list of private ones covers. It is shown by `curl https://checkip.amazonaws.com` in the container; then, also in the container:

```bash
curl -m 5 http://PUBLIC_ADDRESS     # must not reach the router or a forwarded port: refused or timed out
```

Repeat it with `:PORT` for every port the router forwards. If something answers, close it on the Proxmox host or in the router, not in the container.

The rules stop everything that runs as `hraimo`, `caddy` or `cloudflared`. Somebody who became root in the container could remove them; the same two rules in the firewall of the Proxmox host would hold even then.

Undo: `systemctl disable --now nftables; mv /etc/nftables.conf.debian /etc/nftables.conf; rm /etc/apt/apt.conf.d/51hraimo /etc/needrestart/conf.d/hraimo.conf /etc/.pve-ignore.resolv.conf`, take the `supersede` line out of `/etc/dhcp/dhclient.conf`, and restart the container: Proxmox then writes `/etc/resolv.conf` again.

## 3. The user and the repository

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

## 4. The first build, then cron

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

## 5. The web server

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

## 6. The Cloudflare Tunnel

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

- "Always Use HTTPS" is optional: browsers open every `.dev` address over https by themselves, because the whole ending is on their built-in https-only list.
- Security, Bots: Bot Fight Mode stays off. On the free plan it covers the whole domain without exceptions, adds a script to HTML pages (our `no-transform` prevents that) and can stop ordinary programs. The app doesn't need it: there is nothing to log in to or to fill in, only static files, and Cloudflare's protection against floods is on in every plan.
- Rocket Loader, Email Address Obfuscation and the automatic Web Analytics script are off for this address. They change the page, and the app refuses a changed page: it would work, but never store a new version for offline use.
- No cache rule "Cache Everything" for this address, and Browser Cache TTL is "Respect Existing Headers".

Undo: `systemctl disable --now cloudflared; cloudflared service uninstall`, then delete the tunnel `hraimo` and the DNS record `hraimo` in the dashboard.

## 7. Checks from outside

From any computer:

```bash
U=https://hraimo.seacode.dev
for p in / /sw.js /manifest.webmanifest; do curl -s -o /dev/null -D - $U$p | grep -iE '^HTTP|cache-control|cf-cache-status'; done
A=$(curl -s $U/ | grep -o '/assets/index-[^"]*\.js'); curl -s -o /dev/null -D - $U$A | grep -iE '^HTTP|cache-control|cf-cache-status'
```

- The first three: `200`, `no-store`, and `cf-cache-status` is `DYNAMIC` or `BYPASS`, never `HIT`.
- The file with a hash: `200`, `max-age=31536000, immutable`, and `HIT` from the second time on.
- The page that arrives is the one that was built. Both lines must be the same:

```bash
curl -s https://hraimo.seacode.dev/ | sha256sum
sha256sum < /opt/hraimo/current/index.html      # on the server
```

Then on a phone: open the address, wait ten seconds, switch on flight mode and open it again. The game must start. An app on the Home Screen of an iPhone has a storage of its own: it has to be opened once with internet before it works without.

## Everyday

**A new version** needs nothing: push to `main`, and within about two minutes it is on the server. A phone loads it in the background and uses it at the next start; an app that is never closed takes it when it is left or opened again on the shelf.

**What happened:** `tail -20 /opt/hraimo/deploy.log`. A failed build leaves the running version alone. One that hangs is killed after 20 minutes. Both are tried again after 15 minutes, or at once after a new push. To try at once by hand: `rm /opt/hraimo/.git/deploy-failed`.

**Back to the version before**, until the next commit on `main`:

```bash
runuser -u hraimo -- ln -sfn "$(readlink /opt/hraimo/previous)" /opt/hraimo/current
```

For good: revert the commit on `main`.

**A new Caddyfile.** Changes in `server/Caddyfile` are not taken over by themselves, because that needs root. `deploy.log` says when the two differ. Repeat the last three commands of step 5.

## The way out: switching the service worker off for everybody

If phones are stuck on a broken version:

```bash
touch /opt/hraimo/sw-off
```

From now on `/sw.js` is a small script that deletes everything stored and removes itself. Phones look for it at every start and once an hour, always past their own storage and past every cache. A phone may need two starts: the first one fetches the script, the second one comes from the server. The game works as before, but only with internet.

Check: `curl -s https://hraimo.seacode.dev/sw.js | head -1` shows "The way out".

When the repaired version is deployed: `rm /opt/hraimo/sw-off`. Every phone stores the app again at its next start.

## Removing everything

The undo of steps 6, 5, 4, 3, 2 and 1, in this order. Apps that are already installed keep working offline until they are deleted from the phone; to end that too, do `touch /opt/hraimo/sw-off` a few weeks earlier.
