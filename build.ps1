$ErrorActionPreference='Stop'
$outputDir=Join-Path $PSScriptRoot 'build'
$tempDir=Join-Path ([IO.Path]::GetTempPath()) ('ZoodAI-build-'+[guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $tempDir | Out-Null
Push-Location $tempDir
try {
 Copy-Item -Path "$PSScriptRoot/src/*" -Destination $tempDir -Recurse
$version=Get-Content -Raw app/version.json | ConvertFrom-Json
if ($version -notmatch '^\d+\.\d+\.\d+$') {throw 'Expected major.minor.patch'}
@"
using System.Reflection;
[assembly: AssemblyVersion("$version.0")]
[assembly: AssemblyFileVersion("$version.0")]
[assembly: AssemblyInformationalVersion("$version")]
[assembly: AssemblyProduct("ZoodAI")]
"@ | Set-Content -Encoding utf8 Version.cs
node icon.cjs
if ($LASTEXITCODE) {throw 'Icon build failed'}
Add-Type -AssemblyName System.IO.Compression.FileSystem
$compiler=Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
$stage="stage-$([guid]::NewGuid().ToString('N'))"
New-Item -ItemType Directory -Path $stage | Out-Null
Copy-Item app/* -Destination $stage -Recurse
Copy-Item vendor/* -Destination $stage
& $compiler /nologo /target:winexe /platform:x64 /win32icon:zoodai.ico "/out:$stage/ZoodAI.Desktop.exe" /r:System.Windows.Forms.dll /r:System.Drawing.dll /r:vendor/Microsoft.Web.WebView2.Core.dll /r:vendor/Microsoft.Web.WebView2.WinForms.dll Host.cs Version.cs
if ($LASTEXITCODE) {throw 'Desktop host build failed'}
$bundle="bundle-$([guid]::NewGuid().ToString('N')).zip"
[IO.Compression.ZipFile]::CreateFromDirectory((Resolve-Path $stage).Path,(Join-Path $tempDir $bundle))
$tag=(Get-FileHash $bundle).Hash.Substring(0,12)
(Get-Content -Encoding UTF8 -Raw Launcher.cs).Replace('BUILDID',$tag) | Set-Content -Encoding utf8 LauncherBuild.cs

& $compiler /nologo /target:winexe /platform:x64 /win32icon:zoodai.ico /out:ZoodAI.exe "/resource:$bundle,bundle" /r:System.Windows.Forms.dll /r:System.IO.Compression.dll /r:System.IO.Compression.FileSystem.dll LauncherBuild.cs Version.cs
if ($LASTEXITCODE) {throw 'Compile failed'}
& $compiler /nologo /target:exe /define:TERMINAL /platform:x64 /win32icon:zoodai.ico /out:ZoodAI-CLI.exe "/resource:$bundle,bundle" /r:System.Web.Extensions.dll /r:System.Windows.Forms.dll /r:System.IO.Compression.dll /r:System.IO.Compression.FileSystem.dll LauncherBuild.cs Version.cs
if ($LASTEXITCODE) {throw 'CLI compile failed'}
Get-Item ZoodAI-CLI.exe | Select-Object Name,Length
Get-Item ZoodAI.exe | Select-Object Name,Length
Write-Output $tag

 New-Item -ItemType Directory -Path $outputDir -Force | Out-Null
 Copy-Item ZoodAI.exe,ZoodAI-CLI.exe -Destination $outputDir -Force
 Get-FileHash "$outputDir/ZoodAI.exe","$outputDir/ZoodAI-CLI.exe" | ForEach-Object {
  $_.Hash.ToLowerInvariant()+'  '+[IO.Path]::GetFileName($_.Path)
 } | Set-Content -Encoding ascii "$outputDir/SHA256SUMS.txt"
} finally {
 Pop-Location
 $resolved=(Resolve-Path -LiteralPath $tempDir).Path
 if ((Split-Path $resolved -Parent) -eq [IO.Path]::GetTempPath().TrimEnd('\') -and (Split-Path $resolved -Leaf) -match '^ZoodAI-build-[a-f0-9]{32}$') {
  Remove-Item -LiteralPath $resolved -Recurse -Force
 }
}
