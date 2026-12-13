param([string]$BlenderPath = "$env:LOCALAPPDATA\ssi-studio\blender-4.5.10-windows-x64\blender.exe")
$ErrorActionPreference = "Stop"
if (-not (Test-Path -LiteralPath $BlenderPath)) { $BlenderPath = (Get-Command blender.exe).Source }
foreach ($script in "crew.py","machines.py") {
  & $BlenderPath --factory-startup --background --disable-autoexec --python-exit-code 1 -P (Join-Path $PSScriptRoot $script)
  if ($LASTEXITCODE -ne 0) { throw "Blender konnte $script nicht exportieren" }
}
Push-Location (Split-Path -Parent $PSScriptRoot)
try {
  node studio/pack.cjs
  if ($LASTEXITCODE -ne 0) { throw "Texturen konnten nicht eingebunden werden" }
  node build.cjs
  if ($LASTEXITCODE -ne 0) { throw "HTML-Export fehlgeschlagen" }
} finally { Pop-Location }
