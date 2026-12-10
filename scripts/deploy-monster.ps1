param([switch]$Apply, [switch]$InitializeDatabase)
$ErrorActionPreference='Stop'
$PSNativeCommandArgumentPassing='Legacy'
$root=Split-Path $PSScriptRoot -Parent
Set-Location $root
$profilePath=Join-Path $root '.tools/cargoesandgoods.runasp.net-WebDeploy.publishSettings'
$profile=([xml](Get-Content -LiteralPath $profilePath -Raw)).publishData.publishProfile
if($profile.publishMethod -ne 'MSDeploy' -or $profile.msdeploySite -ne 'site116519'){throw 'Unexpected deployment target'}
$client=Join-Path $root '.tools/webdeploy-client/x64/IIS/Microsoft Web Deploy V3/msdeploy.exe'
$stage=Join-Path $root 'artifacts/monster-release'
if(!(Test-Path $stage)){Copy-Item -LiteralPath (Join-Path $root 'artifacts/release') -Destination $stage -Recurse}
$connection=(Get-Content -LiteralPath '.tools/monster-sql-connection.txt' -Raw).Trim()
$config=[xml](Get-Content -LiteralPath (Join-Path $stage 'web.config') -Raw)
$asp=$config.configuration.location.'system.webServer'.aspNetCore
$existing=$asp.SelectSingleNode('environmentVariables')
if($existing){[void]$asp.RemoveChild($existing)}
$environment=$config.CreateElement('environmentVariables')
([ordered]@{ASPNETCORE_ENVIRONMENT='Production';ConnectionStrings__CargoFlow=$connection;Demo__Enabled='true';Seed__Enabled=$InitializeDatabase.ToString().ToLowerInvariant()}).GetEnumerator() | ForEach-Object {
    $entry=$config.CreateElement('environmentVariable')
    $entry.SetAttribute('name',$_.Key)
    $entry.SetAttribute('value',$_.Value)
    [void]$environment.AppendChild($entry)
}
[void]$asp.AppendChild($environment)
# The site's certificate is active. Enforce HTTPS at IIS while preserving ACME renewal requests.
$server=$config.configuration.location.'system.webServer'
$rewrite=$server.SelectSingleNode('rewrite')
if(!$rewrite){$rewrite=$config.CreateElement('rewrite');[void]$server.AppendChild($rewrite)}
$rules=$rewrite.SelectSingleNode('rules')
if(!$rules){$rules=$config.CreateElement('rules');[void]$rewrite.AppendChild($rules)}
$oldRule=$rules.SelectSingleNode("rule[@name='CargoFlow HTTPS']")
if($oldRule){[void]$rules.RemoveChild($oldRule)}
$rule=$config.CreateElement('rule')
$rule.SetAttribute('name','CargoFlow HTTPS')
$rule.SetAttribute('stopProcessing','true')
$rule.InnerXml='<match url="(.*)" /><conditions logicalGrouping="MatchAll"><add input="{HTTPS}" pattern="^OFF$" /><add input="{REQUEST_URI}" pattern="^/\.well-known/acme-challenge/" negate="true" /></conditions><action type="Redirect" url="https://cargoesandgoods.runasp.net/{R:1}" appendQueryString="true" redirectType="Temporary" />'
[void]$rules.PrependChild($rule)
$config.Save((Join-Path $stage 'web.config'))
$endpoint='https://'+$profile.publishUrl+':8172/msdeploy.axd?site='+$profile.msdeploySite
$arguments=@('-verb:sync',('-source:contentPath="'+$stage+'"'),('-dest:contentPath="'+$profile.msdeploySite+'",computerName="'+$endpoint+'",userName="'+$profile.userName+'",password="'+$profile.userPWD+'",authType="Basic",includeAcls="False"'),'-enableRule:DoNotDeleteRule','-enableRule:AppOffline','-disableLink:AppPoolExtension','-disableLink:ContentExtension','-disableLink:CertificateExtension')
if(!$Apply){$arguments+='-whatif'}
$output=& $client @arguments 2>&1
$code=$LASTEXITCODE
# Never print raw client output: redact credentials before displaying diagnostics.
$safe=($output | Out-String).Replace([string]$profile.userPWD,'[REDACTED]').Replace($connection,'[REDACTED CONNECTION]')
$safe | Set-Content -LiteralPath '.tools/monster-deploy.log'
Write-Output (($safe -split "`r?`n" | Select-Object -Last 8) -join "`n")
if($code -ne 0){throw "Web Deploy exited with code $code; see redacted .tools/monster-deploy.log"}
