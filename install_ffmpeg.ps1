$ErrorActionPreference = "Stop"
$toolsDir = Join-Path $PWD "bin"
if (!(Test-Path $toolsDir)) { New-Item -ItemType Directory -Force -Path $toolsDir | Out-Null }

$ffmpegExe = Join-Path $toolsDir "ffmpeg.exe"
if (Test-Path $ffmpegExe) {
    Write-Host "ffmpeg.exe already exists in bin folder."
    exit 0
}

Write-Host "Downloading FFmpeg (This may take a minute)..."
$url = "https://www.gyan.dev/ffmpeg/builds/ffmpeg-release-essentials.zip"
$zipFile = Join-Path $PWD "ffmpeg.zip"

[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
Invoke-WebRequest -Uri $url -OutFile $zipFile

Write-Host "Extracting FFmpeg..."
Expand-Archive -Path $zipFile -DestinationPath $PWD -Force

$extractedFolder = Get-ChildItem -Directory -Filter "ffmpeg-*-essentials_build*" | Select-Object -First 1

if ($extractedFolder) {
    Write-Host "Moving executables to bin..."
    Move-Item -Path "$($extractedFolder.FullName)\bin\ffmpeg.exe" -Destination $toolsDir -Force
    Move-Item -Path "$($extractedFolder.FullName)\bin\ffprobe.exe" -Destination $toolsDir -Force
    
    Write-Host "Cleaning up..."
    Remove-Item -Path $extractedFolder.FullName -Recurse -Force
    Remove-Item -Path $zipFile -Force
    Write-Host "FFmpeg installed successfully in $toolsDir."
} else {
    Write-Host "Error: Could not find extracted FFmpeg folder."
}
