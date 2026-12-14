---
name: maintain
description: Routine maintenance pass for willhao.com - check the live site, the VM (packages, reboot, disk, certs, PM2, SSH noise) and npm dependencies, report, then apply only what the user approves.
disable-model-invocation: true
---

# Maintenance pass

Two phases. Phase 1 changes nothing. Phase 2 runs only the items the user approves.

Start from the project memory note `2026-11-23-maintenance` (latest pass, held packages, facts not to re-investigate) and `vm-access`. When done, add a short dated entry to that note.

## Rules

- SSH: `ssh -o BatchMode=yes -o ControlMaster=auto -o ControlPersist=5m -o ControlPath=~/.ssh/cm-%C willhao-vm '...'` (keep the ControlPath short). If BatchMode fails, the key isn't in the agent: ask the user to run `! ssh-add --apple-use-keychain ~/.ssh/id_rsa`.
- Run git and pm2 as deploy: `su - deploy -c '...'`. Never pm2 as root.
- Never read `.env*` here or on the VM. No `ps aux` / `pgrep -fl` (argv leaks secrets); use `pm2 jlist`, `systemctl`.
- Never `npm i -g npm` on the VM (breaks `dpkg -V`).
- Pushing `main` deploys. Commit and push only on the user's word; one-line message, no attribution.

## Phase 1: check (read-only)

1. Live site: `curl` status for `https://willhao.com/`, `/projects`, `/api/health`, then the two live-row checks from CLAUDE.md (Live Rows): `/api/live` shows values, not nulls, and the osu! `aria-label` shows numbers, not dashes. Last runs: `gh run list --workflow deploy.yml --limit 3`.
2. VM:
   - `apt-get update -qq` then `apt-get -s dist-upgrade` (what would really install); mark security updates and put `nodejs` on its own line.
   - `/var/run/reboot-required` (and `.pkgs`), `uptime`, `uname -r`.
   - `df -h /`, `free -m`, `journalctl --disk-usage`; for cleanup candidates, `du -xh -d2 /root /home/deploy /var/log | sort -h | tail -15`.
   - `su - deploy -c 'pm2 jlist'`: status, restarts, uptime, memory.
   - `certbot certificates` (expiry dates).
   - `fail2ban-client status sshd`, `systemctl --failed`, last `unattended-upgrades` run.
   - `node -v`, `npm -v`, and whether the app checkout matches `origin/main`.
3. npm (local repo): `npm outdated`, `npm audit --omit=dev`, and `npm update --dry-run --min-release-age=7` for what an update would really change (indirect packages included). List a `next` bump on its own line.

Report in a short table: item, state, proposed action. Group proposals as: VM packages, reboot, certs, cleanup, npm. Ask which to apply.

## Phase 2: apply (only what was approved)

- **VM packages:** `systemd-run --wait --pipe -E NEEDRESTART_SUSPEND=1 -E DEBIAN_FRONTEND=noninteractive apt-get -y -o Dpkg::Options::=--force-confdef -o Dpkg::Options::=--force-confold dist-upgrade` (the conf options keep the edited nginx configs instead of stopping to ask; report any new `*.dpkg-dist` in `/etc`), then under the same `systemd-run` wrapper `apt-get -y autoremove --purge` and `apt-get clean`. If a reboot is approved, stop there. Otherwise `needrestart -b -r l` and restart flagged services by hand (ssh last), then repeat the live site check (Phase 1, step 1). Leave `dbus` and `systemd-logind` for the next reboot. `pm2-deploy.service` is a few seconds of 502, so only on an explicit yes.
- **Reboot:** only on an explicit yes (about 30 s outage). `ssh -O exit` the control socket first, then send the reboot over a one-off connection (`-o ControlPath=none` in place of the socket options), wait, repeat the live site check (Phase 1, step 1) and confirm PM2 resurrected the app.
- **Certs:** `certbot renew --dry-run --no-random-sleep-on-renew`.
- **Cleanup:** only exact paths named in the report with their size (`du -sh`), and only the ones approved. No globs, nothing under `/var/www/willhao.com`.
- **npm:** `npm update --min-release-age=7` (in-range only; the flag holds back versions under 7 days old). Skip anything listed as held in the memory note. Then `npm run format`, `npm run lint`, `npm run type-check`, and a build with `FIREBASE_*`, `SPOTIFY_*`, `OSU_*`, `GA_MEASUREMENT_ID` blank (set each `process.env.*` name the code reads to empty on the command line). Show the lockfile diff summary; commit "Update dependencies" and push only on the user's word, then watch the deploy run and repeat the live site check (Phase 1, step 1).

Finish with what changed, what was skipped and why, and anything that needs the user (for example a held major version).
