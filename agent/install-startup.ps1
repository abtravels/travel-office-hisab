# Creates a per-user Scheduled Task that starts AB Agent at Windows logon.
# Run from the repo folder: powershell -ExecutionPolicy Bypass -File agent/install-startup.ps1
$ErrorActionPreference = "Stop"
$repo = Split-Path -Parent $PSScriptRoot
$node = (Get-Command node -ErrorAction SilentlyContinue).Source
if (-not $node) { throw "Node.js not found on PATH. Install Node 18+ first." }
$script = Join-Path $PSScriptRoot "agent.mjs"
if (-not (Test-Path $script)) { throw "agent.mjs not found at $script" }
$taskName = "AB Travel PC Agent"
$action = New-ScheduledTaskAction -Execute $node -Argument "`"$script`" daemon" -WorkingDirectory $repo
$trigger = New-ScheduledTaskTrigger -AtLogOn -User $env:USERNAME
$settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable -RestartCount 3 -RestartInterval (New-TimeSpan -Minutes 1)
Register-ScheduledTask -TaskName $taskName -Action $action -Trigger $trigger -Settings $settings -Description "AB Travels PC browser agent (daemon)" -Force | Out-Null
Write-Host "Scheduled task '$taskName' created. Start it now: Start-ScheduledTask -TaskName '$taskName'"
Write-Host "Config: make sure agent/config.json has your AGENT_KEY (never commit it)."
