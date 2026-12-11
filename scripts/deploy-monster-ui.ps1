param([switch]$Apply)
$ErrorActionPreference='Stop'
$PSNativeCommandArgumentPassing='Legacy'
$root=Split-Path $PSScriptRoot -Parent
Set-Location $root
$profile=([xml](Get-Content -LiteralPath '.tools/cargoesandgoods.runasp.net-WebDeploy.publishSettings' -Raw)).publishData.publishProfile
if($profile.publishMethod -ne 'MSDeploy' -or $profile.msdeploySite -ne 'site116519'){throw 'Unexpected deployment target'}
$source=Join-Path $root 'src/cargoflow-web/dist/cargoflow-web/browser'
if(!(Test-Path (Join-Path $source 'index.html'))){throw 'Run the Angular production build first'}
if((Get-Content (Join-Path $source 'config.json') -Raw | ConvertFrom-Json).apiUrl -ne '/api'){throw 'Expected same-origin API configuration'}
if(Get-ChildItem -LiteralPath $source -Recurse -File | Where-Object { $_.Name -eq 'web.config' -or $_.Extension -in @('.dll','.pdb','.ps1','.publishSettings') }){throw 'Unexpected server file in frontend output'}
$client=Join-Path $root '.tools/webdeploy-client/x64/IIS/Microsoft Web Deploy V3/msdeploy.exe'
$endpoint='https://'+$profile.publishUrl+':8172/msdeploy.axd?site='+$profile.msdeploySite
# Limit this deployment to static web assets. Preserve server files and old hashed assets.
$arguments=@('-verb:sync',('-source:contentPath="'+$source+'"'),('-dest:contentPath="'+$profile.msdeploySite+'/wwwroot",computerName="'+$endpoint+'",userName="'+$profile.userName+'",password="'+$profile.userPWD+'",authType="Basic",includeAcls="False"'),'-enableRule:DoNotDeleteRule','-disableLink:AppPoolExtension','-disableLink:ContentExtension','-disableLink:CertificateExtension')
if(!$Apply){$arguments+='-whatif'}
$output=& $client @arguments 2>&1
$code=$LASTEXITCODE
$safe=($output | Out-String).Replace([string]$profile.userPWD,'[REDACTED]')
$safe | Set-Content -LiteralPath '.tools/monster-ui-deploy.log'
Write-Output (($safe -split "`r?`n" | Select-Object -Last 12) -join "`n")
if($code -ne 0){throw "Web Deploy exited with code $code; see redacted .tools/monster-ui-deploy.log"}
