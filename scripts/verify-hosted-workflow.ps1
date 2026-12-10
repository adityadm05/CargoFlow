param([Parameter(Mandatory)][string]$BaseUrl)
$ErrorActionPreference='Stop'
$base=$BaseUrl.TrimEnd('/')
function Api([string]$path,[string]$method='GET',$body=$null) {
    $args=@{Uri="$base/api/$path";Method=$method;TimeoutSec=45}
    if($null -ne $body){$args.ContentType='application/json';$args.Body=($body | ConvertTo-Json -Compress)}
    Invoke-RestMethod @args
}
function Check([bool]$condition,[string]$message) {if(!$condition){throw $message};Write-Output "PASS: $message"}
$ports=Api 'ports'
$origin=$ports | Where-Object code -eq 'INBOM'
$destination=$ports | Where-Object code -eq 'NLRTM'
$customers=Api 'customers'
$customer=$customers | Where-Object company -eq 'Meridian Textiles' | Select-Object -First 1
$voyages=Api "voyages?origin=$($origin.id)&destination=$($destination.id)&available=true"
$voyage=$voyages | Select-Object -First 1
$container=(Api "containers?status=Available&port=$($origin.id)").items | Select-Object -First 1
Check ($null -ne $voyage -and $null -ne $container) 'Suitable voyage and available container exist'
$created=Api 'shipments' 'POST' @{cargo='Public deployment verification - cotton textiles';weightKg=12000;requiredContainers=1;customerId=$customer.id;originPortId=$origin.id;destinationPortId=$destination.id}
$id=$created.id
Check ($id -gt 0) 'Shipment creation'
$evidence=@{baseUrl=$base;shipmentId=$id;voyageId=$voyage.id;containerId=$container.id;testedAt=[DateTimeOffset]::UtcNow.ToString('o')}
$evidence | ConvertTo-Json | Set-Content (Join-Path $PSScriptRoot '../artifacts/hosted-verification.json')
$null=Api "shipments/$id/voyage" 'POST' @{voyageId=$voyage.id}
$null=Api "shipments/$id/containers" 'POST' @{containerId=$container.id}
$detail=Api "shipments/$id"
Check ($detail.shipment.status -eq 'ContainerAllocated' -and $detail.containers.Count -eq 1) 'Voyage assignment and container allocation'
$duplicateStatus=0
try {$null=Api "shipments/$id/containers" 'POST' @{containerId=$container.id}} catch {$duplicateStatus=[int]$_.Exception.Response.StatusCode}
Check ($duplicateStatus -eq 409) 'Duplicate allocation rejected with HTTP 409'
$null=Api "voyages/$($voyage.id)/delay" 'POST' @{hours=12;reason='Public deployment demo: simulated port congestion'}
$voyagesAfter=Api 'voyages'
$after=$voyagesAfter | Where-Object id -eq $voyage.id
Check (([DateTimeOffset]$after.eta-[DateTimeOffset]$voyage.eta).TotalHours -eq 12) 'Delay recalculates ETA by exactly 12 hours'
$alert=(Api 'alerts?state=open&pageSize=100').items | Where-Object voyageId -eq $voyage.id | Select-Object -First 1
Check ($null -ne $alert) 'Affected voyage generates operational alert'
$null=Api "alerts/$($alert.id)/acknowledge" 'POST' @{}
$null=Api "alerts/$($alert.id)/resolve" 'POST' @{}
$resolved=(Api 'alerts?state=resolved&pageSize=100').items | Where-Object id -eq $alert.id
Check ($null -ne $resolved.acknowledgedAt -and $null -ne $resolved.resolvedAt) 'Alert acknowledgement and resolution persist'
$detail=Api "shipments/$id"
Check ($detail.timeline.Count -ge 6) 'Shipment timeline records the workflow'
Check ($after.route.Count -gt 2 -and $after.position.Count -eq 2) 'Tracking API provides route and simulated position'
$evidence.reference=$detail.shipment.reference
$evidence.alertId=$alert.id
$evidence.timelineEvents=$detail.timeline.Count
$evidence | ConvertTo-Json | Set-Content (Join-Path $PSScriptRoot '../artifacts/hosted-verification.json')
Write-Output "Verified shipment: $($detail.shipment.reference)"
