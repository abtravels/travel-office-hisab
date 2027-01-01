# AB Agent — PC browser worker (Phase 3 MVP)

Lightweight **Node + Playwright** background worker. It uses the PC's installed Brave/Chrome/Edge (no Electron, no bundled browser) and talks to the Cloudflare Worker queue.

- **Meezab** → Worker API directly (no browser, fastest).
- **Google Flights** → Playwright browser on the installed browser, reads visible fares (best effort; `--headed` to watch / solve consent).
- **Sastaticket** → profile-driven browser adapter. Put a direct results URL template in `agent/sites.json` (`{from}`, `{to}`, `{date}`, `{returnDate}`, `{adults}`, `{children}`). Selectors/URL may need one-time calibration on the live site (`--headed --debug` writes `agent/debug-sastaticket.txt`).
- **Anti-bot/captcha:** run with `--headed` to see the window; solve a captcha/consent once in the persistent profile (`agent/.profile-<site>`); if blocked, the result reports it instead of failing silently.

## One-time setup

1. Worker secret: Cloudflare → Worker **ab-travels-ignav** → Settings → Variables and Secrets → add secret **`AGENT_KEY`** = any long random string (e.g. 32+ chars). Save/deploy.
2. On the PC (in this repo folder), create `agent/config.json` from `agent/config.example.json` and paste the same `AGENT_KEY` value. Do **not** commit `agent/config.json`.
   - Or use env vars: `WORKER_URL` (default built-in), `AGENT_KEY`, `BROWSER_PATH` (optional).
3. Check: `node agent/agent.mjs doctor`
4. Single search:
   ```powershell
   node agent/agent.mjs search --from ISB --to JED --date 2027-01-27 --adults 1 --sites meezab,sastaticket
   node agent/agent.mjs search --from ISB --to JED --date 2027-01-27 --sites sastaticket --headed
   ```
5. Always-on daemon (polls Worker queue):
   ```powershell
   node agent/agent.mjs daemon
   ```
   For Windows startup, run `powershell -ExecutionPolicy Bypass -File agent/install-startup.ps1` (creates a Scheduled Task at logon for the current user; edit paths inside if needed).

## Worker queue API (Worker v4.31+)

- `POST /agent/enqueue` (app origin only): `{ from, to, date, returnDate?, adults, children, cabin, sites }` → `{ ok, id }`
- `POST /agent/next` (`X-Agent-Key`): claims next queued task
- `POST /agent/result` (`X-Agent-Key`): `{ id, ok, result, error }`
- `POST /agent/heartbeat` (`X-Agent-Key`): `{ name, version, browser }`
- `GET /agent/status` (app origin): `{ online, heartbeat, agentKeyConfigured }`
- `GET /agent/result?id=...` (app origin): task result

## Memory / speed

Agent process is small (~50–80 MB) + the browser it launches (~150–300 MB). Meezab searches spend no browser memory. `--headed` is slower but better for consent/captcha; default headless.

## Security / limits

- Agent key is sent only in the `X-Agent-Key` header and is never printed.
- Use a separate browser profile (`agent/.profile-*`); don't log into banking/payment in that profile.
- Bot never books or pays; OTA sites may block automation/captcha — respect their terms and use it for your own office work.
- Each Meezab task spends Meezab daily budget; each AI/browser task takes 10–40s.
