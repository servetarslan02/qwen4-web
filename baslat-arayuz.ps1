# Jarvis Web — başlatıcı
# Modeli (18081) kontrol eder, yoksa UYARI verir; arayüzü başlatıp tarayıcıda açar.
$HataYok = $ErrorActionPreference
$ErrorActionPreference = "Stop"

try {
    # 1) llama-server sağlık kontrolü (18081)
    $modelHazir = $false
    try {
        $r = Invoke-RestMethod -Uri "http://127.0.0.1:18081/health" -TimeoutSec 3
        $modelHazir = $true
        Write-Host "[OK] llama-server hazir (18081)" -ForegroundColor Green
    } catch {
        Write-Host "[UYARI] Model yuklu degil (18081 yanit vermiyor)." -ForegroundColor Yellow
        Write-Host "        Sohbet icin masaustundeki 'Qwen4-35B' kisayolunu kulllan." -ForegroundColor Yellow
    }

    # 2) Derlenmis arayuz var mi? Kaynak dosyalar derlemeden yeniyse yeniden derle.
    $webKok = $PSScriptRoot
    $derleme = Join-Path $webKok ".next\BUILD_ID"
    $derlemeGerekli = $false
    if (-not (Test-Path $derleme)) {
        $derlemeGerekli = $true
    } else {
        # app/ veya components/ altindaki herhangi bir dosya BUILD_ID'den yeniyse yeniden derle
        $derlemeZamani = (Get-Item $derleme).LastWriteTime
        $yeniler = Get-ChildItem -Path (Join-Path $webKok "app"), (Join-Path $webKok "components"), (Join-Path $webKok "lib") -Recurse -File -ErrorAction SilentlyContinue |
            Where-Object { $_.LastWriteTime -gt $derlemeZamani }
        if ($yeniler) { $derlemeGerekli = $true }
    }
    if ($derlemeGerekli) {
        Write-Host "[BILGI] Arayuz derleniyor (1-2 dk surebilir)..." -ForegroundColor Cyan
        Push-Location $webKok
        npm run build
        Pop-Location
    }

    # 3) Port kontrolu
    $portDolu = $false
    try {
        $null = Invoke-RestMethod -Uri "http://127.0.0.1:3000/api/gecmis" -TimeoutSec 2
        $portDolu = $true
    } catch {
        if ($_.Exception.Response -ne $null) { $portDolu = $true }  # cevap geldi = calisiyor
    }

    if (-not $portDolu) {
        Write-Host "[BILGI] Arayuz baslatiliyor: http://localhost:3000" -ForegroundColor Green
        Start-Process -FilePath "cmd.exe" `
            -ArgumentList "/c", "cd /d `"$webKok`" && npm start" `
            -WindowStyle Hidden
        Start-Sleep -Seconds 4
    } else {
        Write-Host "[OK] Arayuz zaten calisiyor." -ForegroundColor Green
    }

    # 4) Tarayicida ac
    Start-Process "http://localhost:3000"
} catch {
    Write-Host "[HATA] $($_.Exception.Message)" -ForegroundColor Red
}