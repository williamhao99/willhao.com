---
name: maintain
description: Routine maintenance pass for willhao.com - check the live site, the VM (packages, reboot, disk, certs, PM2, SSH noise) and npm dependencies, report, then apply only what the user approves.
disable-model-invocation: true
---

# Maintenance pass

Two phases. Phase 1 changes nothing. Phase 2 runs only the items the user approves.

Read the latest maintenance note (originally `2026-11-23-maintenance`) and `vm-access` when available. If the notes are missing on this machine, use the repository and current checks. Flag unknown package holds in the report. Record the results as a dated entry in the maintenance note if available, otherwise in the reply.

## Local shell

Use the existing `willhao-vm` SSH alias. Run Linux server commands on the VM. If access fails, finish the site and npm checks and report which VM checks are pending.

- **Windows PowerShell** - check access with `ssh.exe -o BatchMode=yes willhao-vm 'uptime'`. Use the same prefix for subsequent commands. Check `Get-Service ssh-agent` and `ssh-add.exe -l` for agent issues. If the key is missing, ask the user to load their configured key with `ssh-add.exe`. Use `curl.exe` for HTTP checks.
- **macOS** - check access with `ssh -o BatchMode=yes -o ControlMaster=auto -o ControlPersist=5m -o ControlPath=~/.ssh/cm-%C willhao-vm 'uptime'`. If the key is missing from `ssh-add -l`, ask the user to load their configured key with `ssh-add --apple-use-keychain`.
- **Linux** - use `ssh -o BatchMode=yes willhao-vm 'uptime'` and `ssh-add` for the configured key.

## Rules

- Run git and pm2 as deploy: `su - deploy -c '...'`. Never pm2 as root.
- Never read `.env*` here or on the VM. Use `pm2 list` and `systemctl`. Avoid process arguments and raw PM2 JSON, which can expose secrets.
- Never `npm i -g npm` on the VM (breaks `dpkg -V`).
- Pushing `main` deploys. Commit and push only on the user's word; one-line message, no attribution.

## Phase 1: check (read-only)

1. Check the HTTP status of `https://willhao.com/`, `/projects` and `/api/health`. Follow the Live Rows checks in `AGENTS.md`. Confirm that `/api/live` has values for all three services and the home page's osu! label contains numbers. Check recent deploys with `gh run list --workflow deploy.yml --limit 3`.
2. VM:
   - `apt-get update -qq` then `apt-get -s dist-upgrade` (what would really install); mark security updates and put `nodejs` on its own line.
   - `/var/run/reboot-required` (and `.pkgs`), `uptime`, `uname -r`.
   - `df -h /`, `free -m`, `journalctl --disk-usage`; for cleanup candidates, `du -xh -d2 /root /home/deploy /var/log | sort -h | tail -15`.
   - `su - deploy -c 'pm2 list'` for status, restarts, uptime and memory.
   - `certbot certificates` (expiry dates).
   - `fail2ban-client status sshd`, `systemctl --failed`, last `unattended-upgrades` run.
   - `node -v`, `npm -v`, and whether the app checkout matches `origin/main`.
3. npm (local repo): `npm outdated`, `npm audit --omit=dev`, and `npm update --dry-run --min-release-age=7` for what an update would really change (indirect packages included). List a `next` bump on its own line.

Report in a short table: item, state, proposed action. Group proposals as: VM packages, reboot, certs, cleanup, npm. Ask which to apply.

## Phase 2: apply (only what was approved)

- **VM packages:** `systemd-run --wait --pipe -E NEEDRESTART_SUSPEND=1 -E DEBIAN_FRONTEND=noninteractive apt-get -y -o Dpkg::Options::=--force-confdef -o Dpkg::Options::=--force-confold dist-upgrade` (the conf options keep the edited nginx configs instead of stopping to ask; report any new `*.dpkg-dist` in `/etc`), then under the same `systemd-run` wrapper `apt-get -y autoremove --purge` and `apt-get clean`. If a reboot is approved, stop there. Otherwise `needrestart -b -r l` and restart flagged services by hand (ssh last), then repeat the live site check (Phase 1, step 1). Leave `dbus` and `systemd-logind` for the next reboot. `pm2-deploy.service` is a few seconds of 502, so only on an explicit yes.
- **Reboot** - only on an explicit yes (about 30 s outage). If this session opened a shared connection on macOS, close it first with `ssh -S ~/.ssh/cm-%C -O exit willhao-vm`. Reboot over a fresh connection. Wait for the host to return, repeat the live site checks and confirm PM2 restored the app.
- **Certs:** `certbot renew --dry-run --no-random-sleep-on-renew`.
- **Cleanup:** only exact paths named in the report with their size (`du -sh`), and only the ones approved. No globs, nothing under `/var/www/willhao.com`.
- **npm** - `npm update --min-release-age=7` stays in range and skips releases under 7 days old. Respect known holds and the approved package list. For individual updates, pass the approved names to the command. Run `npm run format`, `npm run lint` and `npm run type-check`. Run `npm run build` on the proposed changes in a clean local copy without integration credentials or environment files. Show the lockfile diff summary. Commit "Update dependencies" and push only on the user's word, then watch the deploy run and repeat the live site checks.

Finish with what changed, what was skipped and why, and anything that needs the user (for example a held major version).
