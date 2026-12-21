# Checklist Rilis: AdMob Produksi + Google Play Store

## BAGIAN A — AdMob (sekali saja)

1. Daftar di https://admob.google.com dengan akun Google yang sama seperti Play Console.
2. **Apps → Add app**:
   - Platform: **Android**
   - "Is the app listed on a supported app store?" → **No** (belum rilis) atau Yes jika sudah ada di Play
   - Nama app: `Tower Stack 3D`
   - Salin **App ID** berformat `ca-app-pub-XXXXXXXXXXXXXXXX~YYYYYYYYYY`
3. **Ad units → Create ad unit → Rewarded**:
   - Nama: `TowerStack_Rewarded`
   - Salin **Ad unit ID** berformat `ca-app-pub-XXXXXXXXXXXXXXXX/ZZZZZZZZZZ`
4. Ganti dua ID di project:
   - App ID → [`android/app/src/main/AndroidManifest.xml`](../android/app/src/main/AndroidManifest.xml) pada `com.google.android.gms.ads.APPLICATION_ID`
   - Ad unit ID → [`src/ads.js`](../src/ads.js) pada `CFG.rewardedAdId`
5. Ubah `const PRODUCTION = false;` menjadi `true` di [`src/ads.js`](../src/ads.js).
6. Daftarkan HP Anda sebagai **test device** agar tidak dihitung invalid traffic:
   - Jalankan app di HP dengan `adb logcat | findstr "setTestDeviceIds"`
   - Salin ID yang muncul ke `CFG.testingDevices` di [`src/ads.js`](../src/ads.js)
7. Build ulang:
   ```
   npm run build && npx cap sync android
   cd android && gradlew.bat assembleRelease
   ```

> **JANGAN pernah mengklik iklan sendiri di perangkat yang tidak terdaftar sebagai test device.**
> Itu penyebab paling umum akun AdMob diblokir permanen.

## BAGIAN B — app-ads.txt + Privacy Policy (wajib, butuh domain)

1. Siapkan domain (boleh GitHub Pages / Netlify / Vercel, gratis). Contoh: `https://towerstack.example.com`
2. Publikasikan **privacy policy** dari [`privacy-policy.md`](privacy-policy.md) di halaman publik,
   mis. `https://towerstack.example.com/privacy.html`. Isi semua placeholder `[NAMA ANDA]`, `[EMAIL ANDA]`.
3. Publikasikan [`app-ads.txt`](app-ads.txt) di **root domain**:
   `https://towerstack.example.com/app-ads.txt`
   Isinya satu baris dengan `pub-XXXXXXXXXXXXXXXX` = publisher ID AdMob Anda (tanpa tanda `~`/`/`).
4. Di Play Console → **Store listing → Developer website** isi domain yang sama.
   AdMob memverifikasi `app-ads.txt` dari domain ini; verifikasi bisa memakan waktu sampai 24 jam.
5. Di AdMob → **Apps → App settings**, pastikan nama app & store URL konsisten.

## BAGIAN C — Google Play Console

1. Bayar biaya pendaftaran developer sekali (25 USD) di https://play.google.com/console.
2. **Create app**: nama `Tower Stack 3D`, bahasa default Indonesia, jenis **Game**, gratis.
3. **Store listing**:
   - Nama app ≤ 30 karakter
   - Deskripsi singkat ≤ 80 karakter (contoh: "Tumpuk balok setinggi mungkin. Presisi = skor!")
   - Deskripsi lengkap ≤ 4000 karakter
   - **Icon** 512×512 PNG (32-bit, tanpa alpha)
   - **Feature graphic** 1024×500 PNG/JPG
   - Minimal **2 screenshot** ponsel (16:9 atau 9:16, min 320px)
4. **App content** (semua harus hijau):
   - **Privacy policy**: URL dari Bagian B
   - **Ads**: pilih **"Yes, my app contains ads"**
   - **Content rating**: isi kuesioner (game kasual, tanpa kekerasan/konten dewasa)
   - **Target audience**: pilih **13+** (jangan pilih di bawah 13 → memicu aturan Families Policy)
   - **Data safety**: deklarasikan
     - *Data collected/shared*: **Device or other IDs (Advertising ID)**, **Approximate location**, **App interactions**
     - *Purpose*: Advertising or marketing
     - *Encrypted in transit*: **Yes**
     - *Data deletion request*: tidak ada akun → pilih "No account creation"
   - **News app / COVID / financial features**: No
5. **Testing → Internal testing → Create new release**: upload
   `android/app/build/outputs/bundle/release/app-release.aab`
6. Tambahkan **license tester** (email Anda) → install via link internal testing → uji sekali lagi
   bahwa iklan benar-benar tampil dari AdMob produksi.
7. **Production → Create new release** → rollout (bisa bertahap 20% → 50% → 100%).

## BAGIAN D — Aturan main agar aman

- Setiap upload wajib menaikkan `versionCode` di [`android/app/build.gradle`](../android/app/build.gradle:24)
  dan `version` di [`nitron.config.json`](../nitron.config.json).
- Simpan `nitron-release.keystore` + password. Kalau hilang, aplikasi tidak bisa di-update lagi.
- Jangan mengubah `packageId` / `applicationId` setelah rilis pertama.
- Interstitial (jika nanti ditambah): beri jarak minimal 60 detik dan jangan tampilkan saat gameplay aktif.
- Uji di perangkat kelas bawah (RAM 2–3 GB) sebelum rilis penuh.
