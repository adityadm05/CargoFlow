param([switch]$NoSeed)
$ErrorActionPreference='Stop'
$root=Split-Path $PSScriptRoot -Parent
Set-Location $root
if(Test-Path '.tools/local-env.ps1'){. ./.tools/local-env.ps1}
if($NoSeed){$env:Seed__Enabled='false'}
if(!$env:ConnectionStrings__CargoFlow){throw 'Set ConnectionStrings__CargoFlow before starting the API.'}
$dotnet=if(Test-Path '.tools/dotnet/dotnet.exe'){Join-Path $root '.tools/dotnet/dotnet.exe'}else{'dotnet'}
& $dotnet run --project src/CargoFlow.Api --no-launch-profile
