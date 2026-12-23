$ErrorActionPreference='Stop'
Set-Location -LiteralPath $PSScriptRoot
Add-Type -AssemblyName System.IO.Compression.FileSystem
$root=(Get-Location).Path
$files=@('package.json','package-lock.json','tsconfig.json','tsconfig.node.json','tsconfig.app.json','vite.config.ts',
  'index.html','.dockerignore','.gitignore','Dockerfile','README-V2.md','LICENSES.md','TESTING.md','STUDY.md',
  'Play-Offline.html','Play-Online.cmd','offline.mjs','checks.mjs','inspect.mjs','celebrations.mjs','materials.mjs','package-release.ps1')
foreach($dir in 'src','server','dist','dist-server','k8s','online-evidence','screenshots'){
  $files+=Get-ChildItem -LiteralPath $dir -Recurse -File | ForEach-Object { $_.FullName.Substring($root.Length+1) }
}
$staging=Join-Path $root ('.qa/release-'+[guid]::NewGuid()+'.zip')
New-Item -ItemType Directory -Force -Path .qa | Out-Null
$zip=[IO.Compression.ZipFile]::Open($staging,'Create')
try{
 foreach($relative in $files){
   if($relative -match '(?i)(\.env|\.sqlite|\.pem|\.log|\.key|\.data|node_modules|error\.png)'){throw "Unexpected file $relative"}
   $source=Join-Path $root $relative
   [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,$source,$relative.Replace('\','/'),'Optimal')
 }
}finally{$zip.Dispose()}
$check=[IO.Compression.ZipFile]::OpenRead($staging)
try{
 if($check.Entries.Count -ne $files.Count){throw 'Entry count mismatch'}
 foreach($entry in $check.Entries){
   if($entry.Length -ne (Get-Item -LiteralPath (Join-Path $root $entry.FullName)).Length){throw $entry.FullName}
 }
 Write-Output "Verified $($files.Count) entries"
}finally{$check.Dispose()}
Copy-Item -LiteralPath $staging -Destination (Join-Path $root 'Final-Project-V2.zip') -Force
Get-FileHash -LiteralPath 'Final-Project-V2.zip'
