$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.IO.Compression
$root=Split-Path $PSScriptRoot -Parent
$build=Join-Path $root 'build'
$expected=@{}
foreach($dir in 'app','vendor'){
 $base=(Resolve-Path "$root/src/$dir").Path
 foreach($file in Get-ChildItem -LiteralPath $base -File -Recurse){
  $expected[$file.FullName.Substring($base.Length+1).Replace('\','/')]= $file.FullName
 }
}
foreach($name in 'ZoodAI.exe','ZoodAI-CLI.exe'){
 $file=Join-Path $build $name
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
   if($key -eq 'ZoodAI.Desktop.exe'){continue}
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

