$ErrorActionPreference='Stop'
$root=Split-Path $PSScriptRoot -Parent
Set-Location $root
if(Test-Path '.tools/local-env.ps1'){. ./.tools/local-env.ps1}
$dotnet=if(Test-Path '.tools/dotnet/dotnet.exe'){Join-Path $root '.tools/dotnet/dotnet.exe'}else{'dotnet'}
& $dotnet test --nologo -v minimal
if($LASTEXITCODE -ne 0){exit $LASTEXITCODE}
Push-Location src/cargoflow-web
try{npm.cmd run build;exit $LASTEXITCODE}finally{Pop-Location}
