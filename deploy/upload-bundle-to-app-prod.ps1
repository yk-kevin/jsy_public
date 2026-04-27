param(
    [Parameter(Mandatory = $true)]
    [string]$BundlePath,

    [string]$RemotePath = "/home/deploy/tcp-erp-upload.tar.gz"
)

$ErrorActionPreference = 'Stop'

$resolvedBundle = Resolve-Path -LiteralPath $BundlePath
$skillRoot = "C:\Users\wult\.codex\skills\deploy-server-runbook"
$inventoryPath = Join-Path $skillRoot "references\server-inventory.json"

if (-not (Test-Path -LiteralPath $inventoryPath)) {
    throw "Inventory not found: $inventoryPath"
}

$inventory = Get-Content -LiteralPath $inventoryPath -Raw | ConvertFrom-Json
$hostInfo = $inventory.hosts.'app-prod-01'

if ($null -eq $hostInfo) {
    throw "app-prod-01 not found in inventory"
}

if ($hostInfo.ssh.auth -ne 'private-key') {
    throw "app-prod-01 does not use private-key auth"
}

$tempKey = Join-Path $env:TEMP ("codex_saved_ssh_" + [guid]::NewGuid().ToString('N'))

try {
    [System.IO.File]::WriteAllText(
        $tempKey,
        [string]$hostInfo.ssh.private_key_pem,
        [System.Text.Encoding]::ASCII
    )

    icacls $tempKey /inheritance:r | Out-Null
    icacls $tempKey /grant:r "$($env:USERNAME):(R,W)" | Out-Null

    $target = "$($hostInfo.ssh.user)@$($hostInfo.address):$RemotePath"
    $scpArgs = @(
        '-i', $tempKey,
        '-P', [string]$hostInfo.ssh.port,
        '-o', 'BatchMode=yes',
        '-o', 'StrictHostKeyChecking=no',
        '-o', 'UserKnownHostsFile=/dev/null',
        '-o', 'ConnectTimeout=10',
        [string]$resolvedBundle,
        $target
    )

    Write-Host "Uploading $resolvedBundle to $target"
    & scp @scpArgs
    if ($LASTEXITCODE -ne 0) {
        exit $LASTEXITCODE
    }

    Write-Host "Uploaded to $RemotePath"
}
finally {
    if (Test-Path -LiteralPath $tempKey) {
        icacls $tempKey /grant:r "$($env:USERNAME):(F)" | Out-Null
        Remove-Item -LiteralPath $tempKey -Force -ErrorAction SilentlyContinue
    }
}
