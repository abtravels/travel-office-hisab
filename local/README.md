# AB Local Worker (Phase A — PC only, no Cloudflare)

Runs the same `pricebot-worker.js` locally with Wrangler's local runtime (Miniflare):
- URL: `http://127.0.0.1:8787`
- KV + Durable Object state persisted in `local/.wrangler-state/` (gitignored)
- No Cloudflare account/request/CPU limits. Only your AI provider/Meezab portal limits apply.
- Secrets read from repo-root `.dev.vars` (gitignored). Needed keys:
  - `AI_GATEWAY_API_KEY` (Vercel Token Pass / AI Gateway) and optional `AI_MODEL`
  - `AGENT_KEY` (same value as `agent/config.json`)
  - `MEZ_USER`, `MEZ_PASS`, optional `MEZ_SUBCOMPANY` (default 278) for Meezab
  - optional `TELEGRAM_BOT_TOKEN`, `DISCORD_WEBHOOK`, `IGNAV_API_KEY`
- Start: `powershell -ExecutionPolicy Bypass -File local/start-local.ps1`
- App: Settings → Telegram/Worker section → tick **Use local Worker on this PC** (device-local; does not sync).
- PC Agent: `agent/config.json` → `"workerUrl": "http://127.0.0.1:8787"`.
- App/Agent origin `https://abtravels.github.io` is allowed by the Worker's origin check; loopback `127.0.0.1` is treated as secure by Chromium so HTTPS app can call it.

If Meezab credentials are empty, `/meezab/search` fails; Sastaticket/Agent + AI assistant still work. Cloudflare secrets are write-only and cannot be exported — put the same values in `.dev.vars`.
