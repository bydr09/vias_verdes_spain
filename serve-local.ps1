$ErrorActionPreference = "Stop"
$port = if ($env:PORT) { [int]$env:PORT } else { 4174 }
$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location -LiteralPath $projectRoot

if (Get-Command python -ErrorAction SilentlyContinue) {
  Write-Host "Observatorio disponible en http://127.0.0.1:$port"
  python -m http.server $port --bind 127.0.0.1
  exit $LASTEXITCODE
}

if (Get-Command py -ErrorAction SilentlyContinue) {
  Write-Host "Observatorio disponible en http://127.0.0.1:$port"
  py -m http.server $port --bind 127.0.0.1
  exit $LASTEXITCODE
}

throw "No se encontró Python. Instala Python o Node.js y ejecuta npm run dev."
