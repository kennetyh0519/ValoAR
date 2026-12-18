import {
  CROSSHAIR_PRESETS,
  defaultCrosshairConfig,
  parseCrosshairInput,
  exportValorantCode,
  drawCrosshair,
} from './crosshair.js';
import { MotionDetector } from './motion.js';
import { PoseHitboxEngine } from './pose.js';
import { WEAPONS, WeaponController } from './weapons.js';
import { SoundEngine } from './audio.js';

// ---- DOM References ----
const videoEl = document.getElementById('camera-video');
const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const moveVignette = document.getElementById('move-vignette');

const crosshairCanvas = document.getElementById('crosshair-canvas');
const crosshairCustomImg = document.getElementById('crosshair-custom-img');
const hitmarkerEl = document.getElementById('hitmarker');

const weaponStage = document.getElementById('weapon-stage');
const weaponBob = document.getElementById('weapon-bob');
const weaponRecoil = document.getElementById('weapon-recoil');
const weaponSvgHost = document.getElementById('weapon-svg-host');
const muzzleFlash = document.getElementById('muzzle-flash');

const btnMode = document.getElementById('btn-mode');
const modeLabel = document.getElementById('mode-label');
const btnHand = document.getElementById('btn-hand');
const handLabel = document.getElementById('hand-label');
const btnHitbox = document.getElementById('btn-hitbox');
const btnFlipCam = document.getElementById('btn-flip-cam');
const btnCrosshair = document.getElementById('btn-crosshair');
const btnSensor = document.getElementById('btn-sensor');

const hpFill = document.getElementById('hp-fill');
const shieldFill = document.getElementById('shield-fill');
const hpText = document.getElementById('hp-text');
const killCounter = document.getElementById('kill-counter');
const targetName = document.getElementById('target-name');
const dmgHeadVal = document.getElementById('dmg-head-val');
const dmgBodyVal = document.getElementById('dmg-body-val');
const dmgLegsVal = document.getElementById('dmg-legs-val');

const motionBadge = document.getElementById('motion-badge');
const motionSource = document.getElementById('motion-source');
const motionGraph = document.getElementById('motion-graph');
const motionValue = document.getElementById('motion-value');
const btnSimMove = document.getElementById('btn-sim-move');

const statHead = document.getElementById('stat-head');
const statBody = document.getElementById('stat-body');
const statLegs = document.getElementById('stat-legs');
const statMiss = document.getElementById('stat-miss');

const killBanner = document.getElementById('kill-banner');
const kbIcon = document.getElementById('kb-icon');
const kbText = document.getElementById('kb-text');
const statusToast = document.getElementById('status-toast');

const ammoCur = document.getElementById('ammo-cur');
const ammoMax = document.getElementById('ammo-max');
const reloadFill = document.getElementById('reload-fill');
const weaponActiveName = document.getElementById('weapon-active-name');
const btnFire = document.getElementById('btn-fire');
const btnReload = document.getElementById('btn-reload');
const weaponPills = document.querySelectorAll('.weapon-pill');

const startOverlay = document.getElementById('start-overlay');
const btnStartCamera = document.getElementById('btn-start-camera');
const btnStartSim = document.getElementById('btn-start-sim');

// Crosshair Modal elements
const modalCrosshair = document.getElementById('modal-crosshair');
const chPreviewCanvas = document.getElementById('ch-preview-canvas');
const chPreviewImg = document.getElementById('ch-preview-img');
const chPresetsHost = document.getElementById('ch-presets');
const chCodeInput = document.getElementById('ch-code-input');
const chImportMsg = document.getElementById('ch-import-msg');
const btnImportCode = document.getElementById('btn-import-code');
const btnExportCode = document.getElementById('btn-export-code');
const chFileInput = document.getElementById('ch-file-input');
const btnClearImg = document.getElementById('btn-clear-img');
const chColor = document.getElementById('ch-color');
const chLen = document.getElementById('ch-len');
const chThick = document.getElementById('ch-thick');
const chOffset = document.getElementById('ch-offset');
const chDot = document.getElementById('ch-dot');
const chOutline = document.getElementById('ch-outline');
const chMoveErr = document.getElementById('ch-move-err');
const valLen = document.getElementById('val-len');
const valThick = document.getElementById('val-thick');
const valOffset = document.getElementById('val-offset');
const valDot = document.getElementById('val-dot');

// Sensor Modal elements
const modalSensor = document.getElementById('modal-sensor');
const sensorImuStatus = document.getElementById('sensor-imu-status');
const sensorFlowStatus = document.getElementById('sensor-flow-status');
const sensorLiveVal = document.getElementById('sensor-live-val');
const btnReqImu = document.getElementById('btn-req-imu');
const btnCalibrate = document.getElementById('btn-calibrate');
const sensorSensitivity = document.getElementById('sensor-sensitivity');
const sensorThreshold = document.getElementById('sensor-threshold');
const sensorUseFlow = document.getElementById('sensor-use-flow');
const simBotOnCam = document.getElementById('sim-bot-on-cam');
const valSens = document.getElementById('val-sens');
const valThresh = document.getElementById('val-thresh');

// ---- Core Systems ----
const sound = new SoundEngine();
const motion = new MotionDetector();
const poseEngine = new PoseHitboxEngine();
const weapons = new WeaponController();

// ---- Game State ----
const state = {
  mode: 'sim', // 'camera' | 'sim'
  facingMode: 'environment', // 'environment' | 'user'
  cameraStream: null,
  showHitboxes: true,
  overlayBotOnCam: false,
  crosshair: loadSavedCrosshair(),
  isFiringHeld: false,
  targetHp: 100,
  targetShield: 50,
  kills: 0,
  streak: 0,
  stats: { head: 0, body: 0, legs: 0, miss: 0 },
  effects: {
    tracers: [],
    impacts: [],
    floatTexts: [],
  },
  bobPhase: 0,
  hitmarkerTimer: 0,
  killBannerTimer: 0,
  muzzleTimer: 0,
  toastTimer: 0,
  activeTargets: [],
  hoveredZone: null,
};

// ---- Helpers ----
function loadSavedCrosshair() {
  try {
    const raw = localStorage.getItem('valo_ar_crosshair');
    if (raw) return { ...defaultCrosshairConfig(), ...JSON.parse(raw) };
  } catch {
    // ignore
  }
  return defaultCrosshairConfig();
}

function saveCrosshair() {
  try {
    localStorage.setItem('valo_ar_crosshair', JSON.stringify(state.crosshair));
  } catch {
    // ignore storage quota errors on huge images
  }
}

function showToast(msg, durationMs = 3000) {
  statusToast.textContent = msg;
  statusToast.classList.remove('hidden');
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => {
    statusToast.classList.add('hidden');
  }, durationMs);
}

// ---- Canvas Sizing ----
function resizeCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// ---- Camera Management ----
async function startCamera() {
  stopCamera();
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    showToast('此瀏覽器不支援相機存取 (需 HTTPS 或 localhost)', 4200);
    setMode('sim');
    return false;
  }

  try {
    showToast('正在啟動相機...', 2500);
    const stream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: { ideal: state.facingMode },
        width: { ideal: 1280 },
        height: { ideal: 720 },
      },
      audio: false,
    });

    state.cameraStream = stream;
    videoEl.srcObject = stream;
    videoEl.classList.toggle('mirror', state.facingMode === 'user');
    await videoEl.play();

    btnFlipCam.classList.remove('hidden');
    // Load AI pose detector in background
    poseEngine.initMediaPipe((msg) => showToast(msg, 3400));
    return true;
  } catch (err) {
    console.warn('Camera error:', err);
    showToast('相機啟動失敗 (請確認權限與 HTTPS)，切換至模擬靶場', 4500);
    setMode('sim');
    return false;
  }
}

function stopCamera() {
  if (state.cameraStream) {
    state.cameraStream.getTracks().forEach((t) => t.stop());
    state.cameraStream = null;
  }
  videoEl.srcObject = null;
  btnFlipCam.classList.add('hidden');
}

async function setMode(newMode) {
  state.mode = newMode;
  if (newMode === 'camera') {
    modeLabel.textContent = '真實相機';
    btnMode.classList.add('active');
    targetName.textContent = 'CAMERA AI // 人形判定';
    videoEl.style.display = 'block';
    await startCamera();
  } else {
    stopCamera();
    modeLabel.textContent = '模擬靶場';
    btnMode.classList.add('active');
    targetName.textContent = 'RANGE BOT // 150 HP';
    videoEl.style.display = 'none';
    poseEngine.camPanX = 0;
    poseEngine.camPanY = 0;
    showToast('模擬靶場模式：滑鼠/手指拖曳瞄準，WASD 或按鈕可測試移動偏移', 3600);
  }
}

// ---- Weapon & Hand UI ----
function syncWeaponUI() {
  const w = weapons.weapon;
  weaponSvgHost.innerHTML = w.svg;
  ammoMax.textContent = String(w.magSize);
  ammoCur.textContent = String(weapons.ammo);
  weaponActiveName.textContent = `${w.name} // 靜止精準射擊`;
  dmgHeadVal.textContent = String(w.damage.head);
  dmgBodyVal.textContent = String(w.damage.body);
  dmgLegsVal.textContent = String(w.damage.legs);

  weaponPills.forEach((pill) => {
    pill.classList.toggle('active', pill.dataset.weapon === w.id);
  });

  syncHandUI();
}

function syncHandUI() {
  const isRight = weapons.hand === 'right';
  weaponStage.classList.toggle('hand-right', isRight);
  weaponStage.classList.toggle('hand-left', !isRight);
  handLabel.textContent = isRight ? '右手持槍' : '左手持槍';
}

function syncTargetHpUI() {
  const total = Math.max(0, state.targetHp + state.targetShield);
  hpText.textContent = String(total);
  hpFill.style.width = `${Math.max(0, Math.min(100, state.targetHp))}%`;
  shieldFill.style.width = `${Math.max(0, Math.min(100, (state.targetShield / 50) * 100))}%`;
  killCounter.textContent = `KILLS: ${state.kills}`;
}

function syncStatsUI() {
  statHead.textContent = String(state.stats.head);
  statBody.textContent = String(state.stats.body);
  statLegs.textContent = String(state.stats.legs);
  statMiss.textContent = String(state.stats.miss);
}

// ---- Crosshair Studio UI ----
function applyCrosshairConfig(spreadPx = 0) {
  const cfg = state.crosshair;
  if (cfg.customImageDataUrl) {
    crosshairCanvas.style.display = 'none';
    crosshairCustomImg.style.display = 'block';
    crosshairCustomImg.src = cfg.customImageDataUrl;
    const scale = cfg.innerMoveError ? 1 + Math.min(0.85, spreadPx / 45) : 1;
    crosshairCustomImg.style.transform = `scale(${scale.toFixed(2)})`;
  } else {
    crosshairCustomImg.style.display = 'none';
    crosshairCanvas.style.display = 'block';
    drawCrosshair(crosshairCanvas, cfg, spreadPx);
  }
}

function syncCrosshairModalControls() {
  const c = state.crosshair;
  chColor.value = c.color || '#00f5d4';
  chLen.value = c.innerLength;
  chThick.value = c.innerThickness;
  chOffset.value = c.innerOffset;
  chDot.value = c.dotEnabled ? c.dotSize : 0;
  chOutline.checked = !!c.outlineEnabled;
  chMoveErr.checked = !!c.innerMoveError;

  valLen.textContent = String(c.innerLength);
  valThick.textContent = String(c.innerThickness);
  valOffset.textContent = String(c.innerOffset);
  valDot.textContent = String(c.dotEnabled ? c.dotSize : 0);

  if (c.customImageDataUrl) {
    chPreviewCanvas.style.display = 'none';
    chPreviewImg.style.display = 'block';
    chPreviewImg.src = c.customImageDataUrl;
  } else {
    chPreviewImg.style.display = 'none';
    chPreviewCanvas.style.display = 'block';
    drawCrosshair(chPreviewCanvas, c, 0);
  }
}

function buildPresetButtons() {
  chPresetsHost.innerHTML = '';
  CROSSHAIR_PRESETS.forEach((p) => {
    const btn = document.createElement('button');
    btn.className = 'preset-btn';
    btn.textContent = p.name;
    btn.addEventListener('click', () => {
      state.crosshair = parseCrosshairInput(p.code);
      chCodeInput.value = p.code;
      chImportMsg.textContent = `已套用預設：${p.name}`;
      saveCrosshair();
      syncCrosshairModalControls();
      applyCrosshairConfig(0);
    });
    chPresetsHost.appendChild(btn);
  });
}

// ---- Shooting & Damage Logic ----
function performShot() {
  sound.unlock();
  const w = window.innerWidth;
  const h = window.innerHeight;
  const cx = w / 2;
  const cy = h / 2;

  const moveSpreadPx = motion.getMovementSpreadPx();
  const shot = weapons.fire(cx, cy, moveSpreadPx);
  if (!shot) return;

  if (shot.empty) {
    sound.playEmpty();
    weapons.startReload(() => sound.playReload());
    return;
  }

  sound.playShot(shot.weapon.id, shot.hadMoveError);

  // Trigger muzzle flash & weapon kick
  muzzleFlash.classList.add('active');
  state.muzzleTimer = 0.05;

  // Determine gun muzzle screen position (left or right hand)
  const muzzleX = weapons.hand === 'right' ? w * 0.72 : w * 0.28;
  const muzzleY = h * 0.76;

  // Bullet tracer visual
  state.effects.tracers.push({
    x1: muzzleX,
    y1: muzzleY,
    x2: shot.impactX,
    y2: shot.impactY,
    color: shot.hadMoveError ? '#ff6b4a' : '#ffeaa7',
    life: 0.12,
    maxLife: 0.12,
  });

  // Hit-test the ACTUAL bullet impact coordinates against Head / Body / Legs
  const hit = poseEngine.hitTest(shot.impactX, shot.impactY, state.activeTargets);

  if (hit) {
    const dmg = shot.weapon.damage[hit.zone];
    state.stats[hit.zone] += 1;

    // Apply damage to shield first (66% shield absorption like Valorant, simplified cleanly)
    let remaining = dmg;
    if (state.targetShield > 0) {
      const shieldAbsorb = Math.min(state.targetShield, Math.ceil(remaining * 0.66));
      state.targetShield -= shieldAbsorb;
      remaining -= shieldAbsorb;
    }
    state.targetHp = Math.max(0, state.targetHp - remaining);

    sound.playHit(hit.zone);
    if (hit.target.isSimulated) {
      poseEngine.triggerBotHit(hit.zone);
    }

    // Center Hitmarker
    hitmarkerEl.classList.remove('hidden');
    hitmarkerEl.classList.toggle('headshot', hit.zone === 'head');
    state.hitmarkerTimer = 0.16;

    // Impact spark & floating damage number
    const zoneColors = { head: '#ff4655', body: '#ffd166', legs: '#00f5d4' };
    const zoneLabels = { head: '爆頭 HEAD', body: '身體', legs: '腳部' };
    const color = zoneColors[hit.zone];

    state.effects.impacts.push({
      x: shot.impactX,
      y: shot.impactY,
      color,
      radius: hit.zone === 'head' ? 14 : 9,
      life: 0.26,
      maxLife: 0.26,
    });

    state.effects.floatTexts.push({
      x: shot.impactX,
      y: shot.impactY - 12,
      text: `${dmg} ${zoneLabels[hit.zone]}${shot.hadMoveError ? ' (偏移命中!)' : ''}`,
      color,
      big: hit.zone === 'head',
      life: 0.85,
      maxLife: 0.85,
    });

    // Check Kill (0 HP)
    if (state.targetHp <= 0) {
      state.kills += 1;
      state.streak += 1;
      sound.playKill(state.streak);

      kbIcon.textContent = hit.zone === 'head' ? '🎯' : '☠';
      kbText.textContent = hit.zone === 'head' ? `HEADSHOT // ${state.streak}K` : `ELIMINATED // ${state.streak}K`;
      killBanner.classList.remove('hidden');
      state.killBannerTimer = 1.45;

      if (hit.target.isSimulated) {
        poseEngine.triggerBotDeath();
      }
      // Reset target HP + Shield for next duel
      state.targetHp = 100;
      state.targetShield = 50;
    }

    syncTargetHpUI();
  } else {
    // Missed!
    state.stats.miss += 1;
    state.effects.impacts.push({
      x: shot.impactX,
      y: shot.impactY,
      color: shot.hadMoveError ? '#ff4655' : '#95a5a6',
      radius: 6,
      life: 0.35,
      maxLife: 0.35,
    });

    if (shot.hadMoveError) {
      state.effects.floatTexts.push({
        x: shot.impactX,
        y: shot.impactY - 10,
        text: '移動彈道偏移!',
        color: '#ff6b78',
        big: false,
        life: 0.72,
        maxLife: 0.72,
      });
    }
  }

  syncStatsUI();
  ammoCur.textContent = String(weapons.ammo);
  ammoCur.classList.toggle('low', weapons.ammo <= Math.ceil(weapons.weapon.magSize * 0.25));

  // Auto-reload when mag reaches 0
  if (weapons.ammo === 0) {
    setTimeout(() => {
      if (weapons.ammo === 0 && !weapons.reloading) {
        weapons.startReload(() => sound.playReload());
      }
    }, 220);
  }
}

// ---- Pointer / Touch Controls for Aiming in Practice Range ----
let isDraggingAim = false;
let lastPointerX = 0;
let lastPointerY = 0;

canvas.addEventListener('pointerdown', (e) => {
  if (!startOverlay.classList.contains('hidden')) return;
  sound.unlock();
  if (state.mode === 'sim') {
    isDraggingAim = true;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    // Left click on desktop also fires if stationary click, or let button fire
    if (e.pointerType === 'mouse' && e.button === 0) {
      state.isFiringHeld = true;
      performShot();
    }
  } else {
    // In camera mode, tapping canvas also fires conveniently
    state.isFiringHeld = true;
    performShot();
  }
});

window.addEventListener('pointermove', (e) => {
  if (state.mode !== 'sim') return;
  if (!startOverlay.classList.contains('hidden')) return;
  if (!modalCrosshair.classList.contains('hidden') || !modalSensor.classList.contains('hidden')) return;

  if (e.pointerType === 'mouse' && !isDraggingAim) {
    // Smooth FPS-like aim pan with mouse position relative to screen center
    const nx = (e.clientX / window.innerWidth - 0.5) * 2;
    const ny = (e.clientY / window.innerHeight - 0.5) * 2;
    poseEngine.camPanX = nx * 240;
    poseEngine.camPanY = ny * 150;
  } else if (isDraggingAim) {
    const dx = e.clientX - lastPointerX;
    const dy = e.clientY - lastPointerY;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    poseEngine.camPanX = Math.max(-280, Math.min(280, poseEngine.camPanX - dx * 1.1));
    poseEngine.camPanY = Math.max(-180, Math.min(180, poseEngine.camPanY - dy * 1.1));
  }
});

window.addEventListener('pointerup', () => {
  isDraggingAim = false;
  state.isFiringHeld = false;
  btnFire.classList.remove('firing');
});

// Fire Button (Touch + Mouse Hold for Auto Spray)
btnFire.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  e.stopPropagation();
  btnFire.classList.add('firing');
  state.isFiringHeld = true;
  performShot();
});

btnFire.addEventListener('pointerup', (e) => {
  e.preventDefault();
  btnFire.classList.remove('firing');
  state.isFiringHeld = false;
});

btnFire.addEventListener('pointercancel', () => {
  btnFire.classList.remove('firing');
  state.isFiringHeld = false;
});

btnReload.addEventListener('click', () => {
  sound.unlock();
  weapons.startReload(() => sound.playReload());
});

// Keyboard shortcuts for desktop testing
window.addEventListener('keydown', (e) => {
  if (document.activeElement && ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;
  if (e.code === 'Space') {
    e.preventDefault();
    if (!e.repeat) {
      state.isFiringHeld = true;
      performShot();
    }
  } else if (e.code === 'KeyR') {
    weapons.startReload(() => sound.playReload());
  } else if (e.code === 'KeyH') {
    weapons.toggleHand();
    syncHandUI();
  } else if (e.code === 'Digit1') {
    weapons.selectWeapon('vandal');
    syncWeaponUI();
  } else if (e.code === 'Digit2') {
    weapons.selectWeapon('phantom');
    syncWeaponUI();
  } else if (e.code === 'Digit3') {
    weapons.selectWeapon('sheriff');
    syncWeaponUI();
  }
});

window.addEventListener('keyup', (e) => {
  if (e.code === 'Space') {
    state.isFiringHeld = false;
  }
});

// ---- Top & Bottom HUD Event Listeners ----
btnMode.addEventListener('click', () => {
  sound.unlock();
  setMode(state.mode === 'camera' ? 'sim' : 'camera');
});

btnHand.addEventListener('click', () => {
  weapons.toggleHand();
  syncHandUI();
  showToast(`已切換為${weapons.hand === 'right' ? '右手' : '左手'}持槍`, 1600);
});

btnHitbox.addEventListener('click', () => {
  state.showHitboxes = !state.showHitboxes;
  btnHitbox.classList.toggle('active', state.showHitboxes);
  btnHitbox.querySelector('span').textContent = state.showHitboxes ? '判定框: 開' : '判定框: 關';
});

btnFlipCam.addEventListener('click', () => {
  state.facingMode = state.facingMode === 'environment' ? 'user' : 'environment';
  startCamera();
});

btnSimMove.addEventListener('click', () => {
  motion.simActive = !motion.simActive;
  btnSimMove.classList.toggle('active', motion.simActive);
  btnSimMove.textContent = motion.simActive ? '模擬移動: 開' : '模擬移動: 關';
});

weaponPills.forEach((pill) => {
  pill.addEventListener('click', () => {
    sound.unlock();
    weapons.selectWeapon(pill.dataset.weapon);
    syncWeaponUI();
  });
});

// Start Overlay Buttons
btnStartCamera.addEventListener('click', async () => {
  sound.unlock();
  await motion.requestPermission();
  startOverlay.classList.add('hidden');
  await setMode('camera');
});

btnStartSim.addEventListener('click', async () => {
  sound.unlock();
  motion.requestPermission(); // non-blocking attempt
  startOverlay.classList.add('hidden');
  await setMode('sim');
});

// ---- Modal Management ----
function openModal(el) {
  el.classList.remove('hidden');
}

function closeModal(el) {
  el.classList.add('hidden');
}

document.querySelectorAll('.modal-close').forEach((btn) => {
  btn.addEventListener('click', () => {
    const target = document.getElementById(btn.dataset.close);
    if (target) closeModal(target);
  });
});

document.querySelectorAll('.modal-backdrop').forEach((bg) => {
  bg.addEventListener('click', () => {
    closeModal(bg.parentElement);
  });
});

btnCrosshair.addEventListener('click', () => {
  chCodeInput.value = exportValorantCode(state.crosshair);
  chImportMsg.textContent = '';
  syncCrosshairModalControls();
  openModal(modalCrosshair);
});

btnSensor.addEventListener('click', () => {
  openModal(modalSensor);
});

// Crosshair Import / Export / Customize Events
btnImportCode.addEventListener('click', () => {
  try {
    state.crosshair = parseCrosshairInput(chCodeInput.value);
    saveCrosshair();
    syncCrosshairModalControls();
    applyCrosshairConfig(0);
    chImportMsg.style.color = '#00f5d4';
    chImportMsg.textContent = '✓ 準星代碼匯入成功！';
  } catch (err) {
    chImportMsg.style.color = '#ff4655';
    chImportMsg.textContent = `✕ ${err.message}`;
  }
});

btnExportCode.addEventListener('click', async () => {
  const code = exportValorantCode(state.crosshair);
  chCodeInput.value = code;
  try {
    await navigator.clipboard.writeText(code);
    chImportMsg.style.color = '#00f5d4';
    chImportMsg.textContent = '✓ 已複製特戰英豪準星代碼至剪貼簿！';
  } catch {
    chImportMsg.textContent = '已產生代碼於上方文字框，請手動複製';
  }
});

chFileInput.addEventListener('change', (e) => {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    state.crosshair.customImageDataUrl = reader.result;
    saveCrosshair();
    syncCrosshairModalControls();
    applyCrosshairConfig(0);
    chImportMsg.style.color = '#00f5d4';
    chImportMsg.textContent = `✓ 已匯入自訂準星圖片：${file.name}`;
  };
  reader.readAsDataURL(file);
});

btnClearImg.addEventListener('click', () => {
  state.crosshair.customImageDataUrl = null;
  saveCrosshair();
  syncCrosshairModalControls();
  applyCrosshairConfig(0);
  chImportMsg.textContent = '已切回向量準星';
});

function onCrosshairSliderChange() {
  state.crosshair.customImageDataUrl = null;
  state.crosshair.color = chColor.value;
  state.crosshair.innerLength = Number(chLen.value);
  state.crosshair.innerEnabled = state.crosshair.innerLength > 0;
  state.crosshair.innerThickness = Number(chThick.value);
  state.crosshair.innerOffset = Number(chOffset.value);
  const dotVal = Number(chDot.value);
  state.crosshair.dotEnabled = dotVal > 0;
  state.crosshair.dotSize = Math.max(1, dotVal);
  state.crosshair.outlineEnabled = chOutline.checked;
  state.crosshair.innerMoveError = chMoveErr.checked;
  state.crosshair.outerMoveError = chMoveErr.checked;

  chCodeInput.value = exportValorantCode(state.crosshair);
  saveCrosshair();
  syncCrosshairModalControls();
  applyCrosshairConfig(0);
}

[chColor, chLen, chThick, chOffset, chDot, chOutline, chMoveErr].forEach((el) => {
  el.addEventListener('input', onCrosshairSliderChange);
});

// Sensor Modal Events
btnReqImu.addEventListener('click', async () => {
  const ok = await motion.requestPermission();
  sensorImuStatus.textContent = motion.imuStatus;
  showToast(ok ? '已啟用手機位移感測器！' : motion.imuStatus, 2800);
});

btnCalibrate.addEventListener('click', () => {
  motion.calibrate();
  showToast('已完成靜止歸零校準', 1800);
});

sensorSensitivity.addEventListener('input', () => {
  motion.sensitivity = Number(sensorSensitivity.value);
  valSens.textContent = motion.sensitivity.toFixed(1);
});

sensorThreshold.addEventListener('input', () => {
  motion.threshold = Number(sensorThreshold.value);
  valThresh.textContent = motion.threshold.toFixed(2);
});

sensorUseFlow.addEventListener('change', () => {
  motion.useOpticalFlow = sensorUseFlow.checked;
  sensorFlowStatus.textContent = motion.useOpticalFlow ? '啟用中' : '已關閉';
});

simBotOnCam.addEventListener('change', () => {
  state.overlayBotOnCam = simBotOnCam.checked;
});

// ---- Main Render & Simulation Loop ----
let lastTs = performance.now();

function tick(now) {
  const dt = Math.min(0.05, (now - lastTs) / 1000);
  lastTs = now;

  const w = window.innerWidth;
  const h = window.innerHeight;
  const cx = w / 2;
  const cy = h / 2;

  // 1. Update Motion Detector & Weapons
  motion.update(dt, videoEl, state.mode === 'camera');
  weapons.update(dt);

  // Automatic fire while holding trigger
  if (state.isFiringHeld && weapons.weapon.auto) {
    performShot();
  }

  // Reload bar & animation
  weaponRecoil.classList.toggle('reloading', weapons.reloading);
  reloadFill.style.width = weapons.reloading ? `${Math.min(100, weapons.reloadProgress * 100)}%` : '0%';
  if (!weapons.reloading) {
    ammoCur.textContent = String(weapons.ammo);
  }

  // Weapon bobbing (sways strongly when moving!) & recoil kick
  const bobSpeed = motion.isMoving ? 11.5 : 2.1;
  const bobAmp = motion.isMoving ? 14 * Math.min(1.2, motion.level) : 2.2;
  state.bobPhase += dt * bobSpeed;
  const bx = Math.cos(state.bobPhase) * bobAmp;
  const by = Math.abs(Math.sin(state.bobPhase)) * bobAmp * 0.75;
  const flipSign = weapons.hand === 'left' ? -1 : 1;
  weaponBob.style.transform = `scaleX(${flipSign}) translate3d(${bx.toFixed(1)}px, ${by.toFixed(1)}px, 0)`;

  if (!weapons.reloading) {
    const kickY = weapons.recoilVisual * weapons.weapon.kickY;
    const kickRot = weapons.recoilVisual * weapons.weapon.kickRot;
    weaponRecoil.style.transform = `translate3d(${(kickY * 0.35).toFixed(1)}px, ${kickY.toFixed(1)}px, 0) rotate(${kickRot.toFixed(1)}deg)`;
  }

  // Timers
  if (state.muzzleTimer > 0) {
    state.muzzleTimer -= dt;
    if (state.muzzleTimer <= 0) muzzleFlash.classList.remove('active');
  }
  if (state.hitmarkerTimer > 0) {
    state.hitmarkerTimer -= dt;
    if (state.hitmarkerTimer <= 0) hitmarkerEl.classList.add('hidden');
  }
  if (state.killBannerTimer > 0) {
    state.killBannerTimer -= dt;
    if (state.killBannerTimer <= 0) killBanner.classList.add('hidden');
  }

  // 2. Clear & Render World / Targets
  ctx.clearRect(0, 0, w, h);
  const targets = [];

  if (state.mode === 'sim') {
    poseEngine.renderRangeBackground(ctx, w, h);
    const botTarget = poseEngine.updateBot(dt, w, h, true);
    if (botTarget) {
      poseEngine.renderSimulatedBot(ctx, botTarget);
      targets.push(botTarget);
    }
  } else {
    // Live Camera Mode
    const camTargets = poseEngine.detectFromVideo(
      videoEl,
      w,
      h,
      state.facingMode === 'user'
    );
    targets.push(...camTargets);

    if (state.overlayBotOnCam) {
      const botTarget = poseEngine.updateBot(dt, w, h, true);
      if (botTarget) {
        poseEngine.renderSimulatedBot(ctx, botTarget);
        targets.push(botTarget);
      }
    }
  }

  state.activeTargets = targets;

  // Check if center crosshair is currently hovering over Head / Body / Legs
  const hover = poseEngine.hitTest(cx, cy, targets);
  state.hoveredZone = hover ? hover.zone : null;

  // Render Hitbox Overlay if enabled
  if (state.showHitboxes && targets.length > 0) {
    poseEngine.renderHitboxes(ctx, targets, state.hoveredZone);
  }

  // Render subtle spread radius preview on canvas when moving so player feels inaccuracy immediately
  const moveSpreadPx = motion.getMovementSpreadPx();
  if (moveSpreadPx > 1) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 70, 85, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(cx, cy, moveSpreadPx, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 70, 85, 0.85)';
    ctx.font = '800 11px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('移動中！開槍將彈道偏移', cx, cy + moveSpreadPx + 16);
    ctx.restore();
  }

  // 3. Render Bullet Tracers, Impacts & Floating Damage Numbers
  renderEffects(dt);

  // 4. Update Dynamic Crosshair Expansion (Movement Error + Spray)
  const dynamicCrosshairSpread =
    (moveSpreadPx > 0 ? Math.min(48, moveSpreadPx * 0.36) : 0) +
    weapons.sprayCount * 2.2;
  applyCrosshairConfig(dynamicCrosshairSpread);

  // 5. Update Motion Telemetry UI & Vignette
  motion.renderGraph(motionGraph);
  motionValue.textContent = `位移: ${motion.level.toFixed(2)}`;
  if (motion.isMoving) {
    motionBadge.textContent = '移動偏移!';
    motionBadge.className = 'badge-moving';
    moveVignette.style.opacity = String(Math.min(0.9, (motion.level - motion.threshold) * 1.4));
  } else {
    motionBadge.textContent = '靜止精準';
    motionBadge.className = 'badge-still';
    moveVignette.style.opacity = '0';
  }

  motionSource.textContent = motion.simActive || motion.simKeys.size > 0
    ? '模擬移動'
    : motion.imuActive
      ? 'IMU+視覺'
      : state.mode === 'camera'
        ? '視覺位移'
        : '待機';

  // Update sensor modal live readout if open
  if (!modalSensor.classList.contains('hidden')) {
    sensorImuStatus.textContent = motion.imuStatus;
    sensorLiveVal.textContent = `${motion.level.toFixed(2)} ${motion.isMoving ? '(移動偏移中)' : '(靜止精準)'}`;
  }

  requestAnimationFrame(tick);
}

function renderEffects(dt) {
  // Tracers
  for (let i = state.effects.tracers.length - 1; i >= 0; i--) {
    const tr = state.effects.tracers[i];
    tr.life -= dt;
    if (tr.life <= 0) {
      state.effects.tracers.splice(i, 1);
      continue;
    }
    const alpha = tr.life / tr.maxLife;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = tr.color;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(tr.x1, tr.y1);
    ctx.lineTo(tr.x2, tr.y2);
    ctx.stroke();
    ctx.restore();
  }

  // Impacts
  for (let i = state.effects.impacts.length - 1; i >= 0; i--) {
    const imp = state.effects.impacts[i];
    imp.life -= dt;
    if (imp.life <= 0) {
      state.effects.impacts.splice(i, 1);
      continue;
    }
    const alpha = imp.life / imp.maxLife;
    const grow = 1 + (1 - alpha) * 0.7;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = imp.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(imp.x, imp.y, imp.radius * grow, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(imp.x, imp.y, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Floating Damage / Deviation Labels
  for (let i = state.effects.floatTexts.length - 1; i >= 0; i--) {
    const ft = state.effects.floatTexts[i];
    ft.life -= dt;
    ft.y -= dt * 36;
    if (ft.life <= 0) {
      state.effects.floatTexts.splice(i, 1);
      continue;
    }
    const alpha = Math.min(1, (ft.life / ft.maxLife) * 1.5);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = ft.big ? '900 18px "Segoe UI", sans-serif' : '800 13px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.85)';
    ctx.strokeText(ft.text, ft.x, ft.y);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }
}

// ---- Boot ----
buildPresetButtons();
syncWeaponUI();
syncTargetHpUI();
syncStatsUI();
applyCrosshairConfig(0);
requestAnimationFrame(tick);
