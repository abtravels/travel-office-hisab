# Runs AB Local App (port 8788) + AB Local Worker (port 8787) on this PC — no Cloudflare.
# Usage: powershell -ExecutionPolicy Bypass -File local/start-local.ps1
# Secrets are read from the repo-root .dev.vars (gitignored).
$ErrorActionPreference = "Stop"
$repo = Split-Path -Parent $PSScriptRoot
Set-Location $repo
if (-not (Test-Path (Join-Path $repo ".dev.vars"))) { throw ".dev.vars not found in $repo" }
$env:WRANGLER_SEND_METRICS = "false"
$env:WRANGLER_HIDE_BANNER = "true"
# Static app server (background, hidden) if not already listening on 8788
$appUp = $false
try { $appUp = [bool](Get-NetTCPConnection -LocalPort 8788 -State Listen -ErrorAction SilentlyContinue) } catch { $appUp = $false }
if (-not $appUp) { Start-Process -FilePath "node" -ArgumentList @((Join-Path $PSScriptRoot "serve-local.mjs")) -WorkingDirectory $repo -WindowStyle Hidden | Out-Null }
Write-Host "AB Local App: http://127.0.0.1:8788/  ·  AB Local Worker: http://127.0.0.1:8787 (Ctrl+C to stop worker)"
npx --yes wrangler dev -c wrangler.pricebot.toml --local --ip 127.0.0.1 --port 8787 --persist-to local/.wrangler-state --show-interactive-dev-session=false *> (Join-Path $repo "local\local-worker.log")
