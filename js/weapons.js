// Valorant-Inspired Weapons, Damage Tables & First-Person SVG Viewmodels

export const WEAPONS = {
  vandal: {
    id: 'vandal',
    name: 'VANDAL 暴徒',
    auto: true,
    rpm: 585, // 9.75 rounds/sec
    magSize: 25,
    reloadTime: 1.45,
    damage: { head: 160, body: 40, legs: 34 },
    recoilPerShot: 6.5,
    maxSpraySpread: 38,
    moveSpreadMult: 1.0,
    kickY: 16,
    kickRot: 4.5,
    svg: `
      <svg viewBox="0 0 460 320" fill="none" xmlns="http://www.w3.org/2000/svg">
        <!-- Barrel & Muzzle Brake -->
        <path d="M52 108 L158 134 L152 150 L46 122 Z" fill="#1b232c" stroke="#3c4c5e" stroke-width="2"/>
        <path d="M36 102 L60 108 L54 126 L30 118 Z" fill="#2c3845" stroke="#ff4655" stroke-width="1.5"/>
        <!-- Handguard & Rails -->
        <path d="M128 118 L272 154 L254 202 L114 156 Z" fill="#25313e" stroke="#4c6178" stroke-width="2"/>
        <path d="M148 124 L256 150 L250 163 L142 136 Z" fill="#131a22"/>
        <!-- Glowing Valorant Red Accent Stripe -->
        <path d="M168 148 L276 177 L270 189 L162 159 Z" fill="#ff4655"/>
        <!-- Receiver Body -->
        <path d="M240 144 L402 186 L378 264 L218 208 Z" fill="#1c2530" stroke="#53687e" stroke-width="2"/>
        <!-- Top Rail & Holo Sight -->
        <path d="M226 135 L332 162 L326 174 L220 146 Z" fill="#111820"/>
        <path d="M254 122 L302 134 L296 156 L248 144 Z" fill="#222e3a" stroke="#00f5d4" stroke-width="1.8"/>
        <ellipse cx="274" cy="139" rx="14" ry="8" fill="rgba(0,245,212,0.18)" stroke="#00f5d4" stroke-width="1.5"/>
        <circle cx="274" cy="139" r="2.2" fill="#ff4655"/>
        <!-- Curved Magazine -->
        <path d="M214 204 L256 218 L234 298 L194 282 Z" fill="#161e27" stroke="#3d4e60" stroke-width="2"/>
        <path d="M218 232 L245 241" stroke="#ff4655" stroke-width="3"/>
        <!-- Tactical Gloved Support Hand (Front) -->
        <path d="M165 168 C154 185 162 210 184 218 L214 226 C226 210 222 186 206 176 Z" fill="#202833" stroke="#56687a" stroke-width="2"/>
        <path d="M174 182 L202 191 M172 195 L199 204" stroke="#0f151c" stroke-width="3" stroke-linecap="round"/>
        <!-- Trigger Grip & Rear Gloved Hand -->
        <path d="M306 238 L368 258 L410 320 L328 320 L294 268 Z" fill="#1e2630" stroke="#5b6e82" stroke-width="2"/>
        <path d="M320 264 L362 278 L382 320 L336 320 Z" fill="#ff4655" opacity="0.22"/>
        <!-- Stock & Arm Sleeve -->
        <path d="M376 202 L460 228 L460 320 L386 320 L358 258 Z" fill="#141c24" stroke="#364657" stroke-width="2"/>
      </svg>
    `,
  },

  phantom: {
    id: 'phantom',
    name: 'PHANTOM 幻象',
    auto: true,
    rpm: 660, // 11 rounds/sec
    magSize: 30,
    reloadTime: 1.35,
    damage: { head: 156, body: 39, legs: 33 },
    recoilPerShot: 5.2,
    maxSpraySpread: 32,
    moveSpreadMult: 0.92,
    kickY: 12,
    kickRot: 3.4,
    svg: `
      <svg viewBox="0 0 460 320" fill="none" xmlns="http://www.w3.org/2000/svg">
        <!-- Integrated Silencer -->
        <path d="M18 96 L156 134 L148 156 L10 116 Z" fill="#141b24" stroke="#00f5d4" stroke-width="1.6"/>
        <path d="M44 106 L52 126 M74 114 L82 134 M104 123 L112 143" stroke="#2c3e50" stroke-width="2.5"/>
        <!-- Sleek Polymer Handguard -->
        <path d="M138 122 L286 162 L270 208 L124 160 Z" fill="#1f2c3a" stroke="#4f6780" stroke-width="2"/>
        <path d="M156 146 L278 180 L273 190 L151 155 Z" fill="#00f5d4"/>
        <!-- Upper Receiver -->
        <path d="M244 148 L406 192 L382 268 L224 214 Z" fill="#18222d" stroke="#53687e" stroke-width="2"/>
        <!-- Low-profile Reflex Sight -->
        <path d="M250 130 L306 146 L298 164 L244 148 Z" fill="#101820" stroke="#00f5d4" stroke-width="1.6"/>
        <circle cx="275" cy="147" r="2.5" fill="#00f5d4"/>
        <!-- Straight Tactical Mag -->
        <path d="M222 208 L262 222 L248 292 L208 278 Z" fill="#121a22" stroke="#3d4e60" stroke-width="2"/>
        <!-- Front Glove -->
        <path d="M170 172 C158 190 166 212 190 220 L218 228 C230 212 226 188 210 178 Z" fill="#202833" stroke="#56687a" stroke-width="2"/>
        <!-- Rear Grip & Arm -->
        <path d="M308 240 L372 260 L414 320 L330 320 L296 270 Z" fill="#1e2630" stroke="#5b6e82" stroke-width="2"/>
        <path d="M378 206 L460 232 L460 320 L388 320 L362 260 Z" fill="#141c24" stroke="#364657" stroke-width="2"/>
      </svg>
    `,
  },

  sheriff: {
    id: 'sheriff',
    name: 'SHERIFF 神射',
    auto: false,
    rpm: 240, // 4 rounds/sec semi-auto
    magSize: 6,
    reloadTime: 1.5,
    damage: { head: 159, body: 55, legs: 46 },
    recoilPerShot: 14,
    maxSpraySpread: 44,
    moveSpreadMult: 1.15,
    kickY: 28,
    kickRot: 11.5,
    svg: `
      <svg viewBox="0 0 460 320" fill="none" xmlns="http://www.w3.org/2000/svg">
        <!-- Heavy Hexagonal Revolver Barrel -->
        <path d="M98 110 L254 146 L244 188 L88 144 Z" fill="#222d39" stroke="#6d8299" stroke-width="2"/>
        <path d="M104 128 L244 162 L241 172 L100 137 Z" fill="#ffd166"/>
        <!-- Front Sight -->
        <path d="M108 100 L124 104 L120 116 L104 112 Z" fill="#ff4655"/>
        <!-- Revolver Cylinder -->
        <ellipse cx="268" cy="182" rx="34" ry="28" fill="#161e27" stroke="#64788c" stroke-width="2.5"/>
        <circle cx="258" cy="176" r="6" fill="#0d131a"/>
        <circle cx="276" cy="172" r="6" fill="#0d131a"/>
        <circle cx="268" cy="192" r="6" fill="#0d131a"/>
        <!-- Frame & Hammer -->
        <path d="M276 154 L344 176 L326 232 L254 206 Z" fill="#1c2530" stroke="#53687e" stroke-width="2"/>
        <path d="M332 162 L352 154 L348 176 Z" fill="#ff4655"/>
        <!-- Heavy Grip & Tactical Glove -->
        <path d="M294 214 L362 238 L402 320 L318 320 L282 252 Z" fill="#232c37" stroke="#65788c" stroke-width="2"/>
        <path d="M300 228 L352 246 L364 282 L310 264 Z" fill="#151c24" stroke="#47586b" stroke-width="1.5"/>
        <path d="M352 246 L460 286 L460 320 L376 320 Z" fill="#141c24"/>
      </svg>
    `,
  },
};

export class WeaponController {
  constructor() {
    this.weapon = WEAPONS.vandal;
    this.ammo = this.weapon.magSize;
    this.reloading = false;
    this.reloadProgress = 0;
    this.lastShotTs = 0;
    this.sprayCount = 0;
    this.sprayDecayTimer = 0;
    this.recoilVisual = 0;
    this.hand = localStorage.getItem('valo_ar_hand') || 'right'; // 'right' | 'left'
  }

  selectWeapon(id) {
    if (!WEAPONS[id] || this.weapon.id === id) return;
    this.weapon = WEAPONS[id];
    this.ammo = this.weapon.magSize;
    this.reloading = false;
    this.reloadProgress = 0;
    this.sprayCount = 0;
  }

  toggleHand() {
    this.hand = this.hand === 'right' ? 'left' : 'right';
    localStorage.setItem('valo_ar_hand', this.hand);
    return this.hand;
  }

  startReload(onSound) {
    if (this.reloading || this.ammo >= this.weapon.magSize) return false;
    this.reloading = true;
    this.reloadProgress = 0;
    this.sprayCount = 0;
    if (onSound) onSound();
    return true;
  }

  update(dt) {
    // Reload timer
    if (this.reloading) {
      this.reloadProgress += dt / this.weapon.reloadTime;
      if (this.reloadProgress >= 1) {
        this.reloading = false;
        this.reloadProgress = 0;
        this.ammo = this.weapon.magSize;
      }
    }

    // Spray recovery
    if (this.sprayCount > 0) {
      this.sprayDecayTimer -= dt;
      if (this.sprayDecayTimer <= 0) {
        this.sprayCount = Math.max(0, this.sprayCount - dt * 11);
      }
    }

    // Visual recoil spring recovery
    this.recoilVisual = Math.max(0, this.recoilVisual - dt * 9.5);
  }

  canFire(now) {
    if (this.reloading) return false;
    const minIntervalMs = 60000 / this.weapon.rpm;
    return now - this.lastShotTs >= minIntervalMs;
  }

  /**
   * Fires a bullet and calculates exact screen impact point relative to screen center (cx, cy).
   * - If stationary & first shot: impact === (cx, cy) (dead center!).
   * - If moving: large movement spread offsets bullet significantly from crosshair!
   */
  fire(cx, cy, movementSpreadPx) {
    const now = performance.now();
    if (!this.canFire(now)) return null;

    if (this.ammo <= 0) {
      this.lastShotTs = now;
      return { empty: true };
    }

    this.lastShotTs = now;
    this.ammo -= 1;

    // 1. Spray recoil (0 on first bullet if recovered)
    const sprayLevel = Math.min(this.weapon.maxSpraySpread, this.sprayCount * this.weapon.recoilPerShot);
    let sprayX = 0;
    let sprayY = 0;
    if (this.sprayCount >= 0.8) {
      // Valorant-style upward climb + horizontal sway after initial accurate tap
      sprayY = -sprayLevel * (0.7 + Math.random() * 0.45);
      sprayX = (Math.random() - 0.5) * sprayLevel * 1.15;
    }

    // 2. Movement displacement inaccuracy (the core mechanic!)
    const moveSpread = movementSpreadPx * this.weapon.moveSpreadMult;
    let moveX = 0;
    let moveY = 0;
    const hadMoveError = moveSpread > 1;
    if (hadMoveError) {
      const angle = Math.random() * Math.PI * 2;
      // Biased toward outer ring so moving shots visibly stray away from center crosshair!
      const radius = moveSpread * (0.45 + Math.random() * 0.65);
      moveX = Math.cos(angle) * radius;
      moveY = Math.sin(angle) * radius;
    }

    this.sprayCount = Math.min(12, this.sprayCount + 1);
    this.sprayDecayTimer = 0.24;
    this.recoilVisual = 1.0;

    return {
      empty: false,
      impactX: cx + sprayX + moveX,
      impactY: cy + sprayY + moveY,
      hadMoveError,
      moveSpread,
      sprayLevel,
      weapon: this.weapon,
    };
  }
}
