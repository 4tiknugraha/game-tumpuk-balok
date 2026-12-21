# =====================================================================
# setup-env.ps1 - set JAVA_HOME / ANDROID_HOME / PATH untuk build Android
# ---------------------------------------------------------------------
# Scope: USER (tidak butuh Administrator).
# Aman dijalankan berulang: entri PATH tidak akan terduplikasi.
# Setelah dijalankan, buka terminal BARU agar variabel terbaca.
# CATATAN: file ini sengaja hanya berisi karakter ASCII agar aman
# dibaca PowerShell 5.1 (yang default-nya ANSI di Windows).
# =====================================================================

$jdk = 'C:\Program Files\Microsoft\jdk-21.0.13.102-hotspot'
$sdk = 'C:\Android\sdk'

if (-not (Test-Path (Join-Path $jdk 'bin\javac.exe'))) {
    throw "JDK tidak ditemukan di $jdk . Periksa path-nya."
}
if (-not (Test-Path (Join-Path $sdk 'platform-tools'))) {
    throw "Android SDK tidak ditemukan di $sdk . Periksa path-nya."
}

# 1. Variabel utama
[Environment]::SetEnvironmentVariable('JAVA_HOME', $jdk, 'User')
[Environment]::SetEnvironmentVariable('ANDROID_HOME', $sdk, 'User')
[Environment]::SetEnvironmentVariable('ANDROID_SDK_ROOT', $sdk, 'User')

# 2. Tambahkan folder tool ke PATH (User) tanpa duplikasi
$entries = @(
    (Join-Path $jdk 'bin'),
    (Join-Path $sdk 'platform-tools'),
    (Join-Path $sdk 'cmdline-tools\latest\bin')
)

$current = [Environment]::GetEnvironmentVariable('Path', 'User')
if ($null -eq $current) { $current = '' }
$parts = @($current -split ';' | Where-Object { $_ -ne '' })

foreach ($entry in $entries) {
    if ($parts -notcontains $entry) {
        $parts += $entry
        Write-Host "PATH + $entry"
    }
    else {
        Write-Host "PATH = $entry (sudah ada)"
    }
}

[Environment]::SetEnvironmentVariable('Path', ($parts -join ';'), 'User')

Write-Host ""
Write-Host "SELESAI. Nilai tersimpan (scope User):"
Write-Host ("  JAVA_HOME        = " + [Environment]::GetEnvironmentVariable('JAVA_HOME', 'User'))
Write-Host ("  ANDROID_HOME     = " + [Environment]::GetEnvironmentVariable('ANDROID_HOME', 'User'))
Write-Host ("  ANDROID_SDK_ROOT = " + [Environment]::GetEnvironmentVariable('ANDROID_SDK_ROOT', 'User'))
Write-Host ""
Write-Host "Tutup semua terminal lama, lalu buka terminal BARU dan uji:"
Write-Host "  java -version ; javac -version ; adb version"
