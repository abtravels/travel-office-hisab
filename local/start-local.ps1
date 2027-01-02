# Runs AB Local App (port 8788) + AB Local Worker (port 8787) on this PC — no Cloudflare.
# Usage: powershell -ExecutionPolicy Bypass -File local/start-local.ps1
# Secrets are read from the repo-root .dev.vars (gitignored).
$ErrorActionPreference = "Continue"
$env:npm_config_update_notifier = "false"
$env:npm_config_fund = "false"
$env:npm_config_loglevel = "error"
$env:WRANGLER_SEND_METRICS = "false"
$env:WRANGLER_HIDE_BANNER = "true"
$repo = Split-Path -Parent $PSScriptRoot
Set-Location $repo
if (-not (Test-Path (Join-Path $repo ".dev.vars"))) { throw ".dev.vars not found in $repo" }
$appUp = $false; $workerUp = $false
try { $appUp = [bool](Get-NetTCPConnection -LocalPort 8788 -State Listen -ErrorAction SilentlyContinue) } catch { $appUp = $false }
try { $workerUp = [bool](Get-NetTCPConnection -LocalPort 8787 -State Listen -ErrorAction SilentlyContinue) } catch { $workerUp = $false }
# Local app static server (background, hidden)
if (-not $appUp) {
  $nodeExe = (Get-Command node -ErrorAction SilentlyContinue).Source
  if (-not $nodeExe) { $cand = Join-Path $env:LOCALAPPDATA "nodejs\node.exe"; if (Test-Path $cand) { $nodeExe = $cand } }
  if ($nodeExe) {
    $serveJs = Join-Path $PSScriptRoot "serve-local.mjs"
    Start-Process -FilePath $nodeExe -ArgumentList @("`"$serveJs`"") -WorkingDirectory $repo -WindowStyle Hidden
  }
}
Write-Host "AB Local App: http://127.0.0.1:8788/  ·  AB Local Worker: http://127.0.0.1:8787"
if ($workerUp) { Write-Host "Local Worker already running."; exit 0 }
npx --yes wrangler dev -c wrangler.pricebot.toml --local --ip 127.0.0.1 --port 8787 --persist-to local/.wrangler-state --show-interactive-dev-session=false *> (Join-Path $repo "local\local-worker.log")
