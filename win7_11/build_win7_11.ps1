<#
.SYNOPSIS
    Crummium 98 (Windows 7 SP1 - Windows 11) Visual Studio Community PowerShell Build Script
    License: GNU GPL v3.0 (GPL-3.0-or-later)
    Copyright (C) 2026 Andrew D. Harris <andrew2325@gmail.com> with the help of Gemini!

.DESCRIPTION
    Automatically locates Visual Studio Community (C++ x64 toolset via vswhere.exe),
    loads vcvars64.bat, downloads Microsoft.Web.WebView2 SDK if missing, and compiles:
      1. crummium98.res & crummium98.exe (Win32 + WebView2 + WinINet CrummySearch)
      2. crummium98_setup.res & Crummium98Setup.exe (Standalone Pure Win32 Installer)
#>

[CmdletBinding()]
param(
    [switch]$NoPause
)

$ErrorActionPreference = "Stop"
$script:WorkDir = $PSScriptRoot
if (-not (Test-Path -LiteralPath (Join-Path $script:WorkDir "crummium98_win7_11.cpp"))) {
    $subDir = Join-Path $script:WorkDir "win7_11"
    if (Test-Path -LiteralPath (Join-Path $subDir "crummium98_win7_11.cpp")) {
        $script:WorkDir = $subDir
    }
}
Set-Location -LiteralPath $script:WorkDir

Write-Host "=================================================================" -ForegroundColor Cyan
Write-Host "  Crummium 98: Visual Studio Community Build (Win7 SP1 - Win11)  " -ForegroundColor Cyan
Write-Host "=================================================================" -ForegroundColor Cyan
Write-Host ""

function Import-VsCommunityEnvironment {
    $hasCl = $null -ne (Get-Command cl.exe -ErrorAction SilentlyContinue)
    $hasRc = $null -ne (Get-Command rc.exe -ErrorAction SilentlyContinue)
    if ($hasCl -and $hasRc) {
        Write-Host "[VS] Using active Visual Studio C++ environment." -ForegroundColor Green
        return
    }

    $vsInstallPath = $null
    $vswhere = Join-Path ${env:ProgramFiles(x86)} "Microsoft Visual Studio\Installer\vswhere.exe"
    if (Test-Path -LiteralPath $vswhere) {
        $vsInstallPath = & $vswhere -latest -products * `
            -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 `
            -property installationPath 2>$null | Select-Object -First 1
    }

    if (-not $vsInstallPath) {
        $candidates = @(
            "$env:ProgramFiles\Microsoft Visual Studio\2022\Community",
            "$env:ProgramFiles\Microsoft Visual Studio\2022\Professional",
            "$env:ProgramFiles\Microsoft Visual Studio\2022\Enterprise",
            "$env:ProgramFiles\Microsoft Visual Studio\2022\BuildTools",
            "$env:ProgramFiles\Microsoft Visual Studio\18\Community",
            "$env:ProgramFiles\Microsoft Visual Studio\18\BuildTools",
            "${env:ProgramFiles(x86)}\Microsoft Visual Studio\2022\BuildTools",
            "${env:ProgramFiles(x86)}\Microsoft Visual Studio\2019\Community",
            "${env:ProgramFiles(x86)}\Microsoft Visual Studio\2019\BuildTools"
        )
        foreach ($cand in $candidates) {
            if ($cand -and (Test-Path -LiteralPath (Join-Path $cand "VC\Auxiliary\Build\vcvars64.bat"))) {
                $vsInstallPath = $cand
                break
            }
        }
    }

    if (-not $vsInstallPath) {
        throw "Visual Studio Community (with 'Desktop development with C++' workload) was not found. Install Visual Studio Community and re-run build_win7_11.bat."
    }

    $vcvars = Join-Path $vsInstallPath "VC\Auxiliary\Build\vcvars64.bat"
    if (-not (Test-Path -LiteralPath $vcvars)) {
        throw "Found Visual Studio at '$vsInstallPath', but vcvars64.bat is missing. Install the C++ x64 build tools in Visual Studio Installer."
    }

    Write-Host "[VS] Loading Visual Studio x64 environment from: $vsInstallPath" -ForegroundColor Yellow
    $tmpCmd = Join-Path ([System.IO.Path]::GetTempPath()) ("ch98_vcvars_" + [Guid]::NewGuid().ToString("N") + ".cmd")
    try {
        $cmdLines = @(
            "@echo off",
            "call `"$vcvars`" >nul 2>&1",
            "if errorlevel 1 exit /b %errorlevel%",
            "set"
        )
        [System.IO.File]::WriteAllText($tmpCmd, ($cmdLines -join "`r`n") + "`r`n", [System.Text.Encoding]::ASCII)
        $envLines = & cmd.exe /d /c $tmpCmd
        if ($LASTEXITCODE -ne 0) {
            throw "Failed to initialize Visual Studio environment from $vcvars (exit code $LASTEXITCODE)."
        }
    } finally {
        Remove-Item -LiteralPath $tmpCmd -Force -ErrorAction SilentlyContinue
    }
    foreach ($line in $envLines) {
        $eq = $line.IndexOf('=')
        if ($eq -gt 0) {
            $name = $line.Substring(0, $eq)
            $val  = $line.Substring($eq + 1)
            [System.Environment]::SetEnvironmentVariable($name, $val, "Process")
        }
    }
}

function Resolve-WebView2Sdk {
    $localSdk  = Join-Path $script:WorkDir "webview2"
    $parentSdk = Join-Path (Split-Path -Parent $script:WorkDir) "webview2"

    if (Test-Path -LiteralPath (Join-Path $localSdk "build\native\include\WebView2.h")) {
        return $localSdk
    }
    if (Test-Path -LiteralPath (Join-Path $parentSdk "build\native\include\WebView2.h")) {
        return $parentSdk
    }

    Write-Host "[SDK] Microsoft.Web.WebView2 SDK not found locally. Downloading from NuGet..." -ForegroundColor Yellow
    try {
        [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
    } catch { }

    $tmpZip = Join-Path $script:WorkDir "webview2_nuget.zip"
    if (Test-Path -LiteralPath $tmpZip) { Remove-Item -LiteralPath $tmpZip -Force }

    $nupkgUrl = "https://www.nuget.org/api/v2/package/Microsoft.Web.WebView2"
    Invoke-WebRequest -Uri $nupkgUrl -OutFile $tmpZip -UseBasicParsing

    if (-not (Test-Path -LiteralPath $localSdk)) {
        New-Item -ItemType Directory -Path $localSdk | Out-Null
    }
    Expand-Archive -LiteralPath $tmpZip -DestinationPath $localSdk -Force
    Remove-Item -LiteralPath $tmpZip -Force -ErrorAction SilentlyContinue

    if (-not (Test-Path -LiteralPath (Join-Path $localSdk "build\native\include\WebView2.h"))) {
        throw "Downloaded WebView2 package did not contain build\native\include\WebView2.h. Download Microsoft.Web.WebView2 manually into .\webview2\."
    }
    Write-Host "[SDK] Extracted Microsoft.Web.WebView2 SDK to $localSdk" -ForegroundColor Green
    return $localSdk
}

try {
    if (-not (Test-Path -LiteralPath (Join-Path $script:WorkDir "crummium98_win7_11.cpp"))) {
        throw "Source file crummium98_win7_11.cpp was not found in '$script:WorkDir'. Extract Crummium98-VSCommunity-PS1-BAT-Build.zip and run build_win7_11.bat (or build_win7_11.ps1) inside the extracted folder."
    }
    Import-VsCommunityEnvironment
    $wv2Root = Resolve-WebView2Sdk
    $wv2Inc  = Join-Path $wv2Root "build\native\include"
    $wv2Lib  = Join-Path $wv2Root "build\native\x64\WebView2LoaderStatic.lib"

    Write-Host "Using WebView2 SDK from: $wv2Root" -ForegroundColor Gray
    Write-Host ""

    Write-Host "[1/4] Compiling browser icon & graphic resources (crummium98.rc)..." -ForegroundColor Cyan
    & rc.exe /nologo /fo crummium98.res crummium98.rc
    if ($LASTEXITCODE -ne 0) {
        throw "Resource compilation failed for crummium98.rc."
    }

    Write-Host "[2/4] Compiling crummium98.exe (SUBSYSTEM:WINDOWS,6.01 + CrummySearch WinINet)..." -ForegroundColor Cyan
    & cl.exe /nologo /std:c++17 /O1 /Os /GL /MT /EHsc /DUNICODE /D_UNICODE /D_CRT_SECURE_NO_WARNINGS `
        /I "$wv2Inc" `
        crummium98_win7_11.cpp crummium98.res `
        /link /LTCG /OPT:REF /OPT:ICF /SUBSYSTEM:WINDOWS,6.01 `
        "$wv2Lib" user32.lib gdi32.lib comctl32.lib ole32.lib oleaut32.lib shell32.lib shlwapi.lib version.lib uuid.lib psapi.lib advapi32.lib wininet.lib `
        /OUT:crummium98.exe
    if ($LASTEXITCODE -ne 0) {
        throw "Compilation failed for crummium98.exe."
    }

    Write-Host "[3/4] Embedding payload into crummium98_setup.res..." -ForegroundColor Cyan
    & rc.exe /nologo /fo crummium98_setup.res crummium98_setup.rc
    if ($LASTEXITCODE -ne 0) {
        throw "Resource compilation failed for crummium98_setup.rc."
    }

    Write-Host "[4/4] Compiling standalone Win32 installer Crummium98Setup.exe..." -ForegroundColor Cyan
    & cl.exe /nologo /std:c++17 /O1 /Os /GL /MT /EHsc /DUNICODE /D_UNICODE /D_CRT_SECURE_NO_WARNINGS `
        crummium98_setup.cpp crummium98_setup.res `
        /link /LTCG /OPT:REF /OPT:ICF /SUBSYSTEM:WINDOWS,6.01 `
        user32.lib gdi32.lib comctl32.lib ole32.lib shell32.lib uuid.lib psapi.lib advapi32.lib `
        /OUT:Crummium98Setup.exe
    if ($LASTEXITCODE -ne 0) {
        throw "Compilation failed for Crummium98Setup.exe."
    }

    Write-Host ""
    Write-Host "Build succeeded!" -ForegroundColor Green
    Write-Host "  - Portable Browser:     $(Join-Path $script:WorkDir 'crummium98.exe')" -ForegroundColor White
    Write-Host "  - Standalone Installer: $(Join-Path $script:WorkDir 'Crummium98Setup.exe')" -ForegroundColor White
    exit 0
}
catch {
    Write-Host ""
    Write-Host "ERROR: $($_.Exception.Message)" -ForegroundColor Red
    if (-not $NoPause) {
        Write-Host ""
        Read-Host "Press Enter to exit"
    }
    exit 1
}
