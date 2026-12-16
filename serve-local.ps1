$ErrorActionPreference = "Stop"
$port = if ($env:PORT) { [int]$env:PORT } else { 4174 }
$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$webRoot = Join-Path $projectRoot "web"

if (Get-Command node -ErrorAction SilentlyContinue) {
  $env:PORT = $port
  node (Join-Path $projectRoot "scripts\dev-server.mjs")
  exit $LASTEXITCODE
}

foreach ($python in @("python", "py")) {
  if (Get-Command $python -ErrorAction SilentlyContinue) {
    Write-Host "Mapa de Vías Verdes disponible en http://127.0.0.1:$port"
    & $python -m http.server $port --bind 127.0.0.1 --directory $webRoot
    exit $LASTEXITCODE
  }
}

throw "No se encontró Node.js ni Python. Instala uno de los dos para servir la web."
