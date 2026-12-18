// Dual-Mode Phone Displacement Detector:
// 1. IMU (DeviceMotionEvent linear acceleration + gyro)
// 2. Camera Background Optical-Flow Energy (3x3 trimmed grid ignores foreground person moving!)
// 3. Desktop/Manual Simulation (WASD keys or UI toggle)

export class MotionDetector {
  constructor() {
    this.imuActive = false;
    this.imuStatus = '等待授權 / 待機';
    this.useOpticalFlow = true;
    this.sensitivity = 1.0;
    this.threshold = 0.18;

    // Gravity filter state (for devices without gravity-free acceleration)
    this.grav = { x: 0, y: 0, z: 9.81 };
    this.gravInitialized = false;
    this.noiseFloor = 0.22; // m/s^2 resting noise

    // Component energies (0..1+)
    this.imuEnergy = 0;
    this.flowEnergy = 0;
    this.simActive = false;
    this.simKeys = new Set();
    this.simEnergy = 0;

    // Final smoothed movement level (0 = perfectly still, 1 = sprinting/shaking)
    this.level = 0;
    this.isMoving = false;
    this.lastImuTs = 0;

    // Offscreen tiny canvas for 3x3 background motion estimation
    this.flowCanvas = document.createElement('canvas');
    this.flowCanvas.width = 48;
    this.flowCanvas.height = 27;
    this.flowCtx = this.flowCanvas.getContext('2d', { willReadFrequently: true });
    this.prevGray = null;
    this.lastFlowTs = 0;

    // Telemetry history for Valorant-style error graph
    this.history = new Array(50).fill(0);

    this._onDeviceMotion = this._onDeviceMotion.bind(this);
    this._bindKeyboard();
  }

  _bindKeyboard() {
    window.addEventListener('keydown', (e) => {
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        if (document.activeElement && ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;
        this.simKeys.add(e.code);
      }
    });
    window.addEventListener('keyup', (e) => {
      this.simKeys.delete(e.code);
    });
    window.addEventListener('blur', () => {
      this.simKeys.clear();
    });
  }

  async requestPermission() {
    if (typeof window === 'undefined' || !('DeviceMotionEvent' in window)) {
      this.imuStatus = '此裝置不支援 IMU (改用視覺偵測)';
      return false;
    }

    try {
      if (typeof DeviceMotionEvent.requestPermission === 'function') {
        const res = await DeviceMotionEvent.requestPermission();
        if (res !== 'granted') {
          this.imuStatus = '使用者拒絕感測器權限';
          return false;
        }
      }
      window.removeEventListener('devicemotion', this._onDeviceMotion);
      window.addEventListener('devicemotion', this._onDeviceMotion, { passive: true });
      this.imuStatus = '已啟動 (等待訊號...)';
      return true;
    } catch (err) {
      this.imuStatus = '需 HTTPS 安全連線才能啟用 IMU';
      return false;
    }
  }

  calibrate() {
    // Reset baseline and decay current readings
    this.imuEnergy = 0;
    this.flowEnergy = 0;
    this.level = 0;
    this.prevGray = null;
  }

  _onDeviceMotion(e) {
    this.imuActive = true;
    this.lastImuTs = performance.now();
    this.imuStatus = 'IMU 運行中 (加速度+陀螺儀)';

    let ax = 0;
    let ay = 0;
    let az = 0;

    const acc = e.acceleration;
    if (acc && (acc.x !== null || acc.y !== null || acc.z !== null)) {
      ax = acc.x || 0;
      ay = acc.y || 0;
      az = acc.z || 0;
    } else if (e.accelerationIncludingGravity) {
      const g = e.accelerationIncludingGravity;
      const gx = g.x || 0;
      const gy = g.y || 0;
      const gz = g.z || 0;
      if (!this.gravInitialized) {
        this.grav.x = gx;
        this.grav.y = gy;
        this.grav.z = gz;
        this.gravInitialized = true;
        return;
      }
      const alpha = 0.85;
      this.grav.x = alpha * this.grav.x + (1 - alpha) * gx;
      this.grav.y = alpha * this.grav.y + (1 - alpha) * gy;
      this.grav.z = alpha * this.grav.z + (1 - alpha) * gz;
      ax = gx - this.grav.x;
      ay = gy - this.grav.y;
      az = gz - this.grav.z;
    }

    // Linear displacement acceleration magnitude (m/s^2)
    const linMag = Math.sqrt(ax * ax + ay * ay + az * az);
    const effectiveLin = Math.max(0, linMag - this.noiseFloor);

    // Rotation rate (deg/s) — gentle aiming shouldn't punish too much, fast swinging does
    let rotPenalty = 0;
    if (e.rotationRate) {
      const ra = e.rotationRate.alpha || 0;
      const rb = e.rotationRate.beta || 0;
      const rg = e.rotationRate.gamma || 0;
      const rotMag = Math.sqrt(ra * ra + rb * rb + rg * rg);
      rotPenalty = Math.max(0, (rotMag - 38) / 220);
    }

    // Convert to 0..1.2 normalized movement signal
    const sample = Math.min(1.2, (effectiveLin / 2.2) + rotPenalty * 0.45);

    // Quick rise on step/motion, realistic counter-strafe decay
    if (sample > this.imuEnergy) {
      this.imuEnergy = this.imuEnergy * 0.45 + sample * 0.55;
    } else {
      this.imuEnergy = this.imuEnergy * 0.86 + sample * 0.14;
    }
  }

  /**
   * Computes background camera displacement from a live <video> element.
   * Splits frame into a 3x3 grid and uses the 3rd-lowest cell diff so a single
   * moving person in the center doesn't falsely trigger player-movement inaccuracy!
   */
  sampleCameraFlow(videoEl, now) {
    if (!this.useOpticalFlow || !videoEl || videoEl.readyState < 2 || videoEl.videoWidth === 0) {
      this.flowEnergy *= 0.85;
      return;
    }
    if (now - this.lastFlowTs < 55) return;
    this.lastFlowTs = now;

    const w = this.flowCanvas.width;
    const h = this.flowCanvas.height;
    this.flowCtx.drawImage(videoEl, 0, 0, w, h);
    const data = this.flowCtx.getImageData(0, 0, w, h).data;
    const gray = new Uint8Array(w * h);

    for (let i = 0, p = 0; i < gray.length; i++, p += 4) {
      gray[i] = (data[p] * 77 + data[p + 1] * 150 + data[p + 2] * 29) >> 8;
    }

    if (this.prevGray) {
      const cellDiffs = [];
      const cw = Math.floor(w / 3);
      const ch = Math.floor(h / 3);

      for (let gy = 0; gy < 3; gy++) {
        for (let gx = 0; gx < 3; gx++) {
          let sum = 0;
          let count = 0;
          for (let y = gy * ch; y < (gy + 1) * ch; y++) {
            const rowOffset = y * w;
            for (let x = gx * cw; x < (gx + 1) * cw; x++) {
              sum += Math.abs(gray[rowOffset + x] - this.prevGray[rowOffset + x]);
              count++;
            }
          }
          cellDiffs.push(sum / Math.max(1, count));
        }
      }

      // Sort ascending and pick index 2 (30th percentile = global background camera shift)
      cellDiffs.sort((a, b) => a - b);
      const bgMotion = cellDiffs[2];
      // Noise floor around ~3.5 pixel luminance units on noisy phone cameras
      const normalized = Math.max(0, (bgMotion - 3.8) / 14.5);
      const clamped = Math.min(1.2, normalized);

      if (clamped > this.flowEnergy) {
        this.flowEnergy = this.flowEnergy * 0.4 + clamped * 0.6;
      } else {
        this.flowEnergy = this.flowEnergy * 0.78 + clamped * 0.22;
      }
    }

    this.prevGray = gray;
  }

  update(dt, videoEl, isCameraActive) {
    const now = performance.now();

    // Decay IMU if no recent events
    if (now - this.lastImuTs > 350) {
      this.imuEnergy *= Math.pow(0.08, dt);
    }

    if (isCameraActive) {
      this.sampleCameraFlow(videoEl, now);
    } else {
      this.flowEnergy *= Math.pow(0.05, dt);
    }

    // Simulated walking / strafing
    const wantSim = this.simActive || this.simKeys.size > 0;
    const targetSim = wantSim ? 0.85 : 0;
    const simSpeed = wantSim ? 8.5 : 10.0;
    this.simEnergy += (targetSim - this.simEnergy) * Math.min(1, dt * simSpeed);

    // Combine highest active displacement source
    const rawLevel = Math.max(this.imuEnergy, this.flowEnergy, this.simEnergy) * this.sensitivity;
    const clamped = Math.min(1.25, rawLevel);

    // Smooth telemetry
    this.level += (clamped - this.level) * Math.min(1, dt * 14);
    this.isMoving = this.level >= this.threshold;

    // Push to scrolling graph history
    this.history.push(Math.min(1, this.level));
    if (this.history.length > 50) {
      this.history.shift();
    }
  }

  /**
   * Returns bullet deviation in pixels caused by movement.
   * When stationary (level < threshold): 0 px (100% accurate first shot!)
   * When moving: nonlinearly ramps up spread up to ~145 px!
   */
  getMovementSpreadPx() {
    if (this.level < this.threshold) {
      return 0;
    }
    const excess = (this.level - this.threshold) / Math.max(0.15, 1.0 - this.threshold);
    const curved = Math.pow(Math.min(1.3, excess), 0.85);
    return 32 + curved * 125;
  }

  renderGraph(canvas) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Threshold line
    const threshY = Math.round(h * (1 - Math.min(0.95, this.threshold)));
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(0, threshY + 0.5);
    ctx.lineTo(w, threshY + 0.5);
    ctx.stroke();
    ctx.setLineDash([]);

    // Bars
    const barW = w / this.history.length;
    for (let i = 0; i < this.history.length; i++) {
      const v = this.history[i];
      const bh = Math.max(2, v * (h - 4));
      const over = v >= this.threshold;
      ctx.fillStyle = over ? '#ff4655' : '#00f5d4';
      ctx.fillRect(i * barW, h - bh, Math.max(1.5, barW - 0.8), bh);
    }
  }
}
