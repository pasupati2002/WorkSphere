$ErrorActionPreference = "Stop"

$projectRoot = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$envFile = Join-Path $projectRoot "backend\.env"
$pgDump = "C:\Program Files\PostgreSQL\19\bin\pg_dump.exe"

if (!(Test-Path $envFile)) { throw "Backend .env file not found." }
if (!(Test-Path $pgDump)) { throw "pg_dump.exe not found." }

$settings = @{}
Get-Content $envFile | ForEach-Object {
    if ($_ -match '^\s*(DB_HOST|DB_PORT|DB_NAME|DB_USER|DB_PASSWORD)=(.*)$') {
        $value = $Matches[2].Trim()
        if ($value.Length -ge 2 -and (($value.StartsWith('"') -and $value.EndsWith('"')) -or ($value.StartsWith("'") -and $value.EndsWith("'")))) {
            $value = $value.Substring(1, $value.Length - 2)
        }
        $settings[$Matches[1]] = $value
    }
}

foreach ($key in @("DB_HOST", "DB_PORT", "DB_NAME", "DB_USER", "DB_PASSWORD")) {
    if (!$settings.ContainsKey($key) -or !$settings[$key]) {
        throw "Required database setting is missing: $key"
    }
}

$backupDir = Join-Path $projectRoot "backups"
New-Item -ItemType Directory -Force -Path $backupDir | Out-Null

$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$backupFile = Join-Path $backupDir "worksphere-$timestamp.dump"

$env:PGPASSWORD = $settings["DB_PASSWORD"]
try {
    & $pgDump --host $settings["DB_HOST"] --port $settings["DB_PORT"] --username $settings["DB_USER"] --format=custom --no-owner --no-acl --file $backupFile $settings["DB_NAME"]
    if ($LASTEXITCODE -ne 0) {
        throw "pg_dump failed with exit code $LASTEXITCODE."
    }
    Write-Output "Database backup created successfully."
    Write-Output "Backup file: $backupFile"
}
finally {
    Remove-Item Env:\PGPASSWORD -ErrorAction SilentlyContinue
}
