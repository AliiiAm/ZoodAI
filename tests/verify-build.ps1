$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.IO.Compression,System.IO.Compression.FileSystem
$root=Split-Path $PSScriptRoot -Parent
$build=Join-Path $root 'build'
$version=Get-Content -Raw "$root/src/app/version.json" | ConvertFrom-Json
$expected=@{}
foreach($dir in 'app','vendor'){
 $base=(Resolve-Path "$root/src/$dir").Path
 foreach($file in Get-ChildItem -LiteralPath $base -File -Recurse){
  $expected[$file.FullName.Substring($base.Length+1).Replace('\','/')]= $file.FullName
 }
}
foreach($name in 'ZoodAI.exe','ZoodAI-CLI.exe'){
 $file=Join-Path $build $name
 $info=(Get-Item $file).VersionInfo
 if($info.ProductVersion -ne $version -or $info.FileVersion -ne "$version.0"){throw "Version mismatch for $name"}
 $hash=(Get-FileHash $file).Hash.ToLowerInvariant()
 if((Get-Content "$build/SHA256SUMS.txt") -notcontains "$hash  $name"){throw "Checksum mismatch for $name"}
 $assembly=[Reflection.Assembly]::Load([IO.File]::ReadAllBytes($file))
 $zip=[IO.Compression.ZipArchive]::new($assembly.GetManifestResourceStream('bundle'))
 try{
  $seen=@{}
  foreach($entry in $zip.Entries){
   $key=$entry.FullName.Replace('\','/')
   if($seen.ContainsKey($key)){throw "Duplicate $key"}
   $seen[$key]=$true
   if($key -eq 'ZoodAI.Desktop.exe'){
    $temp=[IO.Path]::GetTempFileName()
    try{
     [IO.Compression.ZipFileExtensions]::ExtractToFile($entry,$temp,$true)
     if((Get-Item $temp).VersionInfo.ProductVersion -ne $version){throw 'Desktop host version mismatch'}
    }finally{Remove-Item -LiteralPath $temp}
    continue
   }
   if(!$expected.ContainsKey($key)){throw "Unexpected file $key"}
   $stream=$entry.Open()
   $buffer=[IO.MemoryStream]::new()
   try{
    $stream.CopyTo($buffer)
    $a=$buffer.ToArray()
    $b=[IO.File]::ReadAllBytes($expected[$key])
    if($key -match '\.(dll|woff2)$'){
     if([Convert]::ToBase64String($a) -cne [Convert]::ToBase64String($b)){throw "Binary mismatch $key"}
    }elseif([Text.Encoding]::UTF8.GetString($a).Replace("`r`n","`n") -cne [Text.Encoding]::UTF8.GetString($b).Replace("`r`n","`n")){
     throw "Source mismatch $key"
    }
   }finally{$stream.Dispose();$buffer.Dispose()}
  }
  if($seen.Count -ne ($expected.Count+1)){throw "Incomplete bundle $name"}
  Write-Output "PASS $name ($($seen.Count) embedded files)"
 }finally{$zip.Dispose()}
}

