param([string]$OutputDirectory='artifacts/release')
$ErrorActionPreference='Stop'
$root=Split-Path $PSScriptRoot -Parent
Set-Location $root
$dotnet=if(Test-Path '.tools/dotnet/dotnet.exe'){Join-Path $root '.tools/dotnet/dotnet.exe'}else{'dotnet'}
Push-Location src/cargoflow-web
try {
    npm.cmd ci
    if($LASTEXITCODE -ne 0){throw 'npm ci failed'}
    npm.cmd run build
    if($LASTEXITCODE -ne 0){throw 'Angular production build failed'}
} finally {Pop-Location}
$output=[IO.Path]::GetFullPath((Join-Path $root $OutputDirectory))
if(!$output.StartsWith($root+[IO.Path]::DirectorySeparatorChar,[StringComparison]::OrdinalIgnoreCase)){throw 'Release output must stay inside the workspace'}
if(Test-Path $output){throw "Choose a new output directory; existing artifacts are preserved: $output"}
& $dotnet publish src/CargoFlow.Api -c Release --no-self-contained -o $output
if($LASTEXITCODE -ne 0){throw 'API publish failed'}
New-Item -ItemType Directory -Path (Join-Path $output 'wwwroot') -Force | Out-Null
Copy-Item -Path 'src/cargoflow-web/dist/cargoflow-web/browser/*' -Destination (Join-Path $output 'wwwroot') -Recurse
Compress-Archive -Path (Join-Path $output '*') -DestinationPath ($output+'.zip')
Write-Output "Release package: $output.zip"
Write-Output 'Supply ConnectionStrings__CargoFlow and other settings in the hosting environment. No credentials are packaged.'
