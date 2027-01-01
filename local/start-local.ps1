# Runs the AB Travels Worker locally on this PC (no Cloudflare).
# Usage: powershell -ExecutionPolicy Bypass -File local/start-local.ps1
# Secrets are read from the repo-root .dev.vars (gitignored).
$ErrorActionPreference = "Stop"
$repo = Split-Path -Parent $PSScriptRoot
Set-Location $repo
if (-not (Test-Path (Join-Path $repo ".dev.vars"))) { throw ".dev.vars not found in $repo" }
$env:WRANGLER_SEND_METRICS = "false"
$env:WRANGLER_HIDE_BANNER = "true"
Write-Host "AB Local Worker starting on http://127.0.0.1:8787 (Ctrl+C to stop)"
npx --yes wrangler dev -c wrangler.pricebot.toml --local --ip 127.0.0.1 --port 8787 --persist-to local/.wrangler-state
