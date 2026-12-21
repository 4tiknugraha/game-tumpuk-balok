import * as THREE from "three";
import "./style.css";
import {
  showRewarded,
  showPrivacyOptions,
  initAds,
  prepareRewarded,
} from "./ads.js";

/* ==================================================================
   1. KONFIGURASI GAME (ubah angka di sini untuk tuning kesulitan)
   ================================================================== */
const CFG = {
  baseSize: 3, // lebar & kedalaman balok dasar
  blockHeight: 0.5, // tinggi setiap balok
  baseSpeed: 2.4, // kecepatan awal balok bergerak (unit / detik)
  speedMilestone: 5, // setiap kelipatan skor ini...
  speedFactor: 1.1, // ...kecepatan balok baru dikali 1.1 (+10%)
  maxSpeed: 9.5, // batas kecepatan maksimum (pengaman)
  travel: 1.6, // batas geser balok = baseSize * travel
  perfectTolerance: 0.12, // selisih < nilai ini dianggap "PERFECT"

  // Palet cerah: dipilih acak untuk setiap balok baru
  palette: [
    "#ff5d8f", // pink
    "#ffd166", // kuning
    "#06d6a0", // mint
    "#4cc9f0", // biru langit
    "#b388ff", // ungu
    "#fb5607", // oranye
    "#7cf7c4", // hijau neon
    "#ff9f1c", // amber
  ],

  // Partikel percikan saat balok menempel
  particleCount: 28, // jumlah butir per percikan
  particleLife: 0.65, // umur percikan (detik)
  particleSize: 0.17,
  particleGravity: 9,

  /* ----------------------------------------------------------------
     FRAMING KAMERA (portrait-friendly)
     Jarak kamera TIDAK dipatok angka tetap, tapi dihitung dari rasio
     layar supaya balok tidak "raksasa" di HP portrait maupun tidak
     kekecilan di layar lebar.
     ---------------------------------------------------------------- */
  camera: {
    fov: 55, // sudut pandang vertikal (derajat)
    // arah kamera relatif terhadap titik pandang (sudah dinormalisasi)
    dir: new THREE.Vector3(0.62, 0.5, 0.9).normalize(),
    targetWidth: 8.6, // lebar dunia yang wajib terlihat (balok 3 + ruang geser)
    targetHeight: 9.0, // tinggi dunia yang wajib terlihat (~18 balok)
    minDistance: 9, // jangan terlalu dekat
    maxDistance: 34, // jangan terlalu jauh
  },

  gravity: 18,
};

/* ==================================================================
   2. ELEMEN DOM
   ================================================================== */
const container = document.getElementById("game-container");
const scoreEl = document.getElementById("score");
const overlayEl = document.getElementById("game-over");
const finalScoreEl = document.getElementById("final-score");
const restartBtn = document.getElementById("restart-btn");
const reviveBtn = document.getElementById("revive-btn");
const privacyBtn = document.getElementById("privacy-btn");
const perfectEl = document.getElementById("perfect-banner");
const hintEl = document.getElementById("hint");
const highScoreEl = document.getElementById("highscore"); // HUD "TERBAIK X"
const finalHighScoreEl = document.getElementById("final-highscore"); // layar game over
const newRecordEl = document.getElementById("new-record"); // badge REKOR BARU

/* ==================================================================
   3. STATE GAME
   ================================================================== */
const clock = new THREE.Clock();
const lookTarget = new THREE.Vector3(0, 1.2, 0);
let camDistance = 14; // dihitung ulang oleh applyCameraLayout()

let scene, camera, renderer;
let blocks = []; // balok yang sudah menetap (index 0 = balok dasar)
let debris = []; // potongan balok yang sedang jatuh
let particles = []; // ledakan partikel yang sedang berjalan
let movingBlock = null; // balok yang bergerak bolak-balik
let moveAxis = "x"; // sumbu gerak balok aktif
let moveDir = 1; // arah gerak: 1 atau -1
let speed = CFG.baseSpeed; // kecepatan gerak saat ini
let score = 0; // jumlah balok berhasil ditumpuk
let isGameOver = false;
let perfectTimer = 0;
let reviveUsed = false; // hanya 1x revive (rewarded ad) per sesi
let reviveBusy = false; // cegah klik ganda saat iklan sedang dimuat/ditonton
let lastColorIndex = -1; // indeks warna balok terakhir (agar tidak kembar)
let highScore = 0; // rekor tersimpan di perangkat (localStorage)
let isNewRecord = false; // true bila run terakhir memecahkan rekor

/* ==================================================================
   3b. HIGH SCORE (localStorage — tanpa backend/database)
   ------------------------------------------------------------------
   LocalStorage menyimpan data sebagai string dan hanya tersedia per
   perangkat/browser. Di APK WebView, data ini tetap ada setelah app
   ditutup, dan hilang bila pengguna "Clear data" / uninstall.
   ================================================================== */
const STORAGE_KEY = "towerstack.highscore.v1";

function loadHighScore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = Number.parseInt(raw ?? "0", 10);
    highScore = Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch (error) {
    // bisa gagal di private mode / WebView dengan storage dimatikan
    console.warn("[storage] gagal membaca high score:", error);
    highScore = 0;
  }
}

function saveHighScore(value) {
  try {
    localStorage.setItem(STORAGE_KEY, String(value));
  } catch (error) {
    console.warn("[storage] gagal menyimpan high score:", error);
  }
}

// Perbarui semua elemen UI yang menampilkan rekor
function updateHighScoreUI() {
  // HUD menampilkan max(rekor, skor berjalan) → pemain melihat rekor
  // "terkejar" secara live, tanpa merusak data rekor tersimpan
  highScoreEl.textContent = String(Math.max(highScore, score));
  highScoreEl.classList.toggle("live", score > highScore);

  finalHighScoreEl.textContent = String(highScore);
}

/* ==================================================================
   4. AUDIO — SUARA SINTETIS (Web Audio API, tanpa file eksternal)
   ------------------------------------------------------------------
   Semua suara dibuat dari oscillator, jadi tidak ada .mp3 yang diunduh.
   AudioContext baru boleh dibuat setelah interaksi pengguna (aturan
   autoplay browser), karena itu dibuat "lazy" di getAudioContext().
   ================================================================== */
let audioCtx = null;

function getAudioContext() {
  if (!audioCtx) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null; // browser sangat lama: audio dilewati
    audioCtx = new AudioCtor();
  }
  // Di Android/Chrome context bisa "suspended" sampai ada gesture
  if (audioCtx.state === "suspended") audioCtx.resume();
  return audioCtx;
}

/**
 * Memutar satu nada pendek.
 * @param {object} opts
 * @param {number} opts.freq      frekuensi awal (Hz)
 * @param {number} [opts.sweepTo] frekuensi akhir (untuk efek "pop" naik)
 * @param {string} [opts.type]    "sine" | "triangle" | "square" | "sawtooth"
 * @param {number} [opts.duration] durasi (detik)
 * @param {number} [opts.gain]    volume puncak (0..1)
 * @param {number} [opts.when]    jeda mulai (detik, untuk akor)
 */
function playTone({
  freq,
  sweepTo = null,
  type = "sine",
  duration = 0.12,
  gain = 0.15,
  when = 0,
}) {
  const ctx = getAudioContext();
  if (!ctx) return;

  const start = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const vol = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (sweepTo) {
    osc.frequency.exponentialRampToValueAtTime(sweepTo, start + duration);
  }

  // Envelope: hindari klik digital dengan rampa, bukan lonjakan mendadak
  vol.gain.setValueAtTime(0.0001, start);
  vol.gain.exponentialRampToValueAtTime(gain, start + 0.012);
  vol.gain.exponentialRampToValueAtTime(0.0001, start + duration);

  osc.connect(vol).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.03);
}

// Suara "pop" saat balok menempel; nadanya naik seiring skor (terasa memuaskan)
function playPop(level = 1) {
  const semitone = Math.pow(1.059463, Math.min(level, 24)); // +1 semitone per balok
  const freq = 300 * semitone;
  playTone({ freq, sweepTo: freq * 1.7, type: "triangle", duration: 0.13, gain: 0.14 });
  playTone({ freq: freq * 2, type: "sine", duration: 0.07, gain: 0.06, when: 0.01 });
}

// Suara "ding-ding" saat penempatan sempurna
function playPerfect() {
  playTone({ freq: 880, sweepTo: 1320, type: "sine", duration: 0.16, gain: 0.12 });
  playTone({ freq: 1320, sweepTo: 1760, type: "triangle", duration: 0.2, gain: 0.09, when: 0.08 });
}

// Suara turun saat game over
function playGameOver() {
  playTone({ freq: 320, sweepTo: 90, type: "sawtooth", duration: 0.55, gain: 0.1 });
}

// Fanfare kecil saat mencetak rekor baru (arpeggio C5-E5-G5-C6)
function playNewRecord() {
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((freq, index) => {
    playTone({
      freq,
      type: "triangle",
      duration: 0.16,
      gain: 0.13,
      when: index * 0.09,
    });
  });
  playTone({ freq: 1568, type: "sine", duration: 0.4, gain: 0.08, when: 0.38 });
}

/* ==================================================================
   5. PARTIKEL PERCIKAN (THREE.Points, tanpa texture eksternal)
   ================================================================== */
function spawnParticles(position, color) {
  const count = CFG.particleCount;
  const positions = new Float32Array(count * 3); // 3 koordinat per butir
  const velocities = [];

  for (let i = 0; i < count; i++) {
    // semua butir lahir di satu titik (pusat tumpukan)
    positions[i * 3 + 0] = position.x;
    positions[i * 3 + 1] = position.y;
    positions[i * 3 + 2] = position.z;

    // arah sebar acak, condong ke atas
    velocities.push(
      new THREE.Vector3(
        (Math.random() - 0.5) * 3.4,
        Math.random() * 3 + 1.1,
        (Math.random() - 0.5) * 3.4
      )
    );
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));

  const material = new THREE.PointsMaterial({
    color: new THREE.Color(color),
    size: CFG.particleSize,
    transparent: true,
    opacity: 1,
    depthWrite: false, // agar tidak menutupi balok di belakangnya
    blending: THREE.AdditiveBlending, // efek "menyala" di latar gelap
    sizeAttenuation: true, // butir mengecil saat jauh dari kamera
  });

  const points = new THREE.Points(geometry, material);
  scene.add(points);

  particles.push({ points, velocities, age: 0, life: CFG.particleLife });
}

function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const burst = particles[i];
    burst.age += dt;

    const attr = burst.points.geometry.attributes.position;
    for (let j = 0; j < burst.velocities.length; j++) {
      const v = burst.velocities[j];
      v.y -= CFG.particleGravity * dt; // gravitasi sederhana
      attr.setXYZ(
        j,
        attr.getX(j) + v.x * dt,
        attr.getY(j) + v.y * dt,
        attr.getZ(j) + v.z * dt
      );
    }
    attr.needsUpdate = true;

    // memudar seiring umur
    burst.points.material.opacity = Math.max(0, 1 - burst.age / burst.life);

    if (burst.age >= burst.life) {
      scene.remove(burst.points);
      burst.points.geometry.dispose();
      burst.points.material.dispose();
      particles.splice(i, 1);
    }
  }
}

function clearParticles() {
  particles.forEach((burst) => {
    scene.remove(burst.points);
    burst.points.geometry.dispose();
    burst.points.material.dispose();
  });
  particles = [];
}

/* ==================================================================
   6. SETUP SCENE / CAMERA / RENDERER
   ================================================================== */
function init() {
  scene = new THREE.Scene();
  scene.background = new THREE.Color("#0b1026");
  scene.fog = new THREE.Fog("#0b1026", 24, 58);

  camera = new THREE.PerspectiveCamera(
    CFG.camera.fov,
    window.innerWidth / window.innerHeight,
    0.1,
    200
  );
  // Posisi kamera tidak dipatok di sini: dihitung oleh
  // applyCameraLayout() (jarak) + snapCameraToTarget()/updateCamera()

  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  // hitung jarak kamera sesuai rasio layar saat ini (portrait vs landscape)
  applyCameraLayout();

  // --- pencahayaan
  scene.add(new THREE.AmbientLight(0xffffff, 1.05));

  const sun = new THREE.DirectionalLight(0xffffff, 2.1);
  sun.position.set(9, 16, 10);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -12;
  sun.shadow.camera.right = 12;
  sun.shadow.camera.top = 12;
  sun.shadow.camera.bottom = -12;
  sun.shadow.camera.far = 70;
  sun.shadow.bias = -0.0005;
  scene.add(sun);

  const fill = new THREE.DirectionalLight(0x89a7ff, 0.85);
  fill.position.set(-10, 6, -9);
  scene.add(fill);

  // --- lantai transparan hanya untuk menangkap bayangan
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 80),
    new THREE.ShadowMaterial({ opacity: 0.32 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -CFG.blockHeight / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // --- input
  window.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("resize", onResize);
  restartBtn.addEventListener("click", (event) => {
    event.stopPropagation();
    restart();
  });

  reviveBtn.addEventListener("click", async (event) => {
    event.stopPropagation();
    await reviveAfterAd();
  });

  privacyBtn.addEventListener("click", async (event) => {
    event.stopPropagation();
    await showPrivacyOptions();
  });

  loadHighScore(); // baca rekor tersimpan sebelum UI digambar
  restart();
  animate();
}

/* ==================================================================
   7. INPUT
   ================================================================== */
function onPointerDown(event) {
  // Sentuhan pertama juga dipakai untuk "membangunkan" AudioContext
  getAudioContext();

  // klik pada overlay game over tidak boleh memicu drop
  if (event.target && event.target.closest && event.target.closest("#game-over")) {
    return;
  }
  drop();
}

function onKeyDown(event) {
  if (event.code === "Space" || event.code === "Enter") {
    event.preventDefault();
    getAudioContext();
    drop();
  }
}

function onResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  // rasio berubah (rotate HP, buka DevTools, dsb) -> hitung ulang jarak kamera
  applyCameraLayout();
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

/* ==================================================================
   8. PEMBUATAN BALOK (warna acak, tidak sama dengan balok sebelumnya)
   ================================================================== */
function pickColorIndex() {
  const total = CFG.palette.length;
  let index = Math.floor(Math.random() * total);

  // jika sama dengan warna balok sebelumnya, geser ke indeks lain
  if (total > 1 && index === lastColorIndex) {
    index = (index + 1 + Math.floor(Math.random() * (total - 1))) % total;
  }

  lastColorIndex = index;
  return index;
}

function createBlock(sizeX, sizeZ, position, colorIndex) {
  const geometry = new THREE.BoxGeometry(sizeX, CFG.blockHeight, sizeZ);
  const color = new THREE.Color(CFG.palette[colorIndex % CFG.palette.length]);
  const material = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.38,
    metalness: 0.12,
    emissive: color.clone().multiplyScalar(0.12),
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.copy(position);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.userData.size = { x: sizeX, z: sizeZ };
  return mesh;
}

// Ganti ukuran balok tanpa membuat mesh baru
function resizeMesh(mesh, sizeX, sizeZ) {
  mesh.geometry.dispose();
  mesh.geometry = new THREE.BoxGeometry(sizeX, CFG.blockHeight, sizeZ);
  mesh.userData.size = { x: sizeX, z: sizeZ };
}

function disposeMesh(mesh) {
  scene.remove(mesh);
  if (mesh.geometry) mesh.geometry.dispose();
  if (mesh.material) mesh.material.dispose();
}

/* ==================================================================
   9. KECEPATAN BERDASARKAN SKOR (kelipatan 5 → +10%)
   ================================================================== */
function computeSpeed(currentScore) {
  // jumlah "milestone" yang sudah dilewati (5, 10, 15, ...)
  const milestones = Math.floor(currentScore / CFG.speedMilestone);
  const target = CFG.baseSpeed * Math.pow(CFG.speedFactor, milestones);
  return Math.min(CFG.maxSpeed, target);
}

/* ==================================================================
   10. SPAWN BALOK BERGERAK
   ================================================================== */
function spawnMovingBlock() {
  const prev = blocks[blocks.length - 1];
  const sizeX = prev.userData.size.x;
  const sizeZ = prev.userData.size.z;

  // sumbu bergantian: X, Z, X, Z, ... (lebih menantang & terasa 3D)
  moveAxis = blocks.length % 2 === 1 ? "x" : "z";
  moveDir = 1;

  const limit = CFG.baseSize * CFG.travel;
  const startOffset = moveAxis === "x" ? -limit : limit;

  const position = new THREE.Vector3(
    prev.position.x,
    prev.position.y + CFG.blockHeight,
    prev.position.z
  );
  position[moveAxis] = prev.position[moveAxis] + startOffset;

  // warna acak baru (tidak sama dengan balok terakhir)
  movingBlock = createBlock(sizeX, sizeZ, position, pickColorIndex());
  movingBlock.userData.axisCenter = prev.position[moveAxis];
  movingBlock.userData.limit = limit;
  scene.add(movingBlock);
}

/* ==================================================================
   11. ANIMASI BALOK BERGERAK
   ================================================================== */
function updateMovingBlock(dt) {
  if (!movingBlock || isGameOver) return;

  const { axisCenter, limit } = movingBlock.userData;
  movingBlock.position[moveAxis] += moveDir * speed * dt;

  const offset = movingBlock.position[moveAxis] - axisCenter;
  if (offset > limit) {
    movingBlock.position[moveAxis] = axisCenter + limit;
    moveDir = -1;
  } else if (offset < -limit) {
    movingBlock.position[moveAxis] = axisCenter - limit;
    moveDir = 1;
  }
}

/* ==================================================================
   12. INTI MEKANIK: JATUHKAN & HITUNG OVERLAP
   ================================================================== */
function drop() {
  if (isGameOver || !movingBlock) return;

  const prev = blocks[blocks.length - 1];
  const axis = moveAxis;

  const prevSize = prev.userData.size[axis];
  const curSize = movingBlock.userData.size[axis];
  const prevCenter = prev.position[axis];
  const curCenter = movingBlock.position[axis];
  const delta = curCenter - prevCenter;

  // panjang daerah yang masih bertumpuk (overlap)
  const overlapStart = Math.max(
    prevCenter - prevSize / 2,
    curCenter - curSize / 2
  );
  const overlapEnd = Math.min(
    prevCenter + prevSize / 2,
    curCenter + curSize / 2
  );
  const overlap = overlapEnd - overlapStart;

  // meleset total -> game over
  if (overlap <= 0) {
    failMove();
    return;
  }

  const isPerfect = Math.abs(delta) < CFG.perfectTolerance;

  let newSize = prevSize;
  let newCenter = prevCenter;

  if (!isPerfect) {
    newSize = overlap;
    newCenter = (overlapStart + overlapEnd) / 2;

    // potongan yang menjorok dibuat jatuh (efek visual)
    const sign = Math.sign(delta) || 1;
    const cutSize = Math.abs(delta);
    const cutCenter = newCenter + sign * (newSize / 2 + cutSize / 2);
    const otherSize = movingBlock.userData.size[axis === "x" ? "z" : "x"];
    const cutX = axis === "x" ? cutCenter : movingBlock.position.x;
    const cutZ = axis === "z" ? cutCenter : movingBlock.position.z;

    spawnDebris(
      axis,
      cutSize,
      otherSize,
      cutX,
      cutZ,
      movingBlock.position.y,
      movingBlock.material.color
    );
  }

  // terapkan ukuran & posisi final balok
  const nextSizeX = axis === "x" ? newSize : movingBlock.userData.size.x;
  const nextSizeZ = axis === "z" ? newSize : movingBlock.userData.size.z;
  movingBlock.position[axis] = newCenter;
  resizeMesh(movingBlock, nextSizeX, nextSizeZ);

  // balok resmi menjadi bagian menara
  blocks.push(movingBlock);
  score += 1;
  scoreEl.textContent = String(score);
  updateHighScoreUI(); // HUD "TERBAIK" ikut menyala bila rekor terlewati
  hintEl.classList.add("hidden");

  /* ---------------- JUICE: partikel + suara ---------------- */
  // percikan di permukaan atas balok yang baru saja menempel
  const burstPosition = movingBlock.position.clone();
  burstPosition.y += CFG.blockHeight * 0.55;
  spawnParticles(burstPosition, movingBlock.material.color.getHex());

  playPop(score);
  if (isPerfect) playPerfect();

  if (isPerfect) showPerfect();

  // kecepatan balok berikutnya: naik 10% tiap kelipatan 5 skor
  speed = computeSpeed(score);

  movingBlock = null;
  spawnMovingBlock();
}

/* ==================================================================
   13. GAME OVER
   ================================================================== */
function failMove() {
  isGameOver = true;

  debris.push({
    mesh: movingBlock,
    velocity: new THREE.Vector3(
      (Math.random() - 0.5) * 3,
      3,
      (Math.random() - 0.5) * 3
    ),
    spin: new THREE.Vector3(3, 1.5, 4),
    age: 0,
  });
  movingBlock = null;

  playGameOver();
  registerScore(); // simpan rekor bila lebih tinggi + isi layar game over

  reviveBtn.style.display = reviveUsed ? "none" : "";
  reviveBtn.textContent = "LANJUT ▶ TONTON IKLAN";
  overlayEl.classList.remove("hidden");

  // Muat iklan di belakang layar sekarang, supaya saat pemain menekan
  // tombol "LANJUT" iklannya sudah siap (mengurangi waktu tunggu).
  prepareRewarded().catch(() => {});
}

/* ==================================================================
   13a. SIMPAN & BANDINGKAN REKOR SAAT GAME OVER
   ================================================================== */
function registerScore() {
  const previousHigh = highScore;

  // Rekor hanya sah bila skor lebih besar dari rekor sebelumnya
  isNewRecord = score > previousHigh && score > 0;

  if (isNewRecord) {
    highScore = score;
    saveHighScore(highScore); // tulis ke localStorage
    playNewRecord(); // fanfare khusus
  }

  finalScoreEl.textContent = String(score);
  finalHighScoreEl.textContent = String(highScore);

  // badge emas hanya muncul saat memecahkan rekor
  newRecordEl.classList.toggle("hidden", !isNewRecord);

  updateHighScoreUI();
}

/* ==================================================================
   13b. REVIVE SETELAH REWARDED VIDEO (monetisasi IAA)
   ================================================================== */
async function reviveAfterAd() {
  // klik ganda / klik saat iklan masih berjalan tidak boleh memicu 2x show
  if (!isGameOver || reviveUsed || reviveBusy) return;

  reviveBusy = true;
  reviveBtn.disabled = true;
  reviveBtn.textContent = "MEMUAT IKLAN…";

  // showRewarded() hanya mengembalikan rewarded:true jika iklan selesai
  // ditonton (event Rewarded / promise show sukses), bukan saat diklik
  const result = await showRewarded();

  reviveBusy = false;
  reviveBtn.disabled = false;
  reviveBtn.textContent = "LANJUT ▶ TONTON IKLAN";

  if (!result.rewarded) {
    console.warn("[game] revive tidak diberikan:", {
      reason: result.reason,
      error: result.error,
    });
    reviveBtn.textContent =
      result.reason === "no-consent"
        ? "IKLAN TIDAK TERSEDIA (PERSETUJUAN)"
        : result.reason === "busy"
        ? "TUNGGU IKLAN SELESAI"
        : "IKLAN BELUM SIAP, COBA LAGI";
    return;
  }

  // reward sah -> lanjutkan permainan pada level yang sama
  reviveUsed = true;
  isGameOver = false;
  overlayEl.classList.add("hidden");
  hintEl.classList.add("hidden");

  spawnMovingBlock();
}

/* ==================================================================
   14. POTONGAN JATUH (DEBRIS)
   ================================================================== */
function spawnDebris(axis, cutSize, otherSize, centerX, centerZ, y, color) {
  const sizeX = axis === "x" ? cutSize : otherSize;
  const sizeZ = axis === "z" ? cutSize : otherSize;

  const geometry = new THREE.BoxGeometry(sizeX, CFG.blockHeight, sizeZ);
  const material = new THREE.MeshStandardMaterial({
    color: color.clone(),
    roughness: 0.4,
    metalness: 0.1,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(centerX, y, centerZ);
  mesh.castShadow = true;
  scene.add(mesh);

  debris.push({
    mesh,
    velocity: new THREE.Vector3(
      (Math.random() - 0.5) * 2.5,
      2.5,
      (Math.random() - 0.5) * 2.5
    ),
    spin: new THREE.Vector3(
      (Math.random() - 0.5) * 6,
      (Math.random() - 0.5) * 6,
      (Math.random() - 0.5) * 6
    ),
    age: 0,
  });
}

function updateDebris(dt) {
  for (let i = debris.length - 1; i >= 0; i--) {
    const item = debris[i];
    item.age += dt;
    item.velocity.y -= CFG.gravity * dt;
    item.mesh.position.addScaledVector(item.velocity, dt);
    item.mesh.rotation.x += item.spin.x * dt;
    item.mesh.rotation.y += item.spin.y * dt;
    item.mesh.rotation.z += item.spin.z * dt;

    if (item.age > 3.5 || item.mesh.position.y < -30) {
      disposeMesh(item.mesh);
      debris.splice(i, 1);
    }
  }
}

/* ==================================================================
   15. FRAMING KAMERA OTOMATIS (PORTRAIT & LANDSCAPE)
   ------------------------------------------------------------------
   Masalah yang diselesaikan:
   1) Jarak kamera dulu angka tetap. Di HP portrait (aspect ~0.46)
      sudut pandang HORIZONTAL mengecil, sehingga balok tampak
      zoom-in/raksasa. Solusi: jarak dihitung dari fov + aspect agar
      LEBAR dan TINGGI dunia yang diinginkan tetap masuk layar.
   2) Menara makin tinggi -> titik pandang ikut naik, jarak tetap,
      supaya ujung menara tidak keluar dari frame.
   ================================================================== */

// Hitung jarak kamera ideal. Dipanggil saat init dan setiap resize.
function applyCameraLayout() {
  const aspect = window.innerWidth / window.innerHeight;

  const vFov = THREE.MathUtils.degToRad(camera.fov); // fov vertikal (radian)
  const hFov = 2 * Math.atan(Math.tan(vFov / 2) * aspect); // fov horizontal

  // jarak minimum agar tinggi targetHeight terlihat penuh
  const distanceForHeight = (CFG.camera.targetHeight / 2) / Math.tan(vFov / 2);
  // jarak minimum agar lebar targetWidth terlihat penuh
  const distanceForWidth = (CFG.camera.targetWidth / 2) / Math.tan(hFov / 2);

  // pakai yang paling jauh (syarat paling ketat), lalu beri batas aman
  camDistance = THREE.MathUtils.clamp(
    Math.max(distanceForHeight, distanceForWidth),
    CFG.camera.minDistance,
    CFG.camera.maxDistance
  );
}

// Tempatkan kamera persis pada jarak terhitung, tanpa animasi (dipakai restart)
function snapCameraToTarget() {
  camera.position.set(
    lookTarget.x + CFG.camera.dir.x * camDistance,
    lookTarget.y + CFG.camera.dir.y * camDistance,
    lookTarget.z + CFG.camera.dir.z * camDistance
  );
  camera.lookAt(lookTarget);
}

function updateCamera(dt) {
  if (!blocks.length) return;

  const topY = blocks[blocks.length - 1].position.y;
  // titik pandang naik mengikuti menara; minimal 1.2 agar dasar tetap terlihat
  const focusY = Math.max(1.2, topY * 0.8);
  const smooth = Math.min(1, dt * 2.5);

  lookTarget.y += (focusY - lookTarget.y) * smooth;

  // X/Z langsung mengikuti titik pandang (tidak di-smooth) agar tidak
  // "melayang" ketika layar di-resize; hanya Y yang dianimasikan.
  camera.position.x = lookTarget.x + CFG.camera.dir.x * camDistance;
  camera.position.z = lookTarget.z + CFG.camera.dir.z * camDistance;

  const desiredY = lookTarget.y + CFG.camera.dir.y * camDistance;
  camera.position.y += (desiredY - camera.position.y) * smooth;

  camera.lookAt(lookTarget);
}

/* ==================================================================
   16. UMPAN BALIK "PERFECT"
   ================================================================== */
function showPerfect() {
  perfectEl.classList.add("show");
  perfectTimer = 0.75;
}

function updatePerfect(dt) {
  if (perfectTimer <= 0) return;
  perfectTimer -= dt;
  if (perfectTimer <= 0) perfectEl.classList.remove("show");
}

/* ==================================================================
   17. RESTART
   ================================================================== */
function restart() {
  // bersihkan balok & potongan lama
  [...blocks, ...debris].forEach((item) => disposeMesh(item.mesh || item));
  if (movingBlock) disposeMesh(movingBlock);
  clearParticles();

  blocks = [];
  debris = [];
  movingBlock = null;
  score = 0;
  speed = CFG.baseSpeed;
  isGameOver = false;
  perfectTimer = 0;
  lastColorIndex = -1;

  scoreEl.textContent = "0";
  overlayEl.classList.add("hidden");
  perfectEl.classList.remove("show");
  newRecordEl.classList.add("hidden");
  hintEl.classList.remove("hidden");
  isNewRecord = false;
  reviveUsed = false;
  reviveBtn.disabled = false;
  reviveBtn.style.display = "";
  reviveBtn.textContent = "LANJUT ▶ TONTON IKLAN";

  // balok dasar statis (warna pertama palet)
  const base = createBlock(
    CFG.baseSize,
    CFG.baseSize,
    new THREE.Vector3(0, 0, 0),
    0
  );
  lastColorIndex = 0;
  scene.add(base);
  blocks.push(base);

  // reset kamera: hitung ulang jarak sesuai rasio layar, lalu snap
  applyCameraLayout();
  lookTarget.set(0, 1.2, 0);
  snapCameraToTarget();

  updateHighScoreUI();
  spawnMovingBlock();
}

/* ==================================================================
   18. GAME LOOP
   ================================================================== */
function animate() {
  requestAnimationFrame(animate);

  const dt = Math.min(clock.getDelta(), 0.05);

  updateMovingBlock(dt);
  updateDebris(dt);
  updateParticles(dt);
  updateCamera(dt);
  updatePerfect(dt);

  renderer.render(scene, camera);
}

/* ==================================================================
   19. MULAI
   ================================================================== */
init();

// Consent (UMP) + inisialisasi AdMob. Di browser ini hanya no-op.
initAds();
