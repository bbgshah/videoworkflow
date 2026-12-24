param([string]$Profile = "production", [switch]$Install)
$ErrorActionPreference = "Stop"
Set-Location (Join-Path $PSScriptRoot "..")
$a = @("scripts/setup.py", "--profile", $Profile)
if ($Install) { $a += "--install" }
python @a
exit $LASTEXITCODE
