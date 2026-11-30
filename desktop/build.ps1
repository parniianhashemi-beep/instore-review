param([string]$OutputDirectory = (Join-Path $PSScriptRoot 'dist'))
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$version = (Get-Content -Raw -LiteralPath (Join-Path $root 'package.json') | ConvertFrom-Json).version
$nsis = @(
    (Get-Command makensis.exe -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source)
    (Join-Path ${env:ProgramFiles(x86)} 'NSIS\makensis.exe')
    (Join-Path $env:ProgramFiles 'NSIS\makensis.exe')
) | Where-Object { $_ -and (Test-Path -LiteralPath $_) } | Select-Object -First 1
if (-not $nsis) { throw 'Install the NSIS compiler on the build computer.' }
$compiler = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
$dist = [IO.Path]::GetFullPath($OutputDirectory)
New-Item -ItemType Directory -Path $dist -Force | Out-Null
$launcher = Join-Path $dist 'Longtail.exe'
& $compiler /nologo /target:winexe "/out:$launcher" /reference:System.Windows.Forms.dll (Join-Path $PSScriptRoot 'Launcher.cs')
if ($LASTEXITCODE -ne 0) { throw 'Launcher compilation failed.' }
$installer = Join-Path $dist "LongtailWorkspace-Setup-$version.exe"
& $nsis "/DOUT=$installer" "/DLAUNCHER=$launcher" "/DVERSION=$version" (Join-Path $PSScriptRoot 'setup.nsi')
if ($LASTEXITCODE -ne 0) { throw 'Installer compilation failed.' }
Get-FileHash -Algorithm SHA256 -LiteralPath $installer
