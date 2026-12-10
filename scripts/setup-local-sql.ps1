$ErrorActionPreference='Stop'
$root=Split-Path $PSScriptRoot -Parent
Set-Location $root
if((docker ps -a --format '{{.Names}}') -contains 'cargoflow-sql') {
    docker start cargoflow-sql
    Write-Output 'Existing SQL Server container started. Existing credentials and database are preserved.'
    exit $LASTEXITCODE
}
if(Test-Path '.tools/local-env.ps1'){throw 'Local environment exists without the expected container. Inspect it before creating another database.'}
New-Item -ItemType Directory -Path .tools -Force | Out-Null
$password='Cf!'+[guid]::NewGuid().ToString('N')
$env:MSSQL_SA_PASSWORD=$password
$connection='Server=127.0.0.1,14339;Database=CargoFlow;User Id=sa;Password='+$password+';Encrypt=true;TrustServerCertificate=true'
@("`$env:ConnectionStrings__CargoFlow='$connection'", "`$env:CARGOFLOW_TEST_SQL='$connection'", "`$env:Demo__Enabled='true'", "`$env:Seed__Enabled='true'", "`$env:ASPNETCORE_ENVIRONMENT='Development'", "`$env:ASPNETCORE_URLS='http://127.0.0.1:5080'") | Set-Content .tools/local-env.ps1
docker run --name cargoflow-sql -e ACCEPT_EULA=Y -e MSSQL_PID=Developer -e MSSQL_SA_PASSWORD -p 127.0.0.1:14339:1433 -v cargoflow-sql-data:/var/opt/mssql -d mcr.microsoft.com/mssql/server:2022-latest
if($LASTEXITCODE -ne 0){throw 'SQL container creation failed; credentials were preserved in .tools/local-env.ps1 for recovery.'}
Write-Output 'SQL Server created for local development only. Wait for readiness before starting the API.'
