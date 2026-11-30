$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$version = (Get-Content -Raw -LiteralPath (Join-Path $root 'package.json') | ConvertFrom-Json).version
if ($version -notmatch '^\d+\.\d+\.\d+$') { throw 'Use a numeric major.minor.patch version.' }
$nsis = @(
    (Get-Command makensis.exe -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source)
    (Join-Path ${env:ProgramFiles(x86)} 'NSIS\makensis.exe')
    (Join-Path $env:ProgramFiles 'NSIS\makensis.exe')
) | Where-Object { $_ -and (Test-Path -LiteralPath $_) } | Select-Object -First 1
if (-not $nsis) { throw 'Install the NSIS compiler on the build computer.' }
$framework = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319'
$compiler = Join-Path $framework 'csc.exe'
$dist = Join-Path $PSScriptRoot 'dist'
New-Item -ItemType Directory -Path $dist -Force | Out-Null
$assembly = Join-Path $dist 'Version.cs'
[IO.File]::WriteAllText($assembly, "[assembly: System.Reflection.AssemblyVersion(`"$version.0`")]")
$launcher = Join-Path $dist 'Launcher.exe'
$icon = Join-Path $root 'public\snapp-pay.ico'
& $compiler /nologo /target:winexe /codepage:65001 "/out:$launcher" "/win32icon:$icon" /reference:System.Web.Extensions.dll /reference:System.Windows.Forms.dll /reference:Microsoft.VisualBasic.dll (Join-Path $PSScriptRoot 'Launcher.cs') $assembly
if ($LASTEXITCODE -ne 0) { throw 'Launcher compilation failed.' }
$installer = Join-Path $dist "LongtailWorkspace-Setup-$version.exe"
& $nsis "/DOUT=$installer" "/DLAUNCHER=$launcher" "/DVERSION=$version" (Join-Path $PSScriptRoot 'setup.nsi')
if ($LASTEXITCODE -ne 0) { throw 'Installer compilation failed.' }
Get-FileHash -Algorithm SHA256 -LiteralPath $installer
