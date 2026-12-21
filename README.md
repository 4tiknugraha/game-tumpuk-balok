<div align="center">

<img src="src/assets/hero.png" alt="Tower Stack 3D Banner" width="100%" />

# 🏗️ TOWER STACK 3D

### *Tumpuk balok, kejar skor tertinggi — satu tap, satu menara.*

**Game arcade 3D berbasis Three.js yang ringan, adiktif, dan siap dipasang di Android!**

[![Three.js](https://img.shields.io/badge/Three.js-0.187-000000?style=for-the-badge&logo=three.js&logoColor=white)](https://threejs.org/)
[![Vite](https://img.shields.io/badge/Vite-8.x-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![Capacitor](https://img.shields.io/badge/Capacitor-8.x-119EFF?style=for-the-badge&logo=capacitor&logoColor=white)](https://capacitorjs.com/)
[![Android](https://img.shields.io/badge/Android-24%2B-3DDC84?style=for-the-badge&logo=android&logoColor=white)](https://developer.android.com/)
[![AdMob](https://img.shields.io/badge/AdMob-Rewarded-EA4335?style=for-the-badge&logo=googleadmob&logoColor=white)](https://admob.google.com/)
[![License](https://img.shields.io/badge/Copyright-%C2%A9%20Atik%20Nugraha-ff5d8f?style=for-the-badge)](https://github.com/4tiknugraha)

</div>

---

## 📖 Tentang Game

**Tower Stack 3D** adalah game arcade kasual di mana kamu menumpuk balok warna-warni setinggi mungkin.
Setiap balok bergerak bolak-balik di atas layar — **ketuk layar** di saat yang tepat agar balok menumpuk
presisi. Meleset sedikit, balok akan terpotong dan menara makin sempit. Meleset total... **GAME OVER!** 💥

- 🎯 Skor makin tinggi, balok makin cepat
- 💎 Bonus **PERFECT!** untuk penempatan presisi
- 🏆 Rekor tertinggi tersimpan otomatis
- 📺 Lanjut main dengan menonton **Rewarded Ad** (AdMob + Consent UMP)
- 📱 Single player, 100% offline-friendly (kecuali iklan)

---

## ✨ Fitur Unggulan

| Fitur | Deskripsi |
|---|---|
| 🎮 **Gameplay 3D** | Render Three.js dengan kamera dinamis & partikel percikan |
| 🖐️ **Satu Tap** | Kontrol super simpel: klik / tap layar untuk menjatuhkan balok |
| ⚡ **Progresif** | Kecepatan balok naik +10% setiap 5 poin (dengan batas maksimum) |
| 🎨 **Palet Cerah** | 8 warna balok acak + efek visual *perfect placement* |
| 💾 **High Score** | Skor terbaik disimpan permanen di perangkat |
| 🔁 **Revive** | Kesempatan kedua dengan menonton iklan rewarded |
| 🔐 **GDPR Ready** | Google UMP Consent Form untuk pengguna EEA/UK |
| 🚀 **Multi-target** | Jalan di browser (Vite) & Android native (Capacitor / Nitron) |
| 📦 **Siap Play Store** | Sudah ada konfigurasi signing, privacy policy & `app-ads.txt` |

---

## 🧰 Teknologi

<div align="center">

| Lapisan | Teknologi |
|:---:|:---|
| **Game Engine** | Three.js `0.187` (WebGL) |
| **Bundler** | Vite `8.x` |
| **Native Shell** | Capacitor `8.x` (Android) |
| **Iklan** | `@capacitor-community/admob` + Google UMP |
| **Packager APK** | Nitron CLI `3.x` & Gradle `8.14.3` |
| **Bahasa** | JavaScript (ES Modules) + CSS3 |

</div>

---

## 📋 Kebutuhan Sistem

Sebelum mulai, pastikan perangkat kamu punya **semua** ini:

### 🔹 Wajib untuk mode Web
| Kebutuhan | Versi Minimal | Cek dengan |
|---|---|---|
| **Node.js** | `20.19+` atau `22.12+` | `node -v` |
| **npm** | `10+` (otomatis dari Node) | `npm -v` |
| **Git** | Terbaru | `git --version` |
| **Browser** | Chrome / Edge / Firefox modern | — |

### 🔹 Tambahan untuk build APK Android
| Kebutuhan | Versi Minimal | Cek dengan |
|---|---|---|
| **JDK (Java)** | **21** (wajib untuk Gradle 8.14) | `java -version` |
| **Android SDK** | Platform **API 36** + Build-Tools | `adb version` |
| **Android Studio** | Opsional (disarankan) | — |
| **Emulator / HP Android** | Android **7.0 (API 24)** ke atas | `adb devices` |

> 💡 Proyek ini sudah menyertakan **Gradle Wrapper** (`android/gradlew.bat`), jadi kamu **tidak perlu**
> meng-install Gradle secara manual.

---

## 🚀 Clone & Install

Ikuti langkah ini berurutan. Semua perintah dijalankan di terminal (**CMD / PowerShell**).

### 1️⃣ Clone Repository

```cmd
git clone https://github.com/4tiknugraha/game-tumpuk-balok.git
cd game-tumpuk-balok
```

### 2️⃣ Install Dependensi

```cmd
npm install
```

> Proses ini mengunduh Vite, Three.js, Capacitor, plugin AdMob, dan Nitron CLI.
> Tunggu sampai selesai — folder `node_modules/` akan muncul.

### 3️⃣ Jalankan Versi Web (Paling Cepat)

```cmd
npm run dev
```

Buka alamat yang muncul di terminal (biasanya `http://localhost:5173`), lalu
klik / tap layar untuk bermain. 🎮

---

## 📦 Build & Packaging

### 🌐 Build Web (Production)

```cmd
npm run build
```

Hasil build masuk ke folder **`www/`** (dikunci oleh [`vite.config.js`](vite.config.js:6) —
inilah folder yang dikemas oleh Nitron dan Capacitor saat build APK).

Pratinjau hasil build:

```cmd
npm run preview
```

---

### 🤖 Build APK — Opsi A: Nitron (paling ringkas)

```cmd
npm run apk
```

Perintah di atas menjalankan `vite build` lalu `nitron build`, menggunakan konfigurasi
di [`nitron.config.json`](nitron.config.json:1):

| Pengaturan | Nilai |
|---|---|
| App Name | `Tower Stack 3D` |
| Package ID | `com.atiknugraha.towerstack` |
| Orientasi | `portrait` |
| Permission | `INTERNET`, `ACCESS_NETWORK_STATE` |
| Splash BG | `#0b1026` |

---

### 🤖 Build APK — Opsi B: Capacitor + Gradle (Manual)

```cmd
npm run cap:sync
```

Lalu build APK debug dengan Gradle:

```cmd
npm run cap:apk
```

Atau langsung masuk ke folder Android & build release:

```cmd
cd android
gradlew.bat assembleDebug
gradlew.bat assembleRelease
```

📁 Lokasi APK hasil build:

```
android\app\build\outputs\apk\debug\app-debug.apk
android\app\build\outputs\apk\release\app-release.apk
```

Install ke HP yang terhubung (USB Debugging aktif):

```cmd
adb install -r android\app\build\outputs\apk\debug\app-debug.apk
```

---

## 🔧 Konfigurasi Environment Android

Jika `gradlew.bat` error *"JAVA_HOME is not set"* atau *"SDK not found"*, kamu bisa memakai
skrip otomatis yang sudah disediakan.

### 🪄 Cara Otomatis — [`setup-env.ps1`](setup-env.ps1:1)

1. Buka [`setup-env.ps1`](setup-env.ps1:11) dan **sesuaikan** dua path ini dengan lokasi di komputermu:

```powershell
$jdk = 'C:\Program Files\Microsoft\jdk-21.0.13.102-hotspot'
$sdk = 'C:\Android\sdk'
```

2. Jalankan di PowerShell (tidak perlu Administrator — scope `User`):

```powershell
powershell -ExecutionPolicy Bypass -File .\setup-env.ps1
```

3. **Tutup semua terminal**, buka terminal baru, lalu verifikasi:

```cmd
java -version && javac -version && adb version
```

Skrip ini mengisi `JAVA_HOME`, `ANDROID_HOME`, `ANDROID_SDK_ROOT`, serta menambahkan
`platform-tools` & `cmdline-tools\latest\bin` ke `PATH` tanpa duplikasi. ✅

---

## 🔐 Keystore & Signing Release

Build release butuh keystore. Konfigurasi dibaca dari file `keystore.properties` di root project
(lihat [`keystore.properties.example`](keystore.properties.example:1) dan
[`android/app/build.gradle`](android/app/build.gradle:10)).

### Langkah-langkah:

**1.** Salin file contoh menjadi `keystore.properties`:

```cmd
copy keystore.properties.example keystore.properties
```

**2.** Buat keystore (jika belum punya):

```cmd
keytool -genkeypair -v -keystore nitron-release.keystore -alias release -keyalg RSA -keysize 2048 -validity 10000
```

**3.** Isi password di `keystore.properties`:

```properties
storeFile=../../nitron-release.keystore
storePassword=PASSWORD_KAMU
keyAlias=release
keyPassword=PASSWORD_KAMU
```

**4.** Build release:

```cmd
cd android && gradlew.bat bundleRelease
```

> ⚠️ **PENTING:** `keystore.properties`, `*.keystore`, dan `*.jks` sudah masuk
> [`.gitignore`](.gitignore:16). **JANGAN pernah commit / bagikan** file ini!
> Simpan keystore di tempat aman — tanpa itu kamu tidak bisa memperbarui aplikasi di Play Store.

---

## 📺 Konfigurasi Iklan AdMob

Semua pengaturan iklan **satu pintu** di [`src/ads.js`](src/ads.js:22). Saatnya rilis ke Play Store,
ubah:

```js
const PRODUCTION = false; // 🔄 ganti menjadi true sebelum rilis
```

Lalu isi unit ID milikmu (AdMob → Apps → Ad units → Rewarded):

```js
rewardedAdId: PRODUCTION
  ? "ca-app-pub-XXXXXXXX/YYYYYYYYYY" // <- unit ID AdMob kamu
  : "ca-app-pub-3940256099942544/5224354917", // unit test Google (aman untuk dev)
```

> Selama `PRODUCTION = false`, game memakai **iklan Test Ad resmi Google** — tidak melanggar kebijakan
> AdMob walau kamu klik iklannya berkali-kali. 🛡️

**Alur iklan:**
`initAds()` → consent UMP → `prepareRewarded()` → `showRewarded()` → reward diberikan
**hanya** jika pengguna menonton sampai selesai.

---

## 🗂️ Struktur Proyek

```text
game-tumpuk-balok/
│
├── 📄 index.html              # Entry HTML (HUD, overlay Game Over)
├── 📄 package.json            # Dependensi & script npm
├── 📄 vite.config.js          # Build output → www/
├── 📄 capacitor.config.ts     # Konfigurasi Capacitor (appId, appName)
├── 📄 nitron.config.json      # Konfigurasi packager APK Nitron
├── 📄 setup-env.ps1           # Setup JAVA_HOME & ANDROID_HOME otomatis
├── 📄 keystore.properties.example  # Contoh konfigurasi signing
│
├── 📁 src/
│   ├── main.js                # 🎮 Logika game Three.js (920 baris)
│   ├── ads.js                 # 📺 AdMob rewarded + consent UMP
│   ├── style.css              # 🎨 Styling HUD & overlay
│   └── assets/                # Gambar & ikon
│
├── 📁 public/                 # Aset statis (favicon, icons.svg)
├── 📁 www/                    # ⚙️ Hasil build Vite (auto-generated)
├── 📁 android/                # 🤖 Project Android (Capacitor + Gradle)
│   └── app/build.gradle       # Signing config & applicationId
├── 📁 site/                   # 🌐 Halaman publik GitHub Pages
│   ├── index.html             # Developer website
│   ├── privacy.html           # Privacy policy (wajib Play Store)
│   └── app-ads.txt            # Verifikasi AdMob
└── 📁 store/
    ├── play-store-checklist.md
    └── privacy-policy.md
```

---

## 🧪 Perintah npm

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Jalankan dev server (hot reload) |
| `npm run build` | Build web ke folder `www/` |
| `npm run preview` | Lihat hasil build web |
| `npm run apk` | Build web + APK via Nitron |
| `npm run cap:sync` | Build web + sinkron ke project Android |
| `npm run cap:apk` | Build APK debug via Gradle |

---

## 🩺 Troubleshooting

<details>
<summary><b>❌ "JAVA_HOME is not set" / "SDK not found"</b></summary>

Jalankan [`setup-env.ps1`](setup-env.ps1:1) di PowerShell, lalu **buka terminal baru**.
Pastikan juga JDK yang terpasang adalah **JDK 21** (Gradle 8.14 tidak mendukung JDK 17 ke bawah
untuk build ini).
</details>

<details>
<summary><b>❌ "address already in use" saat <code>npm run dev</code></b></summary>

Port 5173 sedang dipakai. Vite otomatis pindah ke port berikutnya — cukup buka URL yang
ditampilkan di terminal, atau matikan proses lain yang memakai port tersebut.
</details>

<details>
<summary><b>❌ Iklan tidak muncul di HP</b></summary>

Pastikan:
1. `PRODUCTION = false` masih memakai unit ID test (lihat [`src/ads.js`](src/ads.js:24)).
2. Koneksi internet aktif & permission `INTERNET` ada di APK.
3. Cek log dengan `adb logcat | findstr "ads"` — pesan berawalan `[ads]` akan tampil.
</details>

<details>
<summary><b>❌ APK berubah "aplikasi berbeda" di Play Store</b></summary>

APK Nitron dan APK Capacitor **harus ditandatangani dengan keystore yang sama**.
Pastikan `keystore.properties` menunjuk ke file keystore yang sama (lihat bagian 🔐).
</details>

<details>
<summary><b>❌ build web sukses tapi APK tidak terbarui</b></summary>

Jalankan `npm run cap:sync` (bukan hanya `npm run build`). Perintah ini meng-copy isi `www/`
ke `android/app/src/main/assets/public/` sebelum Gradle build.
</details>

---

## 🌐 Rilis ke Play Store

Repo ini sudah menyiapkan semua berkas pendukung:

- 📄 [`store/play-store-checklist.md`](store/play-store-checklist.md) — checklist rilis Play Console
- 📄 [`store/privacy-policy.md`](store/privacy-policy.md) — privacy policy siap pakai
- 📁 [`site/`](site/README.md) — halaman publik untuk **GitHub Pages**
  - `index.html` → Developer website
  - `privacy.html` → Privacy policy (wajib Play Console + AdMob)
  - `app-ads.txt` → Verifikasi AdMob (harus di **root domain**)

---

## 📜 Lisensi & Hak Cipta

```text
╔══════════════════════════════════════════════════════════════╗
║                                                              ║
║   ████████╗ ██████╗ ██╗    ██╗███████╗██████╗               ║
║      ██╔══╝██╔═══██╗██║    ██║██╔════╝██╔══██╗              ║
║      ██║   ██║   ██║██║ █╗ ██║█████╗  ██████╔╝              ║
║      ██║   ██║   ██║██║███╗██║██╔══╝  ██╔══██╗              ║
║      ██║   ╚██████╔╝╚███╔███╔╝███████╗██║  ██║              ║
║      ╚═╝    ╚═════╝  ╚══╝╚══╝ ╚══════╝╚═╝  ╚═╝              ║
║                                                              ║
║            STACK 3D  •  Tumpuk Balok                         ║
║                                                              ║
╚══════════════════════════════════════════════════════════════╝
```

**Tower Stack 3D** — *Tumpuk Balok*

> © 2026 **Atik Nugraha**. All rights reserved.
>
> Kode sumber ini dikembangkan oleh **Atik Nugraha**. Kamu boleh mempelajari dan menjalankannya
> untuk keperluan pribadi/edukasi. Dilarang menghapus atribusi/hak cipta, dan dilarang
> mempublikasikan ulang ke Play Store atau toko aplikasi lain tanpa izin tertulis dari pemilik.

<div align="center">

**Dibuat dengan ❤️ dan ☕ oleh [Atik Nugraha](https://github.com/4tiknugraha)**

[![GitHub](https://img.shields.io/badge/GitHub-4tiknugraha-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/4tiknugraha)

⭐ *Kalau game ini bermanfaat, jangan lupa kasih bintang di repository!* ⭐

</div>
