import { Capacitor } from "@capacitor/core";
import {
  AdMob,
  AdmobConsentStatus,
  RewardAdPluginEvents,
} from "@capacitor-community/admob";

/* ==================================================================
   SATU PINTU IKLAN + CONSENT (UMP)
   ------------------------------------------------------------------
   PRODUCTION = false  -> App ID & unit ID test Google (iklan "Test Ad")
   PRODUCTION = true   -> unit ID milik Anda sendiri

   ALUR REWARDED (penting):
   1) initAds()            -> consent (UMP) + AdMob.initialize()
   2) prepareRewarded()    -> AdMob.prepareRewardVideoAd() memuat iklan
   3) showRewarded()       -> AdMob.showRewardVideoAd() + menunggu event
                              "Rewarded" (selesai tonton) / "Dismissed"
   Reward HANYA diberikan bila event Rewarded terpicu atau promise show
   selesai tanpa error. Menutup iklan di tengah jalan TIDAK memberi reward.
   ================================================================== */
const PRODUCTION = false;

const CFG = {
  // Unit ID rewarded: AdMob -> Apps -> Ad units -> Rewarded
  rewardedAdId: PRODUCTION
    ? "ca-app-pub-XXXXXXXXXXXXXXXX/YYYYYYYYYY" // <- ganti dengan unit ID Anda
    : "ca-app-pub-3940256099942544/5224354917", // unit test resmi Google

  // GAID perangkat uji (agar tidak dihitung invalid traffic saat uji produksi)
  // Ambil dengan: adb logcat | findstr "setTestDeviceIds"
  testingDevices: [],

  dismissWaitMs: 3000, // waktu tunggu event Dismissed setelah show selesai
};

const isNative = Capacitor.isNativePlatform();

let initPromise = null;
let adsAllowed = false;
let busy = false; // mencegah dobel show
let prepared = false; // apakah ada iklan yang sudah dimuat siap tayang

/* ------------------------------------------------------------------
   Logging terpusat — semua pesan berawalan [ads] agar mudah dicari
   di Chrome DevTools (chrome://inspect) atau `adb logcat` (tag: Capacitor)
   ------------------------------------------------------------------ */
function log(...args) {
  console.log("%c[ads]", "color:#7cf7c4;font-weight:bold", ...args);
}
function warn(...args) {
  console.warn("[ads]", ...args);
}
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/* ------------------------------------------------------------------
   1. Consent (Google UMP) — wajib untuk pengguna EEA/UK
   ------------------------------------------------------------------ */
async function requestConsent() {
  const info = await AdMob.requestConsentInfo({
    testDeviceIdentifiers: CFG.testingDevices,
  });

  log("consent:", {
    status: info.status,
    isConsentFormAvailable: info.isConsentFormAvailable,
    canRequestAds: info.canRequestAds,
  });

  if (info.isConsentFormAvailable && info.status === AdmobConsentStatus.REQUIRED) {
    log("menampilkan form consent...");
    return AdMob.showConsentForm();
  }
  return info;
}

// Pasang listener global supaya kegagalan muat iklan selalu tercatat
async function attachDiagnostics() {
  try {
    await AdMob.addListener(RewardAdPluginEvents.Loaded, (info) => {
      log("event Loaded:", info);
    });
    await AdMob.addListener(RewardAdPluginEvents.FailedToLoad, (error) => {
      warn(
        "event FailedToLoad — code:",
        error?.code,
        "message:",
        error?.message ?? error
      );
    });
    await AdMob.addListener(RewardAdPluginEvents.Showed, () => {
      log("event Showed (iklan tampil)");
    });
    await AdMob.addListener(RewardAdPluginEvents.FailedToShow, (error) => {
      warn(
        "event FailedToShow — code:",
        error?.code,
        "message:",
        error?.message ?? error
      );
    });
    await AdMob.addListener(RewardAdPluginEvents.AdImpression, (data) => {
      log("event AdImpression:", data);
    });
  } catch (error) {
    warn("gagal memasang listener diagnostik:", error?.message || error);
  }
}

/**
 * Panggil sekali saat game start. Di web hanya no-op.
 */
export async function initAds() {
  if (!isNative) {
    log("platform web: SDK native tidak dipakai (mode simulasi)");
    return;
  }
  if (initPromise) return initPromise;

  initPromise = (async () => {
    try {
      const consent = await requestConsent();
      adsAllowed = consent?.canRequestAds !== false;

      if (!adsAllowed) {
        warn("consent menolak iklan (canRequestAds=false) — rewarded dinonaktifkan");
        return;
      }

      await AdMob.initialize({
        initializeForTesting: !PRODUCTION,
        testingDevices: CFG.testingDevices,
      });
      log(
        "AdMob.initialize OK — mode:",
        PRODUCTION ? "PRODUKSI" : "TEST (id test Google)"
      );

      await attachDiagnostics();
    } catch (error) {
      warn("inisialisasi AdMob gagal:", error?.message || error);
      adsAllowed = false;
    }
  })();

  return initPromise;
}

/** Membuka form pengaturan privasi (GDPR: hak menarik/mengubah consent). */
export async function showPrivacyOptions() {
  if (!isNative) return;
  try {
    await AdMob.showPrivacyOptionsForm();
    log("privacy options form ditampilkan");
  } catch (error) {
    warn("privacy form gagal:", error?.message || error);
  }
}

/* ------------------------------------------------------------------
   2. Rewarded video
   ------------------------------------------------------------------ */

/**
 * Memuat (prepare) rewarded video lebih awal.
 * @returns {Promise<boolean>} true bila iklan siap ditayangkan.
 */
export async function prepareRewarded() {
  if (!isNative) return true;

  await initAds();
  if (!adsAllowed) return false;
  if (prepared) return true;

  const adId = CFG.rewardedAdId;
  log("prepareRewardVideoAd ->", adId, PRODUCTION ? "(PRODUKSI)" : "(TEST)");

  try {
    const info = await AdMob.prepareRewardVideoAd({ adId });
    prepared = true;
    log("prepare OK:", info);
    return true;
  } catch (error) {
    prepared = false;
    warn(
      "prepareRewardVideoAd GAGAL — code:",
      error?.code,
      "message:",
      error?.message || error
    );
    return false;
  }
}

/**
 * Tampilkan rewarded video dan beri reward HANYA jika ditonton sampai habis.
 * @returns {Promise<{rewarded: boolean, simulated?: boolean, reason?: string, item?: unknown, error?: unknown}>}
 */
export async function showRewarded() {
  // Browser / dev: tidak ada SDK native -> simulasi agar alur game bisa diuji
  if (!isNative) {
    await sleep(1200);
    log("mode web: reward disimulasikan");
    return { rewarded: true, simulated: true };
  }

  if (busy) {
    warn("rewarded sedang berjalan — klik ganda diabaikan");
    return { rewarded: false, reason: "busy" };
  }
  busy = true;

  const listeners = [];
  let rewardEarned = false;
  let rewardItem = null;
  let resolveDismissed;
  const dismissedPromise = new Promise((resolve) => {
    resolveDismissed = resolve;
  });

  try {
    // Langkah wajib: pastikan iklan sudah dimuat SEBELUM show
    const ready = await prepareRewarded();
    if (!ready) {
      return {
        rewarded: false,
        reason: adsAllowed ? "load-failed" : "no-consent",
      };
    }

    // Listener event: bukti sah bahwa reward layak diberikan
    listeners.push(
      await AdMob.addListener(RewardAdPluginEvents.Rewarded, (reward) => {
        rewardEarned = true;
        rewardItem = reward;
        log("event Rewarded — reward didapat:", reward);
      })
    );
    listeners.push(
      await AdMob.addListener(RewardAdPluginEvents.Dismissed, () => {
        log("event Dismissed — iklan ditutup (reward:", rewardEarned, ")");
        resolveDismissed();
      })
    );

    let showResolved = false;
    try {
      const item = await AdMob.showRewardVideoAd();
      showResolved = true; // menurut dokumentasi: resolve = reward didapat
      if (item) rewardItem = item;
      log("showRewardVideoAd selesai:", item);
    } catch (error) {
      warn(
        "showRewardVideoAd GAGAL — code:",
        error?.code,
        "message:",
        error?.message || error
      );
    }

    // Tunggu iklan benar-benar ditutup sebelum menyentuh state game
    await Promise.race([dismissedPromise, sleep(CFG.dismissWaitMs)]);

    const rewarded = rewardEarned || showResolved;
    prepared = false; // iklan sekali pakai, harus di-load ulang

    log("hasil rewarded:", {
      rewarded,
      rewardEarned,
      showResolved,
      rewardItem,
    });

    if (!rewarded) {
      return { rewarded: false, reason: "not-completed" };
    }
    return { rewarded: true, item: rewardItem };
  } catch (error) {
    warn("rewarded error:", error);
    return { rewarded: false, error };
  } finally {
    // Bersihkan listener agar tidak menumpuk setiap kali tombol ditekan
    for (const handle of listeners) {
      try {
        await handle.remove();
      } catch {
        /* diabaikan */
      }
    }
    busy = false;

    // Siapkan iklan berikutnya di background (tidak mengganggu gameplay)
    prepareRewarded().catch(() => {});
  }
}
