# Spotify Web API notes

Everything non-obvious learned in Aug 2026 while root-causing the widget's
"Nothing played yet" incident and hardening `lib/data/spotify.ts`. Dates are
load-bearing - Spotify changed a lot in 2024-2026.

## The quota system (development mode)

- Official since the Jul 23, 2026 blog post ("Web API quota updates for
  Development Mode"). Quota is per developer account - all Client IDs share
  one budget (cap raised from 1 to 25 Client IDs at the same time). The
  `spotify-auth` tooling and any testing draw from the site's budget.
- Endpoints are grouped into unpublished "quota buckets"; groupings and
  limits are undocumented and "subject to change".
- Exhaustion returns HTTP 429 with body
  `{"error":{"status":429,"message":"Too many requests","reason":"QUOTA_EXCEEDED"}}`.
  The `reason` field is the documented way to tell quota exhaustion apart
  from classic rate limiting. Always read it.
- This is separate from the classic rolling 30-second rate limit, which
  still exists with much lower limits in dev mode.
- Retry-After magnitudes: seconds for the rolling window; 12-19 hours
  observed for quota bans (community reports: 19,056s, 43,200s, 49,000s,
  68,167s) - and sometimes the header is absent entirely on daily blocks.
- Blocking is per endpoint/bucket: one endpoint can 429 all day while the
  others work fine.
- Sending requests into an active ban extends it (one documented case grew
  to ~48h). Never probe faster than the Retry-After.
- Enforcement predates the docs: hidden daily blocks reported 2023-2024,
  and a stricter unannounced wave around Dec 15, 2025.

## The incident (Aug 17, 2026)

- 2s idle polling of `recently-played` = ~43,200 calls/day, which exhausted
  that endpoint's daily quota - it returned 429 QUOTA_EXCEEDED essentially
  all day, every day.
- `currently-playing` lives in a separate, healthy bucket - which is why
  the widget still updated instantly on play while showing the placeholder
  when idle.
- The old code conflated any non-OK response with "no history" and cached
  the "Nothing played yet" placeholder over good data.
- Post-fix idle cadence: ~1,440 recently-played calls/day (60s throttle);
  probes into an active ban: 24/day (1h gate).

## Endpoint quirks

`/v1/me/player/recently-played`:

- Intermittently returns 200 with an EMPTY items array for accounts that
  do have history (spotify/web-api#915, known since 2018, never fixed).
  Treat as a transient upstream state, never as "no history".
- Officially does not include podcast episodes - episode-heavy listening
  looks like an empty/stale history.
- Community reports of wrong tracks and incorrect `played_at` values
  (2024-2025). Guard timestamp parsing (`Number.isFinite`).

`/v1/me/player/currently-playing`:

- 204 No Content = nothing playing / no active device. Long-standing gap:
  204 is not documented on this endpoint's own reference page.
- False 204s can occur while music is actually playing (Spotify Connect
  state desync; clears when the client restarts).
- `item` can be null (ads, unfetched types). `additional_types=episode` is
  required to receive episode objects - without it, episodes arrive as
  `item: null` with `currently_playing_type: "episode"`.
- Local files arrive as track objects with `is_local: true`.

## Auth and refresh tokens

- Refresh tokens hard-expire 6 months after the ORIGINAL authorization
  (announced Jun 18, 2026; enforced Jul 20, 2026 for existing apps - the
  day this site's token died). Refreshing does NOT extend the lifetime and
  token rotation does not reset the clock. Re-auth is a permanent ~6-month
  chore now.
- Expiry/revocation surfaces as 400 `invalid_grant` from the token
  endpoint. Official guidance: do not retry - discard tokens and re-run
  the authorization flow. The data layer gates 400s for 1h accordingly.
- The refresh response only sometimes includes a new `refresh_token` -
  store it when present, keep using the old one otherwise. Rotated tokens
  live only in process memory and are lost on PM2 restart (harmless - the
  env token stays valid until its own expiry).
- The token endpoint has no documented separate rate limit, but 429s on it
  have been observed since the Dec 2025 enforcement wave. Cache the ~1h
  access token; never poll the token endpoint.
- Re-auth runbook: `npm run spotify-auth` - handles consent, local
  `.env.local`, SSH deploy to the droplet, PM2 restart, live verification,
  and opens a calendar reminder for the next cycle. Sign-in click is the
  only manual step.

## Dev-mode policy timeline

- Nov 27, 2024: recommendations, audio-features, related-artists, etc.
  removed for dev-mode apps. Player endpoints untouched.
- Apr 15, 2025: extended quota mode restricted to orgs with 250k+ MAU.
- Feb 2026: dev mode requires a Premium owner account, 5 authorized users;
  player endpoints explicitly kept; `available_markets` and `popularity`
  removed from track objects.
- Jun 18, 2026: refresh token expiration announced.
- Jul 23, 2026: quota system documented; QUOTA_EXCEEDED reason added;
  25 Client IDs sharing one per-account budget.

## Invariants in lib/data/spotify.ts (verify before changing that file)

1. At most 1 recently-played call per 60s while idle - in EVERY failure
   mode (thrown, non-OK, cold start). `lastRecentlyPlayedAt` is stamped
   before the request so failed attempts consume the window too.
2. Retry-After is honored (capped at 1h per probe; each probe re-reads a
   fresh value, so multi-hour bans hold at ~1 probe/h). Never probe a
   quota ban faster than that.
3. The first 204 after a listening session dies fires the history call
   immediately - instant song detection is entirely currently-playing's 2s
   job, and nothing may slow the happy path.
4. Errors never overwrite cached data. Last-played entries serve stale
   indefinitely; playing/paused claims cap at 5 min, then demote to
   last-played (never drop).
5. Only the 2s timer in `instrumentation.ts` calls Spotify. Pages and polls
   read memory, so open tabs never add calls.
6. `currentFailing` clears only once the reply body is read, and a wait is
   computed before it is added to the clock (`Date.now() + (await ...)`
   reads the clock first and retries early).

The two backoff gates (`backoffUntil` for token + currently-playing,
`recentBackoffUntil` for recently-played) exist so a recently-played ban
never stalls currently-playing. The reverse does stall: while `backoffUntil`
is set nothing runs, so history waits for it to end (the failing call
itself reads history only when nothing is cached yet). All of this was verified with a simulation harness (mock
fetch + fake clock driving the real module, measuring upstream request
counts per scenario) - regenerate one before making changes here. Include
slow replies and bodies that stall or break: instant mock replies hid two
defects on Nov 25, 2026.
