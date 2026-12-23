$ErrorActionPreference = "Stop"

$Root = Split-Path -Parent $PSScriptRoot
$DistDir = Join-Path $Root "dist"
$StagingDir = Join-Path $DistDir "staging"
$ZipPath = Join-Path $DistDir "sellermargin-chrome-v1.0.0.zip"

if (Test-Path $StagingDir) {
  Remove-Item -Recurse -Force $StagingDir
}
if (Test-Path $ZipPath) {
  Remove-Item -Force $ZipPath
}

New-Item -ItemType Directory -Force -Path $DistDir | Out-Null
New-Item -ItemType Directory -Force -Path $StagingDir | Out-Null

# Copy extension runtime files only
Copy-Item (Join-Path $Root "manifest.json") $StagingDir
Copy-Item (Join-Path $Root "service-worker.js") $StagingDir
Copy-Item (Join-Path $Root "sidepanel.html") $StagingDir
Copy-Item (Join-Path $Root "sidepanel.css") $StagingDir
Copy-Item (Join-Path $Root "sidepanel.js") $StagingDir
Copy-Item -Recurse (Join-Path $Root "lib") (Join-Path $StagingDir "lib")
Copy-Item -Recurse (Join-Path $Root "icons") (Join-Path $StagingDir "icons")

Compress-Archive -Path (Join-Path $StagingDir "*") -DestinationPath $ZipPath -CompressionLevel Optimal
Remove-Item -Recurse -Force $StagingDir

$ZipInfo = Get-Item $ZipPath
Write-Host "Packaged: $($ZipInfo.FullName) ($($ZipInfo.Length) bytes)"
