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
import {
  getFirebaseConfig,
  saveFirebaseConfig,
  clearFirebaseConfig,
  parseFirebaseConfigInput,
} from './firebase-config.js';
import { MultiplayerManager, SHIRT_COLORS } from './multiplayer.js';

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
const btnStartPvp = document.getElementById('btn-start-pvp');
const btnStartCamera = document.getElementById('btn-start-camera');
const btnStartSim = document.getElementById('btn-start-sim');

// PvP HUD & Overlays
const btnPvp = document.getElementById('btn-pvp');
const pvpBtnLabel = document.getElementById('pvp-btn-label');
const targetHud = document.getElementById('target-hud');
const pvpScoreboard = document.getElementById('pvp-scoreboard');
const sbLeftLabel = document.getElementById('sb-left-label');
const sbLeftScore = document.getElementById('sb-left-score');
const sbRightLabel = document.getElementById('sb-right-label');
const sbRightScore = document.getElementById('sb-right-score');
const sbRoundText = document.getElementById('sb-round-text');
const sbTargetText = document.getElementById('sb-target-text');
const combatStats = document.getElementById('combat-stats');

const selfVitals = document.getElementById('self-vitals');
const selfHpNum = document.getElementById('self-hp-num');
const selfHpFill = document.getElementById('self-hp-fill');
const selfShieldNum = document.getElementById('self-shield-num');

const killFeedEl = document.getElementById('kill-feed');
const pvpTargetsBar = document.getElementById('pvp-targets-bar');
const pvpTargetsList = document.getElementById('pvp-targets-list');
const btnAutoLock = document.getElementById('btn-auto-lock');

const damageFlash = document.getElementById('damage-flash');
const damageAlert = document.getElementById('damage-alert');
const damageAlertZone = document.getElementById('damage-alert-zone');
const damageAlertDetail = document.getElementById('damage-alert-detail');

const deadOverlay = document.getElementById('dead-overlay');
const deadReason = document.getElementById('dead-reason');

const roundOverlay = document.getElementById('round-overlay');
const roundTag = document.getElementById('round-tag');
const roundTitle = document.getElementById('round-title');
const roundCountdown = document.getElementById('round-countdown');
const roundSub = document.getElementById('round-sub');
const matchScoreboard = document.getElementById('match-scoreboard');
const matchEndActions = document.getElementById('match-end-actions');
const btnRematch = document.getElementById('btn-rematch');
const btnBackLobby = document.getElementById('btn-back-lobby');

// PvP Modal Elements
const modalPvp = document.getElementById('modal-pvp');
const pvpViewSetup = document.getElementById('pvp-view-setup');
const pvpViewRoom = document.getElementById('pvp-view-room');
const pvpNameInput = document.getElementById('pvp-name');
const pvpBackendSelect = document.getElementById('pvp-backend');
const pvpShirtColorsHost = document.getElementById('pvp-shirt-colors');
const pvpFbBox = document.getElementById('pvp-fb-box');
const fbStatusText = document.getElementById('fb-status-text');
const btnToggleFb = document.getElementById('btn-toggle-fb');
const fbConfigBody = document.getElementById('fb-config-body');
const fbConfigInput = document.getElementById('fb-config-input');
const btnSaveFb = document.getElementById('btn-save-fb');
const btnClearFb = document.getElementById('btn-clear-fb');
const pvpModeSelect = document.getElementById('pvp-mode');
const pvpTargetWinsSelect = document.getElementById('pvp-target-wins');
const btnCreateRoom = document.getElementById('btn-create-room');
const pvpJoinCodeInput = document.getElementById('pvp-join-code');
const btnJoinRoom = document.getElementById('btn-join-room');
const pvpErrorMsg = document.getElementById('pvp-error-msg');

const roomCodeDisplay = document.getElementById('room-code-display');
const btnCopyInvite = document.getElementById('btn-copy-invite');
const btnLeaveRoom = document.getElementById('btn-leave-room');
const roomModeBadge = document.getElementById('room-mode-badge');
const roomWinsBadge = document.getElementById('room-wins-badge');
const roomCountBadge = document.getElementById('room-count-badge');
const roomBackendBadge = document.getElementById('room-backend-badge');
const roomTeamSwitch = document.getElementById('room-team-switch');
const btnTeamAtk = document.getElementById('btn-team-atk');
const btnTeamDef = document.getElementById('btn-team-def');
const roomRoster = document.getElementById('room-roster');
const btnStartMatch = document.getElementById('btn-start-match');
const roomWaitHint = document.getElementById('room-wait-hint');
const btnCloseLobbyPlay = document.getElementById('btn-close-lobby-play');
const pvpRoomMsg = document.getElementById('pvp-room-msg');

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
const mp = new MultiplayerManager();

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
  // PvP state
  selectedShirtColor: localStorage.getItem('valo_ar_shirt') || 'red',
  autoColorLock: true,
  manualTargetId: null,
  currentMatchedOpp: null,
  lastPvpPhase: null,
  lastCountdownSec: null,
  damageFlashTimer: 0,
  damageAlertTimer: 0,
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

  // In PvP mode, enforce Valorant round phases and dead-player weapon lock
  const inPvp = mp.connected && mp.room && mp.room.meta;
  if (inPvp) {
    const phase = mp.room.meta.phase;
    if (phase === 'COUNTDOWN') {
      showToast('準備階段！倒數結束才能開火（現在可自由換槍）', 1200);
      return;
    }
    if (phase === 'ROUND_END' || phase === 'MATCH_END') {
      return;
    }
    if (phase === 'LIVE' && mp.me && !mp.me.alive) {
      showToast('本回合已陣亡，等待下一回合滿血復活', 1400);
      return;
    }
  }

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

    if (inPvp && mp.room.meta.phase === 'LIVE') {
      // PvP LIVE: Resolve which alive opponent was hit (Manual Lock -> Auto Shirt Color -> First Alive)
      const targetOpp = resolveTargetOpponent(hit.target, w, h);
      if (targetOpp) {
        state.effects.floatTexts.push({
          x: shot.impactX,
          y: shot.impactY - 12,
          text: `${dmg} ${zoneLabels[hit.zone]} [${targetOpp.name}]${shot.hadMoveError ? ' (偏移!)' : ''}`,
          color,
          big: hit.zone === 'head',
          life: 0.9,
          maxLife: 0.9,
        });
        mp.sendHit(targetOpp.id, hit.zone, dmg, shot.weapon.id);
      } else {
        state.effects.floatTexts.push({
          x: shot.impactX,
          y: shot.impactY - 12,
          text: '無存活敵方目標',
          color: '#8b9bb4',
          big: false,
          life: 0.7,
          maxLife: 0.7,
        });
      }
    } else {
      // Solo / Lobby Warmup local HP tracking
      let remaining = dmg;
      if (state.targetShield > 0) {
        const shieldAbsorb = Math.min(state.targetShield, Math.ceil(remaining * 0.66));
        state.targetShield -= shieldAbsorb;
        remaining -= shieldAbsorb;
      }
      state.targetHp = Math.max(0, state.targetHp - remaining);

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
        state.targetHp = 100;
        state.targetShield = 50;
      }
      syncTargetHpUI();
    }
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
  if (
    !modalCrosshair.classList.contains('hidden') ||
    !modalSensor.classList.contains('hidden') ||
    !modalPvp.classList.contains('hidden')
  ) return;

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
btnStartPvp.addEventListener('click', async () => {
  sound.unlock();
  motion.requestPermission();
  startOverlay.classList.add('hidden');
  await setMode('sim');
  openPvpModal();
});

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
  if (state.damageFlashTimer > 0) {
    state.damageFlashTimer -= dt;
    if (state.damageFlashTimer <= 0) damageFlash.classList.remove('active');
  }
  if (state.damageAlertTimer > 0) {
    state.damageAlertTimer -= dt;
    if (state.damageAlertTimer <= 0) damageAlert.classList.add('hidden');
  }

  // Update PvP Countdown live number & audio ticks
  if (mp.connected && mp.room && mp.room.meta && mp.room.meta.phase === 'COUNTDOWN') {
    const remainMs = Math.max(0, (mp.room.meta.countdownEndsAt || 0) - Date.now());
    const sec = Math.ceil(remainMs / 1000);
    roundCountdown.textContent = sec > 0 ? String(sec) : 'GO!';
    if (sec !== state.lastCountdownSec && sec > 0) {
      state.lastCountdownSec = sec;
      sound.playCountdownTick(false);
    }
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

  // In PvP LIVE mode, show locked opponent nameplate above detected target head
  if (mp.connected && mp.room?.meta?.phase === 'LIVE' && targets.length > 0) {
    const primaryTarget = (hover && hover.target) || targets[0];
    const matched = resolveTargetOpponent(primaryTarget, w, h);
    state.currentMatchedOpp = matched;
    if (matched && primaryTarget.head) {
      const swatch = SHIRT_COLORS.find((c) => c.id === matched.shirtColor);
      const tx = primaryTarget.head.cx;
      const ty = primaryTarget.head.cy - primaryTarget.head.ry - 28;
      const label = `鎖定: ${matched.name} (${matched.hp + matched.shield} HP)`;
      ctx.save();
      ctx.font = '900 11px "Segoe UI", sans-serif';
      const tw = ctx.measureText(label).width;
      ctx.fillStyle = 'rgba(15, 25, 35, 0.88)';
      ctx.fillRect(tx - tw / 2 - 14, ty - 10, tw + 24, 19);
      ctx.strokeStyle = '#ff4655';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(tx - tw / 2 - 14, ty - 10, tw + 24, 19);
      ctx.fillStyle = swatch ? swatch.hex : '#ff4655';
      ctx.beginPath();
      ctx.arc(tx - tw / 2 - 5, ty, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, tx + 4, ty);
      ctx.restore();
    }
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

// =========================================================
// MULTIPLAYER PVP UI, LOBBY, ROUND FLOW & HIT FEEDBACK
// =========================================================

function resolveTargetOpponent(hitTarget, w, h) {
  const aliveOpps = mp.aliveOpponents;
  if (aliveOpps.length === 0) return null;

  // 1. Manual lock overrides if alive
  if (!state.autoColorLock && state.manualTargetId) {
    const found = aliveOpps.find((o) => o.id === state.manualTargetId);
    if (found) return found;
  }

  // 2. Auto shirt color recognition (falls back to single opponent in 1v1)
  return poseEngine.matchTargetToOpponent(
    hitTarget,
    videoEl,
    w,
    h,
    state.facingMode === 'user',
    aliveOpps,
    SHIRT_COLORS
  );
}

function buildShirtColorPicker() {
  pvpShirtColorsHost.innerHTML = '';
  SHIRT_COLORS.forEach((c) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `shirt-chip ${state.selectedShirtColor === c.id ? 'active' : ''}`;
    btn.innerHTML = `<span class="pt-swatch" style="background:${c.hex}"></span><span>${c.label}</span>`;
    btn.addEventListener('click', () => {
      state.selectedShirtColor = c.id;
      localStorage.setItem('valo_ar_shirt', c.id);
      buildShirtColorPicker();
      if (mp.connected) mp.updateMyProfile({ shirtColor: c.id });
    });
    pvpShirtColorsHost.appendChild(btn);
  });
}

function syncFirebaseStatusUI() {
  const cfg = getFirebaseConfig();
  if (cfg && cfg.databaseURL) {
    fbStatusText.textContent = '已設定 (' + cfg.databaseURL.replace(/^https?:\/\//, '').slice(0, 26) + '...)';
    fbStatusText.classList.add('ok');
  } else {
    fbStatusText.textContent = '尚未設定（點右側展開填入）';
    fbStatusText.classList.remove('ok');
  }
  pvpFbBox.classList.toggle('hidden', pvpBackendSelect.value !== 'firebase');
}

function openPvpModal() {
  pvpErrorMsg.textContent = '';
  pvpRoomMsg.textContent = '';
  syncFirebaseStatusUI();
  renderPvpModalView();
  openModal(modalPvp);
}

function renderPvpModalView() {
  const inRoom = mp.connected && mp.room && mp.room.meta;
  pvpViewSetup.classList.toggle('hidden', inRoom);
  pvpViewRoom.classList.toggle('hidden', !inRoom);

  if (!inRoom) return;

  const meta = mp.room.meta;
  const players = mp.playersList;
  const me = mp.me;

  roomCodeDisplay.textContent = meta.code || mp.roomCode || '----';
  roomModeBadge.textContent = meta.mode === 'team' ? '團隊對戰 (ATK vs DEF)' : '多人混戰 (FFA)';
  roomWinsBadge.textContent = `搶 ${meta.targetWins} 勝`;
  roomCountBadge.textContent = `${players.length} / 6 人`;
  roomBackendBadge.textContent = mp.backend === 'firebase' ? 'Firebase 雲端' : '本機多分頁';

  // Team switch visibility
  roomTeamSwitch.classList.toggle('hidden', meta.mode !== 'team');
  if (me) {
    btnTeamAtk.classList.toggle('active', me.team === 'atk');
    btnTeamDef.classList.toggle('active', me.team === 'def');
  }

  // Roster list
  roomRoster.innerHTML = '';
  players.forEach((p) => {
    const swatch = SHIRT_COLORS.find((c) => c.id === p.shirtColor);
    const isHostPlayer = p.id === meta.hostId;
    const isMe = p.id === mp.myId;
    const row = document.createElement('div');
    row.className = `roster-row ${meta.mode === 'team' ? 'team-' + p.team : ''}`;

    const tagClass = meta.mode === 'team' ? p.team : 'ffa';
    const tagText = meta.mode === 'team' ? (p.team === 'atk' ? 'ATK 攻' : 'DEF 守') : `勝 ${p.roundWins || 0}`;

    row.innerHTML = `
      <span class="roster-team-tag ${tagClass}">${tagText}</span>
      <span class="pt-swatch" style="background:${swatch ? swatch.hex : '#fff'}"></span>
      <b>${escapeHtml(p.name)}${isMe ? ' (你)' : ''}${isHostPlayer ? ' 👑' : ''}</b>
      <span class="roster-kd">K ${p.kills || 0} / D ${p.deaths || 0}</span>
    `;
    roomRoster.appendChild(row);
  });

  // Host Start Button vs Guest Wait
  const showStart = mp.isHost;
  btnStartMatch.classList.toggle('hidden', !showStart);
  roomWaitHint.classList.toggle('hidden', showStart);
  btnStartMatch.textContent =
    meta.phase === 'LOBBY' || meta.phase === 'MATCH_END'
      ? `開始特戰回合制對戰（目前 ${players.length} 人）`
      : '重新開始整場對戰';
}

function renderPvpHud(room) {
  const inRoom = !!(mp.connected && room && room.meta);

  btnPvp.classList.toggle('connected', inRoom);
  pvpBtnLabel.textContent = inRoom ? `房間 ${room.meta.code}` : '多人對戰';

  targetHud.classList.toggle('hidden', inRoom);
  pvpScoreboard.classList.toggle('hidden', !inRoom);
  selfVitals.classList.toggle('hidden', !inRoom);
  pvpTargetsBar.classList.toggle('hidden', !inRoom);
  combatStats.classList.toggle('hidden', inRoom);

  if (!inRoom) {
    roundOverlay.classList.add('hidden');
    deadOverlay.classList.add('hidden');
    state.lastPvpPhase = null;
    return;
  }

  const meta = room.meta;
  const me = mp.me;
  const players = mp.playersList;

  // Scoreboard Top Bar
  sbRoundText.textContent = `ROUND ${meta.round || 1}`;
  sbTargetText.textContent = `搶 ${meta.targetWins || 5} 勝`;
  if (meta.mode === 'team') {
    sbLeftLabel.textContent = 'ATK 攻';
    sbLeftScore.textContent = String(meta.scores?.atk || 0);
    sbRightLabel.textContent = 'DEF 守';
    sbRightScore.textContent = String(meta.scores?.def || 0);
  } else {
    const sorted = [...players].sort((a, b) => (b.roundWins || 0) - (a.roundWins || 0));
    const leader = sorted[0];
    sbLeftLabel.textContent = '你';
    sbLeftScore.textContent = String(me?.roundWins || 0);
    sbRightLabel.textContent = leader ? `領先 ${leader.name.slice(0, 4)}` : 'FFA';
    sbRightScore.textContent = String(leader?.roundWins || 0);
  }

  // Self HP & Shield
  if (me) {
    const hp = Math.max(0, me.hp ?? 100);
    const sh = Math.max(0, me.shield ?? 0);
    selfHpNum.textContent = String(hp);
    selfShieldNum.textContent = String(sh);
    selfHpFill.style.width = `${Math.min(100, hp)}%`;
    selfVitals.classList.toggle('low-hp', hp <= 35);

    const isDeadInLive = meta.phase === 'LIVE' && !me.alive;
    deadOverlay.classList.toggle('hidden', !isDeadInLive);
  }

  // Opponent Lock Strip
  const opps = mp.opponents;
  pvpTargetsList.innerHTML = '';
  if (opps.length === 0) {
    pvpTargetsList.innerHTML = '<div class="pvp-small-note" style="margin:0">尚無敵方玩家</div>';
  } else {
    opps.forEach((opp) => {
      const swatch = SHIRT_COLORS.find((c) => c.id === opp.shirtColor);
      const isLocked =
        (!state.autoColorLock && state.manualTargetId === opp.id) ||
        (state.autoColorLock && state.currentMatchedOpp?.id === opp.id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `pt-item ${isLocked && opp.alive ? 'locked' : ''} ${!opp.alive ? 'dead' : ''}`;
      btn.innerHTML = `
        <span class="pt-swatch" style="background:${swatch ? swatch.hex : '#fff'}"></span>
        <span>${escapeHtml(opp.name)}</span>
        <span class="pt-hp">${opp.alive ? opp.hp + opp.shield : '陣亡'}</span>
      `;
      if (opp.alive) {
        btn.addEventListener('click', () => {
          state.autoColorLock = false;
          state.manualTargetId = opp.id;
          btnAutoLock.classList.remove('active');
          btnAutoLock.textContent = '手動鎖定';
          renderPvpHud(mp.room);
        });
      }
      pvpTargetsList.appendChild(btn);
    });
  }

  // Phase Transitions & Round Overlay
  const prevPhase = state.lastPvpPhase;
  const phase = meta.phase;
  state.lastPvpPhase = phase;

  if (phase === 'COUNTDOWN') {
    if (prevPhase !== 'COUNTDOWN') {
      closeModal(modalPvp);
      killBanner.classList.add('hidden');
      state.killBannerTimer = 0;
      weapons.ammo = weapons.weapon.magSize;
      weapons.reloading = false;
      state.lastCountdownSec = null;
      syncWeaponUI();
    }
    roundOverlay.classList.remove('hidden', 'interactive');
    roundTag.textContent = 'BUY PHASE // 準備階段';
    roundTitle.textContent = meta.roundBanner || `ROUND ${meta.round}`;
    roundCountdown.classList.remove('hidden');
    roundSub.textContent = meta.roundSub || '全體滿血復活，倒數結束立即開火！';
    matchScoreboard.classList.add('hidden');
    matchEndActions.classList.add('hidden');
  } else if (phase === 'LIVE') {
    if (prevPhase === 'COUNTDOWN') {
      sound.playCountdownTick(true);
      showToast(`ROUND ${meta.round} 開戰！靜止開槍無偏移！`, 2200);
    }
    roundOverlay.classList.add('hidden');
  } else if (phase === 'ROUND_END') {
    if (prevPhase !== 'ROUND_END') {
      const won =
        meta.mode === 'team'
          ? (meta.roundBanner || '').includes(me?.team === 'atk' ? 'ATK' : 'DEF')
          : (meta.roundBanner || '').includes(me?.name || '__');
      sound.playRoundResult(won);
    }
    roundOverlay.classList.remove('hidden', 'interactive');
    roundTag.textContent = 'ROUND OVER // 回合結算';
    roundTitle.textContent = meta.roundBanner || '回合結束';
    roundCountdown.classList.add('hidden');
    roundSub.textContent = meta.roundSub || '即將開始下一回合...';
    matchScoreboard.classList.add('hidden');
    matchEndActions.classList.add('hidden');
  } else if (phase === 'MATCH_END') {
    if (prevPhase !== 'MATCH_END') {
      sound.playRoundResult(true);
    }
    roundOverlay.classList.remove('hidden');
    roundOverlay.classList.add('interactive');
    roundTag.textContent = 'MATCH COMPLETE // 對戰總結算';
    roundTitle.textContent = meta.roundBanner || '對戰結束!';
    roundCountdown.classList.add('hidden');
    roundSub.textContent = meta.roundSub || '';

    // Build final leaderboard
    const ranked = [...players].sort((a, b) => (b.kills || 0) - (a.kills || 0));
    matchScoreboard.innerHTML = `
      <div class="ms-row ms-head">
        <span>#</span><span>玩家</span><span>K / D</span><span>爆頭</span>
      </div>
      ${ranked
        .map(
          (p, idx) => `
        <div class="ms-row">
          <b>${idx + 1}</b>
          <span>${escapeHtml(p.name)}${p.id === mp.myId ? ' (你)' : ''}</span>
          <b>${p.kills || 0} / ${p.deaths || 0}</b>
          <span style="color:#ff4655">${p.headshots || 0}</span>
        </div>`
        )
        .join('')}
    `;
    matchScoreboard.classList.remove('hidden');
    matchEndActions.classList.remove('hidden');
    btnRematch.classList.toggle('hidden', !mp.isHost);
  } else {
    // LOBBY
    roundOverlay.classList.add('hidden');
  }
}

function pushKillFeed(killer, victim, weaponId, isHeadshot) {
  const wName = (WEAPONS[weaponId]?.id || weaponId || 'VANDAL').toUpperCase();
  const item = document.createElement('div');
  item.className = 'kf-item';
  item.innerHTML = `
    <span class="kf-killer">${escapeHtml(killer)}</span>
    <span class="kf-weapon">[${wName}${isHeadshot ? ' 🎯' : ''}]</span>
    <span class="kf-victim">${escapeHtml(victim)}</span>
  `;
  killFeedEl.prepend(item);
  while (killFeedEl.children.length > 4) {
    killFeedEl.lastChild.remove();
  }
  setTimeout(() => item.remove(), 4800);
}

function triggerDamageFeedback(evt) {
  const zoneNames = { head: '頭部 (爆頭)', body: '身體', legs: '腳部' };
  const zText = zoneNames[evt.zone] || '身體';
  const wName = (evt.weaponId || 'VANDAL').toUpperCase();

  // 1. Mobile Haptic Vibration
  if (navigator.vibrate) {
    if (evt.zone === 'head') navigator.vibrate([120, 45, 200]);
    else if (evt.zone === 'body') navigator.vibrate([95]);
    else navigator.vibrate([55]);
  }

  // 2. Red Screen Flash
  damageFlash.classList.add('active');
  state.damageFlashTimer = evt.zone === 'head' ? 0.45 : 0.28;

  // 3. Hit Part Callout Alert
  damageAlertZone.textContent = evt.zone === 'head' ? '⚠ 遭到爆頭命中!' : `⚠ 遭到${zText}命中!`;
  damageAlertDetail.textContent = `${evt.fromName} 使用 ${wName} 擊中你的${zText} (-${evt.damage})`;
  damageAlert.classList.remove('hidden');
  state.damageAlertTimer = 1.6;

  // 4. Pain / Impact Sound
  sound.playDamaged(evt.zone);

  if (evt.fatal) {
    deadReason.textContent = `你已被 ${evt.fromName} 擊殺（${zText} / ${wName}）`;
  }
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// Wire Multiplayer Callbacks
mp.onStateChange = (room) => {
  renderPvpModalView();
  renderPvpHud(room);
};

mp.onEvent = (evt) => {
  if (!evt || evt.type !== 'hit') return;

  // If I got hit -> trigger full hit feedback!
  if (evt.toId === mp.myId) {
    triggerDamageFeedback(evt);
  }

  // Kill feed & Kill banner
  if (evt.fatal) {
    pushKillFeed(evt.fromName, evt.toName, evt.weaponId, evt.zone === 'head');
    if (evt.fromId === mp.myId) {
      state.streak += 1;
      sound.playKill(state.streak);
      kbIcon.textContent = evt.zone === 'head' ? '🎯' : '☠';
      kbText.textContent =
        evt.zone === 'head' ? `HEADSHOT // ${evt.toName}` : `ELIMINATED // ${evt.toName}`;
      killBanner.classList.remove('hidden');
      state.killBannerTimer = 1.6;
    }
  }
};

mp.onError = (msg) => {
  showToast(`連線異常：${msg}`, 3600);
};

// Wire PvP Lobby UI Events
btnPvp.addEventListener('click', openPvpModal);

btnAutoLock.addEventListener('click', () => {
  state.autoColorLock = true;
  state.manualTargetId = null;
  btnAutoLock.classList.add('active');
  btnAutoLock.textContent = '自動辨色';
  renderPvpHud(mp.room);
});

pvpBackendSelect.addEventListener('change', syncFirebaseStatusUI);

btnToggleFb.addEventListener('click', () => {
  const isHidden = fbConfigBody.classList.toggle('hidden');
  btnToggleFb.textContent = isHidden ? '展開設定' : '收合設定';
});

btnSaveFb.addEventListener('click', () => {
  try {
    const parsed = parseFirebaseConfigInput(fbConfigInput.value);
    saveFirebaseConfig(parsed);
    syncFirebaseStatusUI();
    fbConfigBody.classList.add('hidden');
    btnToggleFb.textContent = '展開設定';
    pvpErrorMsg.style.color = '#00f5d4';
    pvpErrorMsg.textContent = '✓ Firebase 設定已儲存！現在可以建立或加入雲端房間。';
  } catch (err) {
    pvpErrorMsg.style.color = '#ff4655';
    pvpErrorMsg.textContent = `✕ ${err.message}`;
  }
});

btnClearFb.addEventListener('click', () => {
  clearFirebaseConfig();
  fbConfigInput.value = '';
  syncFirebaseStatusUI();
  pvpErrorMsg.textContent = '已清除 Firebase 設定';
});

btnCreateRoom.addEventListener('click', async () => {
  sound.unlock();
  pvpErrorMsg.textContent = '';
  const name = (pvpNameInput.value || '').trim() || `特務${Math.floor(10 + Math.random() * 89)}`;
  localStorage.setItem('valo_ar_name', name);
  try {
    btnCreateRoom.disabled = true;
    btnCreateRoom.textContent = '建立中...';
    await mp.createRoom({
      backend: pvpBackendSelect.value,
      name,
      shirtColor: state.selectedShirtColor,
      mode: pvpModeSelect.value,
      targetWins: Number(pvpTargetWinsSelect.value),
    });
    renderPvpModalView();
  } catch (err) {
    pvpErrorMsg.style.color = '#ff4655';
    pvpErrorMsg.textContent = `✕ ${err.message}`;
  } finally {
    btnCreateRoom.disabled = false;
    btnCreateRoom.textContent = '建立對戰房間';
  }
});

btnJoinRoom.addEventListener('click', async () => {
  sound.unlock();
  pvpErrorMsg.textContent = '';
  const name = (pvpNameInput.value || '').trim() || `特務${Math.floor(10 + Math.random() * 89)}`;
  localStorage.setItem('valo_ar_name', name);
  try {
    btnJoinRoom.disabled = true;
    btnJoinRoom.textContent = '加入中...';
    await mp.joinRoom({
      backend: pvpBackendSelect.value,
      code: pvpJoinCodeInput.value,
      name,
      shirtColor: state.selectedShirtColor,
    });
    renderPvpModalView();
  } catch (err) {
    pvpErrorMsg.style.color = '#ff4655';
    pvpErrorMsg.textContent = `✕ ${err.message}`;
  } finally {
    btnJoinRoom.disabled = false;
    btnJoinRoom.textContent = '加入房間';
  }
});

btnTeamAtk.addEventListener('click', () => mp.updateMyProfile({ team: 'atk' }));
btnTeamDef.addEventListener('click', () => mp.updateMyProfile({ team: 'def' }));

btnCopyInvite.addEventListener('click', async () => {
  const url = new URL(window.location.href);
  url.searchParams.set('room', mp.roomCode || '');
  url.searchParams.set('net', mp.backend);
  if (mp.backend === 'firebase') {
    const cfg = getFirebaseConfig();
    if (cfg && cfg.databaseURL) {
      url.searchParams.set('fb', btoa(JSON.stringify(cfg)));
    }
  }
  const shareUrl = url.toString();
  try {
    await navigator.clipboard.writeText(shareUrl);
    pvpRoomMsg.style.color = '#00f5d4';
    pvpRoomMsg.textContent = `✓ 已複製邀請連結！直接傳給朋友點開即可加入房號 ${mp.roomCode}`;
  } catch {
    pvpRoomMsg.textContent = shareUrl;
  }
});

btnLeaveRoom.addEventListener('click', async () => {
  await mp.leaveRoom();
  renderPvpModalView();
});

btnStartMatch.addEventListener('click', async () => {
  pvpRoomMsg.textContent = '';
  try {
    await mp.startMatch();
  } catch (err) {
    pvpRoomMsg.style.color = '#ff4655';
    pvpRoomMsg.textContent = `✕ ${err.message}`;
  }
});

btnCloseLobbyPlay.addEventListener('click', () => closeModal(modalPvp));

btnRematch.addEventListener('click', async () => {
  try {
    await mp.startMatch();
  } catch (err) {
    showToast(err.message, 2500);
  }
});

btnBackLobby.addEventListener('click', () => {
  roundOverlay.classList.add('hidden');
  openPvpModal();
});

// Auto-read invite link parameters (?room=XXXX&net=firebase|local)
function initInviteFromUrl() {
  const savedName = localStorage.getItem('valo_ar_name');
  if (savedName) pvpNameInput.value = savedName;

  const params = new URLSearchParams(window.location.search);
  const roomParam = params.get('room');
  const netParam = params.get('net');
  if (netParam === 'local' || netParam === 'firebase') {
    pvpBackendSelect.value = netParam;
  }
  if (roomParam) {
    pvpJoinCodeInput.value = roomParam.toUpperCase();
    btnStartPvp.textContent = `加入對戰房間 [${roomParam.toUpperCase()}]`;
  }
}

// ---- Boot ----
buildPresetButtons();
buildShirtColorPicker();
initInviteFromUrl();
syncFirebaseStatusUI();
syncWeaponUI();
syncTargetHpUI();
syncStatsUI();
applyCrosshairConfig(0);
requestAnimationFrame(tick);
