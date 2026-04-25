param(
    [Parameter(Mandatory = $true)]
    [string]$Target,

    [Parameter(Mandatory = $true)]
    [string]$RemoteCommand
)

$skillRoot = Split-Path -Parent $PSScriptRoot
$inventoryPath = Join-Path $skillRoot 'references\server-inventory.json'

if (-not (Test-Path -LiteralPath $inventoryPath)) {
    throw "Inventory not found: $inventoryPath"
}

$inventory = Get-Content -LiteralPath $inventoryPath -Raw | ConvertFrom-Json
$hostInfo = $inventory.hosts.$Target

if ($null -eq $hostInfo) {
    throw "Unknown target: $Target"
}

if ($hostInfo.ssh.auth -ne 'private-key') {
    throw "Target '$Target' does not use private-key auth."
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

    $sshArgs = @(
        '-i', $tempKey,
        '-p', [string]$hostInfo.ssh.port,
        '-o', 'BatchMode=yes',
        '-o', 'StrictHostKeyChecking=no',
        '-o', 'UserKnownHostsFile=/dev/null',
        '-o', 'ConnectTimeout=10',
        "$($hostInfo.ssh.user)@$($hostInfo.address)",
        $RemoteCommand
    )

    & ssh @sshArgs
    exit $LASTEXITCODE
}
finally {
    if (Test-Path -LiteralPath $tempKey) {
        icacls $tempKey /grant:r "$($env:USERNAME):(F)" | Out-Null
        Remove-Item -LiteralPath $tempKey -Force -ErrorAction SilentlyContinue
    }
}
