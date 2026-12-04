<#
.SYNOPSIS
    Crummium 98 Root PowerShell Build Launcher
    Forwards directly to win7_11\build_win7_11.ps1 to compile with Visual Studio Community.
#>
[CmdletBinding()]
param(
    [switch]$NoPause
)

$target = Join-Path $PSScriptRoot "win7_11\build_win7_11.ps1"
if (-not (Test-Path -LiteralPath $target)) {
    Write-Error "Could not find $target. Keep build_win7_11.ps1 in the extracted Crummium98 folder."
    exit 1
}

if ($NoPause) {
    & $target -NoPause
} else {
    & $target
}
exit $LASTEXITCODE
