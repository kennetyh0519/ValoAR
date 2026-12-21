// Real-Time Human Pose 3-Zone Hitbox Engine (Head / Body / Legs)
// Uses MediaPipe Tasks Vision PoseLandmarker in Camera Mode,
// and provides a Valorant-style Practice Bot in Simulation / AR-Bot Mode.

export class PoseHitboxEngine {
  constructor() {
    this.landmarker = null;
    this.loading = false;
    this.ready = false;
    this.error = null;
    this.lastVideoTime = -1;

    // Latest detected hitboxes in screen coordinates:
    // { head: Circle, body: { poly, capsules }, legs: { capsules }, skeleton: [] }
    this.cameraTargets = [];

    // Simulated Practice Bot state
    this.bot = {
      x: 0,           // world offset from center (-220..220)
      y: 0,
      vx: 72,         // strafing speed px/s
      phase: 0,
      scale: 1.0,
      hitFlash: 0,
      hitZone: null,
      alive: true,
      respawnTimer: 0,
    };

    // Virtual camera pan for Practice Range mode (dragging / mouse move aims the world under the center crosshair)
    this.camPanX = 0;
    this.camPanY = 0;

    // Tiny sampling canvas for torso shirt color recognition in multi-player AR battles
    this._colorCanvas = document.createElement('canvas');
    this._colorCanvas.width = 64;
    this._colorCanvas.height = 36;
    this._colorCtx = this._colorCanvas.getContext('2d', { willReadFrequently: true });
  }

  async initMediaPipe(onStatus) {
    if (this.ready || this.loading) return this.ready;
    this.loading = true;
    this.error = null;
    if (onStatus) onStatus('正在載入 AI 人形偵測模型 (MediaPipe Pose)...');

    try {
      const vision = await import(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/+esm'
      );
      const { FilesetResolver, PoseLandmarker } = vision;

      const fileset = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'
      );

      try {
        this.landmarker = await PoseLandmarker.createFromOptions(fileset, {
          baseOptions: {
            modelAssetPath:
              'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',
            delegate: 'GPU',
          },
          runningMode: 'VIDEO',
          numPoses: 2,
          minPoseDetectionConfidence: 0.45,
          minPosePresenceConfidence: 0.45,
          minTrackingConfidence: 0.45,
        });
      } catch {
        // Fallback to CPU delegate if WebGL delegate fails
        this.landmarker = await PoseLandmarker.createFromOptions(fileset, {
          baseOptions: {
            modelAssetPath:
              'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',
            delegate: 'CPU',
          },
          runningMode: 'VIDEO',
          numPoses: 2,
          minPoseDetectionConfidence: 0.45,
          minPosePresenceConfidence: 0.45,
          minTrackingConfidence: 0.45,
        });
      }

      this.ready = true;
      this.loading = false;
      if (onStatus) onStatus('AI 人形偵測就緒！請將鏡頭對準人物');
      return true;
    } catch (err) {
      console.warn('MediaPipe load failed:', err);
      this.loading = false;
      this.error = err.message || '模型載入失敗';
      if (onStatus) onStatus('AI 模型載入失敗 (可能無網路)，可改用 AR 虛擬標靶');
      return false;
    }
  }

  /**
   * Maps normalized video landmark (0..1) into canvas screen pixels matching CSS object-fit: cover
   */
  _projectPoint(lm, videoEl, canvasW, canvasH, mirror) {
    const vw = videoEl.videoWidth || 1280;
    const vh = videoEl.videoHeight || 720;
    const videoAspect = vw / vh;
    const canvasAspect = canvasW / canvasH;

    let drawW, drawH, offsetX, offsetY;
    if (canvasAspect > videoAspect) {
      drawW = canvasW;
      drawH = canvasW / videoAspect;
      offsetX = 0;
      offsetY = (canvasH - drawH) / 2;
    } else {
      drawH = canvasH;
      drawW = canvasH * videoAspect;
      offsetX = (canvasW - drawW) / 2;
      offsetY = 0;
    }

    const nx = mirror ? 1 - lm.x : lm.x;
    return {
      x: offsetX + nx * drawW,
      y: offsetY + lm.y * drawH,
      v: lm.visibility ?? 1,
    };
  }

  detectFromVideo(videoEl, canvasW, canvasH, mirror = false) {
    if (!this.ready || !this.landmarker || !videoEl || videoEl.readyState < 2) {
      return this.cameraTargets;
    }
    if (videoEl.currentTime === this.lastVideoTime) {
      return this.cameraTargets;
    }
    this.lastVideoTime = videoEl.currentTime;

    try {
      const result = this.landmarker.detectForVideo(videoEl, performance.now());
      const targets = [];

      if (result && result.landmarks) {
        for (const lms of result.landmarks) {
          const pts = lms.map((lm) => this._projectPoint(lm, videoEl, canvasW, canvasH, mirror));
          const target = this._buildTargetFromLandmarks(pts);
          if (target) targets.push(target);
        }
      }
      this.cameraTargets = targets;
    } catch (err) {
      // Ignore transient frame errors
    }

    return this.cameraTargets;
  }

  _buildTargetFromLandmarks(pts) {
    const nose = pts[0];
    const lEar = pts[7];
    const rEar = pts[8];
    const lShoulder = pts[11];
    const rShoulder = pts[12];
    const lElbow = pts[13];
    const rElbow = pts[14];
    const lWrist = pts[15];
    const rWrist = pts[16];
    const lHip = pts[23];
    const rHip = pts[24];
    const lKnee = pts[25];
    const rKnee = pts[26];
    const lAnkle = pts[27];
    const rAnkle = pts[28];

    const shoulderDist = dist(lShoulder, rShoulder);
    const baseScale = Math.max(24, shoulderDist);

    // 1. HEAD HITBOX (Circle/Ellipse)
    let head = null;
    if (nose.v > 0.35 || lEar.v > 0.35 || rEar.v > 0.35) {
      const earDist = dist(lEar, rEar);
      const hx = (nose.x * 0.5 + (lEar.x + rEar.x) * 0.25);
      const hy = (nose.y * 0.6 + (lEar.y + rEar.y) * 0.2) - baseScale * 0.06;
      const radius = Math.max(18, earDist * 0.62, baseScale * 0.27);
      head = { cx: hx, cy: hy, rx: radius * 0.92, ry: radius * 1.12 };
    }

    // 2. BODY (TORSO + UPPER ARMS) HITBOX
    let body = null;
    if (lShoulder.v > 0.3 && rShoulder.v > 0.3 && lHip.v > 0.25 && rHip.v > 0.25) {
      const shMidX = (lShoulder.x + rShoulder.x) / 2;
      const shMidY = (lShoulder.y + rShoulder.y) / 2;
      const hipMidX = (lHip.x + rHip.x) / 2;
      const hipMidY = (lHip.y + rHip.y) / 2;

      const pad = baseScale * 0.14;
      const expand = (p, cx, cy, amt) => {
        const dx = p.x - cx;
        const dy = p.y - cy;
        const d = Math.hypot(dx, dy) || 1;
        return { x: p.x + (dx / d) * amt, y: p.y + (dy / d) * amt };
      };

      const poly = [
        expand(lShoulder, shMidX, shMidY, pad),
        expand(rShoulder, shMidX, shMidY, pad),
        expand(rHip, hipMidX, hipMidY, pad * 0.85),
        expand(lHip, hipMidX, hipMidY, pad * 0.85),
      ];

      const armR = Math.max(10, baseScale * 0.14);
      const capsules = [];
      if (lElbow.v > 0.3) capsules.push({ a: lShoulder, b: lElbow, r: armR });
      if (rElbow.v > 0.3) capsules.push({ a: rShoulder, b: rElbow, r: armR });
      if (lElbow.v > 0.3 && lWrist.v > 0.3) capsules.push({ a: lElbow, b: lWrist, r: armR * 0.82 });
      if (rElbow.v > 0.3 && rWrist.v > 0.3) capsules.push({ a: rElbow, b: rWrist, r: armR * 0.82 });

      body = { poly, capsules };
    }

    // 3. LEGS HITBOX
    const legCapsules = [];
    const legR = Math.max(12, baseScale * 0.17);
    if (lHip.v > 0.25 && lKnee.v > 0.25) {
      legCapsules.push({ a: lHip, b: lKnee, r: legR });
      if (lAnkle.v > 0.25) legCapsules.push({ a: lKnee, b: lAnkle, r: legR * 0.85 });
    }
    if (rHip.v > 0.25 && rKnee.v > 0.25) {
      legCapsules.push({ a: rHip, b: rKnee, r: legR });
      if (rAnkle.v > 0.25) legCapsules.push({ a: rKnee, b: rAnkle, r: legR * 0.85 });
    }

    const legs = legCapsules.length > 0 ? { capsules: legCapsules } : null;

    if (!head && !body && !legs) return null;

    return { head, body, legs, isSimulated: false };
  }

  /**
   * Updates the Simulated Practice Bot and builds its identical 3-zone hitbox
   */
  updateBot(dt, canvasW, canvasH, isMovingBot = true) {
    const b = this.bot;
    if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - dt * 5);

    if (!b.alive) {
      b.respawnTimer -= dt;
      if (b.respawnTimer <= 0) {
        b.alive = true;
        b.x = (Math.random() - 0.5) * Math.min(260, canvasW * 0.38);
        b.vx = (Math.random() < 0.5 ? 1 : -1) * (58 + Math.random() * 45);
      }
      return null;
    }

    if (isMovingBot) {
      b.phase += dt * 4.5;
      b.x += b.vx * dt;
      const limit = Math.min(240, canvasW * 0.33);
      if (b.x > limit) {
        b.x = limit;
        b.vx = -Math.abs(b.vx);
      } else if (b.x < -limit) {
        b.x = -limit;
        b.vx = Math.abs(b.vx);
      }
    }

    const unit = Math.min(canvasW, canvasH) * 0.38;
    const cx = canvasW / 2 + b.x - this.camPanX;
    const baseY = canvasH * 0.52 + b.y - this.camPanY;
    const stride = Math.sin(b.phase) * unit * 0.06;
    const bob = Math.abs(Math.cos(b.phase)) * unit * 0.02;

    const headR = unit * 0.135;
    const headCy = baseY - unit * 0.62 - bob;

    const shoulderY = baseY - unit * 0.43 - bob;
    const hipY = baseY + unit * 0.06 - bob;
    const kneeY = baseY + unit * 0.43;
    const footY = baseY + unit * 0.78;

    const shW = unit * 0.25;
    const hipW = unit * 0.18;

    const lShoulder = { x: cx - shW, y: shoulderY };
    const rShoulder = { x: cx + shW, y: shoulderY };
    const lHip = { x: cx - hipW, y: hipY };
    const rHip = { x: cx + hipW, y: hipY };

    const lElbow = { x: cx - shW * 1.32, y: shoulderY + unit * 0.26 + stride * 0.4 };
    const rElbow = { x: cx + shW * 1.32, y: shoulderY + unit * 0.26 - stride * 0.4 };

    const lKnee = { x: cx - hipW * 0.72 + stride * 0.7, y: kneeY };
    const rKnee = { x: cx + hipW * 0.72 - stride * 0.7, y: kneeY };
    const lFoot = { x: cx - hipW * 0.8 + stride, y: footY };
    const rFoot = { x: cx + hipW * 0.8 - stride, y: footY };

    return {
      isSimulated: true,
      cx,
      baseY,
      unit,
      head: { cx, cy: headCy, rx: headR * 0.92, ry: headR * 1.08 },
      body: {
        poly: [lShoulder, rShoulder, rHip, lHip],
        capsules: [
          { a: lShoulder, b: lElbow, r: unit * 0.075 },
          { a: rShoulder, b: rElbow, r: unit * 0.075 },
        ],
      },
      legs: {
        capsules: [
          { a: lHip, b: lKnee, r: unit * 0.09 },
          { a: lKnee, b: lFoot, r: unit * 0.078 },
          { a: rHip, b: rKnee, r: unit * 0.09 },
          { a: rKnee, b: rFoot, r: unit * 0.078 },
        ],
      },
    };
  }

  triggerBotDeath() {
    this.bot.alive = false;
    this.bot.respawnTimer = 1.05;
  }

  triggerBotHit(zone) {
    this.bot.hitFlash = 1.0;
    this.bot.hitZone = zone;
  }

  /**
   * Evaluates whether point (px, py) hits HEAD, BODY, or LEGS across active targets.
   * Priority: head -> body -> legs (fair FPS priority).
   */
  hitTest(px, py, targets) {
    for (const t of targets) {
      if (!t) continue;
      if (t.head && pointInEllipse(px, py, t.head.cx, t.head.cy, t.head.rx, t.head.ry)) {
        return { zone: 'head', target: t };
      }
      if (t.body) {
        if (pointInPoly(px, py, t.body.poly)) {
          return { zone: 'body', target: t };
        }
        for (const c of t.body.capsules) {
          if (pointToSegDist(px, py, c.a, c.b) <= c.r) {
            return { zone: 'body', target: t };
          }
        }
      }
      if (t.legs) {
        for (const c of t.legs.capsules) {
          if (pointToSegDist(px, py, c.a, c.b) <= c.r) {
            return { zone: 'legs', target: t };
          }
        }
      }
    }
    return null;
  }

  /**
   * Samples average RGB of a detected target's torso from the live video frame
   * and matches it to the closest alive opponent's registered shirt color.
   */
  matchTargetToOpponent(target, videoEl, canvasW, canvasH, mirror, aliveOpponents, shirtColors) {
    if (!aliveOpponents || aliveOpponents.length === 0) return null;
    if (aliveOpponents.length === 1) return aliveOpponents[0];
    if (!target || target.isSimulated || !target.body || !videoEl || videoEl.readyState < 2) {
      return aliveOpponents[0];
    }

    try {
      const cw = this._colorCanvas.width;
      const ch = this._colorCanvas.height;
      this._colorCtx.drawImage(videoEl, 0, 0, cw, ch);

      // Compute torso centroid in screen space -> map back to video normalized space
      const poly = target.body.poly;
      const bx = (poly[0].x + poly[1].x + poly[2].x + poly[3].x) / 4;
      const by = (poly[0].y + poly[1].y + poly[2].y + poly[3].y) / 4;

      const vw = videoEl.videoWidth || 1280;
      const vh = videoEl.videoHeight || 720;
      const videoAspect = vw / vh;
      const canvasAspect = canvasW / canvasH;
      let drawW, drawH, offsetX, offsetY;
      if (canvasAspect > videoAspect) {
        drawW = canvasW;
        drawH = canvasW / videoAspect;
        offsetX = 0;
        offsetY = (canvasH - drawH) / 2;
      } else {
        drawH = canvasH;
        drawW = canvasH * videoAspect;
        offsetX = (canvasW - drawW) / 2;
        offsetY = 0;
      }

      let nx = (bx - offsetX) / drawW;
      const ny = (by - offsetY) / drawH;
      if (mirror) nx = 1 - nx;

      const sx = Math.max(2, Math.min(cw - 3, Math.round(nx * cw)));
      const sy = Math.max(2, Math.min(ch - 3, Math.round(ny * ch)));

      // Sample 5x5 patch around torso center
      const patch = this._colorCtx.getImageData(sx - 2, sy - 2, 5, 5).data;
      let r = 0, g = 0, b = 0;
      const count = patch.length / 4;
      for (let i = 0; i < patch.length; i += 4) {
        r += patch[i];
        g += patch[i + 1];
        b += patch[i + 2];
      }
      r /= count;
      g /= count;
      b /= count;

      // Match closest registered opponent shirt color using weighted RGB distance
      let bestOpp = aliveOpponents[0];
      let bestDist = Infinity;
      for (const opp of aliveOpponents) {
        const swatch = shirtColors.find((c) => c.id === opp.shirtColor);
        if (!swatch) continue;
        const [sr, sg, sb] = swatch.rgb;
        const d = Math.hypot((r - sr) * 1.15, (g - sg) * 1.0, (b - sb) * 1.05);
        if (d < bestDist) {
          bestDist = d;
          bestOpp = opp;
        }
      }
      return bestOpp;
    } catch {
      return aliveOpponents[0];
    }
  }

  /**
   * Renders the Practice Range background when not in live camera mode
   */
  renderRangeBackground(ctx, w, h) {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#101b27');
    grad.addColorStop(0.54, '#1b2b3d');
    grad.addColorStop(0.55, '#0d151e');
    grad.addColorStop(1, '#091018');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Horizon line & perspective floor grid (shifts slightly with camPanX/Y)
    const horizonY = h * 0.55 - this.camPanY * 0.45;
    const vanishX = w * 0.5 - this.camPanX * 0.5;

    ctx.save();
    ctx.strokeStyle = 'rgba(0, 245, 212, 0.12)';
    ctx.lineWidth = 1;

    // Perspective vertical rays
    for (let i = -8; i <= 8; i++) {
      ctx.beginPath();
      ctx.moveTo(vanishX + i * 24, horizonY);
      ctx.lineTo(vanishX + i * 190, h);
      ctx.stroke();
    }

    // Horizontal depth lines
    for (let row = 1; row <= 8; row++) {
      const t = Math.pow(row / 8, 1.7);
      const y = horizonY + t * (h - horizonY);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Range wall tactical markings
    ctx.strokeStyle = 'rgba(255, 70, 85, 0.2)';
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    ctx.lineTo(w, horizonY);
    ctx.stroke();

    ctx.fillStyle = 'rgba(236, 232, 225, 0.08)';
    ctx.font = '900 13px "Segoe UI", sans-serif';
    ctx.fillText('VALORANT RANGE // 15M TARGET LANE', 18, horizonY - 12);
    ctx.restore();
  }

  /**
   * Renders a sleek tactical humanoid bot silhouette for Practice Range / AR-Bot mode
   */
  renderSimulatedBot(ctx, target) {
    if (!target || !target.isSimulated) return;
    const flash = this.bot.hitFlash;

    ctx.save();
    // Ground shadow
    if (target.legs && target.legs.capsules.length >= 2) {
      const footY = target.legs.capsules[1].b.y;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
      ctx.beginPath();
      ctx.ellipse(target.cx, footY + 6, target.unit * 0.28, target.unit * 0.06, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw Legs
    if (target.legs) {
      for (const c of target.legs.capsules) {
        drawCapsule(
          ctx,
          c.a,
          c.b,
          c.r * 0.92,
          flash > 0 && this.bot.hitZone === 'legs' ? '#00f5d4' : '#26384a',
          '#4d6a85'
        );
      }
    }

    // Draw Arms
    if (target.body) {
      for (const c of target.body.capsules) {
        drawCapsule(
          ctx,
          c.a,
          c.b,
          c.r * 0.88,
          flash > 0 && this.bot.hitZone === 'body' ? '#ffd166' : '#31475c',
          '#5d7b99'
        );
      }

      // Draw Armor Torso
      ctx.beginPath();
      target.body.poly.forEach((p, idx) => {
        if (idx === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.closePath();
      ctx.fillStyle = flash > 0 && this.bot.hitZone === 'body' ? '#ffd166' : '#2c4154';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#7395b5';
      ctx.stroke();

      // Chest core emblem
      const cx = target.cx;
      const cy = (target.body.poly[0].y + target.body.poly[2].y) / 2;
      ctx.fillStyle = '#ff4655';
      ctx.beginPath();
      ctx.arc(cx, cy - 4, target.unit * 0.045, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw Head + Visor
    if (target.head) {
      const { cx, cy, rx, ry } = target.head;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = flash > 0 && this.bot.hitZone === 'head' ? '#ff4655' : '#3a536b';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#ff4655';
      ctx.stroke();

      // Glowing Bot Visor
      ctx.fillStyle = '#00f5d4';
      ctx.fillRect(cx - rx * 0.65, cy - ry * 0.18, rx * 1.3, ry * 0.34);
    }

    ctx.restore();
  }

  /**
   * Draws color-coded Head / Body / Legs hitboxes & labels on screen
   */
  renderHitboxes(ctx, targets, hoveredZone = null) {
    ctx.save();
    for (const t of targets) {
      if (!t) continue;

      // LEGS (Cyan)
      if (t.legs) {
        const active = hoveredZone === 'legs';
        for (const c of t.legs.capsules) {
          drawCapsule(
            ctx,
            c.a,
            c.b,
            c.r,
            active ? 'rgba(0, 245, 212, 0.30)' : 'rgba(0, 245, 212, 0.12)',
            active ? '#00f5d4' : 'rgba(0, 245, 212, 0.65)'
          );
        }
        const legLbl = t.legs.capsules[0];
        if (legLbl) {
          drawZoneTag(ctx, (legLbl.a.x + legLbl.b.x) / 2, (legLbl.a.y + legLbl.b.y) / 2, '腳 LEGS', '#00f5d4');
        }
      }

      // BODY (Gold/Amber)
      if (t.body) {
        const active = hoveredZone === 'body';
        ctx.beginPath();
        t.body.poly.forEach((p, idx) => {
          if (idx === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        });
        ctx.closePath();
        ctx.fillStyle = active ? 'rgba(255, 209, 102, 0.32)' : 'rgba(255, 209, 102, 0.14)';
        ctx.fill();
        ctx.lineWidth = active ? 2.5 : 1.5;
        ctx.strokeStyle = active ? '#ffd166' : 'rgba(255, 209, 102, 0.8)';
        ctx.stroke();

        const bx = (t.body.poly[0].x + t.body.poly[1].x + t.body.poly[2].x + t.body.poly[3].x) / 4;
        const by = (t.body.poly[0].y + t.body.poly[1].y + t.body.poly[2].y + t.body.poly[3].y) / 4;
        drawZoneTag(ctx, bx, by, '身體 BODY', '#ffd166');
      }

      // HEAD (Valorant Red)
      if (t.head) {
        const active = hoveredZone === 'head';
        const { cx, cy, rx, ry } = t.head;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fillStyle = active ? 'rgba(255, 70, 85, 0.42)' : 'rgba(255, 70, 85, 0.18)';
        ctx.fill();
        ctx.lineWidth = active ? 3 : 2;
        ctx.strokeStyle = '#ff4655';
        ctx.stroke();

        drawZoneTag(ctx, cx, cy - ry - 10, '頭 HEAD', '#ff4655');
      }
    }
    ctx.restore();
  }
}

// ---- Geometry Helpers ----
function dist(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function pointInEllipse(px, py, cx, cy, rx, ry) {
  const dx = (px - cx) / Math.max(1, rx);
  const dy = (py - cy) / Math.max(1, ry);
  return dx * dx + dy * dy <= 1.0;
}

function pointInPoly(px, py, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x, yi = poly[i].y;
    const xj = poly[j].x, yj = poly[j].y;
    const intersect =
      yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-6) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function pointToSegDist(px, py, a, b) {
  const vx = b.x - a.x;
  const vy = b.y - a.y;
  const wx = px - a.x;
  const wy = py - a.y;
  const c1 = vx * wx + vy * wy;
  if (c1 <= 0) return Math.hypot(px - a.x, py - a.y);
  const c2 = vx * vx + vy * vy;
  if (c2 <= c1) return Math.hypot(px - b.x, py - b.y);
  const t = c1 / c2;
  return Math.hypot(px - (a.x + t * vx), py - (a.y + t * vy));
}

function drawCapsule(ctx, a, b, r, fill, stroke) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.lineWidth = r * 2;
  ctx.strokeStyle = fill;
  ctx.stroke();

  ctx.lineWidth = 1.5;
  ctx.strokeStyle = stroke;
  const angle = Math.atan2(b.y - a.y, b.x - a.x);
  ctx.beginPath();
  ctx.arc(a.x, a.y, r, angle + Math.PI / 2, angle + (3 * Math.PI) / 2);
  ctx.arc(b.x, b.y, r, angle - Math.PI / 2, angle + Math.PI / 2);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

function drawZoneTag(ctx, x, y, text, color) {
  ctx.save();
  ctx.font = '800 10px "Segoe UI", sans-serif';
  const tw = ctx.measureText(text).width;
  ctx.fillStyle = 'rgba(10, 16, 24, 0.72)';
  ctx.fillRect(x - tw / 2 - 5, y - 9, tw + 10, 15);
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y - 1);
  ctx.restore();
}
