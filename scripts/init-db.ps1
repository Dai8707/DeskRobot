# 用法: .\scripts\init-db.ps1 -PostgresPassword "你的postgres密码"
param(
    [Parameter(Mandatory = $true)]
    [string]$PostgresPassword
)

$pg = "C:\Program Files\PostgreSQL\17\bin\psql.exe"
if (-not (Test-Path $pg)) {
    $pg = Get-ChildItem "C:\Program Files\PostgreSQL\*\bin\psql.exe" -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty FullName
}
if (-not $pg) {
    throw "未找到 psql.exe，请先安装 PostgreSQL"
}

$env:PGPASSWORD = $PostgresPassword
$sql = @"
DO `$`$ BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'deskrobot') THEN
    CREATE USER deskrobot WITH PASSWORD 'deskrobot';
  ELSE
    ALTER USER deskrobot WITH PASSWORD 'deskrobot';
  END IF;
END `$`$;
SELECT 'CREATE DATABASE deskrobot OWNER deskrobot'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'deskrobot')\gexec
"@

& $pg -U postgres -h localhost -d postgres -v ON_ERROR_STOP=1 -c $sql
if ($LASTEXITCODE -ne 0) { throw "初始化 deskrobot 数据库失败" }
Write-Host "deskrobot 用户和数据库已就绪"
