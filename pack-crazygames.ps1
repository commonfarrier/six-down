# Builds dist\six-down-crazygames.zip, the file to upload in the CrazyGames Developer Portal.
# The upload is the same game with the CrazyGames SDK switched on: ads at breaks, gameplay events,
# progress saved to CrazyGames, and invite links instead of the GitHub Pages address.
# Run from the six-down folder:  powershell -ExecutionPolicy Bypass -File .\pack-crazygames.ps1

$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$out = Join-Path $root 'dist'
$stage = Join-Path $out 'crazygames'
$zip = Join-Path $out 'six-down-crazygames.zip'

if (Test-Path $stage) { Remove-Item -Recurse -Force $stage }
New-Item -ItemType Directory -Force $stage | Out-Null

$html = [IO.File]::ReadAllText((Join-Path $root 'index.html'))
$marker = '<meta name="sd-platform" content="web">'
if (-not $html.Contains($marker)) { throw "index.html has no sd-platform tag; cannot switch the SDK on." }
$html = $html.Replace($marker, '<meta name="sd-platform" content="crazygames">')
# CrazyGames serves the game in its own page, so the app manifest and install prompt are left out
$html = $html.Replace('<link rel="manifest" href="manifest.webmanifest">', '')
$html = $html.Replace('<title>Six Down dominoes</title>', '<title>Six Down</title>')
[IO.File]::WriteAllText((Join-Path $stage 'index.html'), $html, (New-Object Text.UTF8Encoding $false))

Copy-Item -Recurse (Join-Path $root 'icons') (Join-Path $stage 'icons')

if (Test-Path $zip) { Remove-Item -Force $zip }
# written entry by entry so paths use forward slashes (Compress-Archive on Windows PowerShell writes backslashes)
Add-Type -AssemblyName System.IO.Compression, System.IO.Compression.FileSystem
$fs = [IO.File]::Open($zip, 'CreateNew')
$archive = New-Object IO.Compression.ZipArchive($fs, [IO.Compression.ZipArchiveMode]::Create)
try {
  Get-ChildItem -Recurse -File $stage | ForEach-Object {
    $name = $_.FullName.Substring($stage.Length + 1).Replace('\', '/')
    [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive, $_.FullName, $name, 'Optimal') | Out-Null
  }
} finally { $archive.Dispose(); $fs.Dispose() }
$kb = [math]::Round((Get-Item $zip).Length / 1KB)
Write-Host "Built $zip ($kb KB). Upload it in the CrazyGames Developer Portal."
