$ErrorActionPreference = "Stop"

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$outputDir = Join-Path $scriptDir "recordings"
New-Item -ItemType Directory -Force -Path $outputDir | Out-Null

# Cari adb
$adbCmd = Get-Command adb -ErrorAction SilentlyContinue
if ($adbCmd) {
    $adb = $adbCmd.Source
} elseif (Test-Path "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe") {
    $adb = "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe"
} else {
    Write-Host "ERROR: adb.exe tidak ditemukan." -ForegroundColor Red
    Read-Host "Tekan ENTER untuk keluar"
    exit 1
}

# Deteksi device Android yang berstatus 'device' (paksa array dengan @())
$deviceLines = @(& $adb devices | Select-Object -Skip 1 | Where-Object { $_ -match '\s+device$' })
if ($deviceLines.Count -eq 0) {
    Write-Host "ERROR: Tidak ada HP/emulator Android yang terhubung (status 'device')." -ForegroundColor Red
    Read-Host "Tekan ENTER untuk keluar"
    exit 1
}

$serial = ($deviceLines[0].Trim() -split '\s+')[0]
$timestamp = Get-Date -Format "yyyy-MM-dd_HHmmss"
$remotePath = "/sdcard/maestro_$timestamp.mp4"
$localPath = Join-Path $outputDir "maestro_$timestamp.mp4"

Write-Host "===============================================" -ForegroundColor Cyan
Write-Host "  PEREKAM OTOMATIS MAESTRO TEST (ADB)" -ForegroundColor Cyan
Write-Host "===============================================" -ForegroundColor Cyan
Write-Host "Device  : $serial"
Write-Host "Output  : $localPath"
Write-Host "Batas   : 180 detik (3 menit) per rekaman"
Write-Host ""
Write-Host "Mulai merekam layar HP..." -ForegroundColor Green

$ErrorActionPreference = "Continue"

$recProc = Start-Process -FilePath $adb -ArgumentList "-s $serial shell screenrecord --time-limit 180 $remotePath" -PassThru -WindowStyle Hidden
Start-Sleep -Seconds 2

# Pastikan rekaman benar-benar berjalan
$checkFile = & $adb -s $serial shell "ls $remotePath 2>/dev/null"
if (-not $checkFile) {
    Write-Host "PERINGATAN: File rekaman belum terlihat di HP. Pastikan HP tidak terkunci & coba ulang." -ForegroundColor Yellow
}

Write-Host "REKAMAN AKTIF!" -ForegroundColor Yellow
Write-Host "-> Sekarang silakan klik 'Run Test' atau 'Run All Tests' di Maestro Studio."
Write-Host ""
Read-Host "Jika test sudah selesai, tekan ENTER untuk menghentikan & menyimpan video"

Write-Host "Menghentikan rekaman..." -ForegroundColor Cyan
# Kirim SIGINT khusus ke proses screenrecord milik file ini agar tidak mengganggu Maestro Studio
& $adb -s $serial shell "pkill -INT -f $remotePath" 2>$null | Out-Null
Start-Sleep -Seconds 2

if (-not $recProc.HasExited) {
    $recProc.WaitForExit(3000) | Out-Null
}
if (-not $recProc.HasExited) {
    Stop-Process -Id $recProc.Id -Force -ErrorAction SilentlyContinue
}

Start-Sleep -Seconds 1

Write-Host "Mengambil video dari HP ke laptop..." -ForegroundColor Cyan
& $adb -s $serial pull $remotePath $localPath
& $adb -s $serial shell "rm -f $remotePath" 2>$null | Out-Null

if (Test-Path $localPath) {
    $sizeMB = [math]::Round((Get-Item $localPath).Length / 1MB, 2)
    Write-Host ""
    Write-Host "BERHASIL TERSIMPAN!" -ForegroundColor Green
    Write-Host "File   : $localPath"
    Write-Host "Ukuran : $sizeMB MB"
    Start-Process explorer.exe -ArgumentList "/select,`"$localPath`""
} else {
    Write-Host "ERROR: Video gagal diambil dari HP." -ForegroundColor Red
}

Write-Host ""
Read-Host "Tekan ENTER untuk menutup jendela ini"
