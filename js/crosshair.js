// Valorant Crosshair Parser, Exporter, Presets & Dynamic Canvas Renderer

const VALORANT_COLORS = {
  0: '#ffffff',
  1: '#00ff00',
  2: '#7fff00',
  3: '#dfff00',
  4: '#ffff00',
  5: '#00ffff',
  6: '#ff00ff',
  7: '#ff2a3c',
};

export const CROSSHAIR_PRESETS = [
  {
    name: 'TenZ 經典青',
    code: '0;P;c;5;h;0;0l;4;0o;2;0a;1;0f;0;1b;0',
  },
  {
    name: '經典綠十字',
    code: '0;P;c;1;h;1;o;0.8;0l;5;0t;2;0o;2;0a;1;0m;1;1b;0',
  },
  {
    name: 'Demon1 紅點',
    code: '0;P;c;7;h;1;d;1;z;3;a;1;0b;0;1b;0',
  },
  {
    name: 'Yay 純白十字',
    code: '0;P;c;0;h;0;0l;4;0t;2;0o;0;0a;1;1b;0',
  },
  {
    name: '動態雙層準星',
    code: '0;P;c;5;h;1;o;0.7;0l;4;0t;2;0o;3;0a;1;0m;1;1b;1;1l;3;1t;2;1o;8;1a;0.6;1m;1',
  },
  {
    name: '狙擊高對比黃',
    code: '0;P;c;4;h;1;t;1;o;1;d;1;z;2;0l;6;0t;2;0o;3;0a;1;1b;0',
  },
];

export function defaultCrosshairConfig() {
  return {
    color: '#00f5d4',
    outlineEnabled: true,
    outlineThickness: 1,
    outlineOpacity: 0.75,
    dotEnabled: false,
    dotSize: 2,
    dotOpacity: 1,
    innerEnabled: true,
    innerLength: 5,
    innerThickness: 2,
    innerOffset: 3,
    innerOpacity: 1,
    innerMoveError: true,
    outerEnabled: false,
    outerLength: 3,
    outerThickness: 2,
    outerOffset: 8,
    outerOpacity: 0.6,
    outerMoveError: true,
    customImageDataUrl: null,
  };
}

/**
 * Parse a real Valorant Crosshair Profile Code (e.g. "0;P;c;5;h;0;0l;4;0o;2;0a;1;1b;0")
 * OR a JSON string into a CrosshairConfig object.
 */
export function parseCrosshairInput(raw) {
  const trimmed = (raw || '').trim();
  if (!trimmed) {
    throw new Error('請輸入準星代碼或 JSON');
  }

  // Try JSON first
  if (trimmed.startsWith('{')) {
    const parsed = JSON.parse(trimmed);
    return { ...defaultCrosshairConfig(), ...parsed, customImageDataUrl: null };
  }

  // Parse Valorant semicolon-separated code
  if (!trimmed.includes(';')) {
    throw new Error('格式無法識別，請貼上 0;P;... 代碼或 JSON');
  }

  const parts = trimmed.split(';').map((s) => s.trim());
  const cfg = {
    ...defaultCrosshairConfig(),
    color: '#ffffff',
    outlineEnabled: true,
    outlineThickness: 1,
    outlineOpacity: 0.5,
    dotEnabled: false,
    dotSize: 2,
    dotOpacity: 1,
    innerEnabled: true,
    innerLength: 6,
    innerThickness: 2,
    innerOffset: 3,
    innerOpacity: 0.8,
    innerMoveError: true,
    outerEnabled: true,
    outerLength: 2,
    outerThickness: 2,
    outerOffset: 10,
    outerOpacity: 0.35,
    outerMoveError: true,
    customImageDataUrl: null,
  };

  // Locate primary crosshair section ("P") if present, otherwise start from index 0
  let i = parts.indexOf('P');
  if (i >= 0) {
    i += 1;
  } else {
    i = 0;
  }

  while (i < parts.length - 1) {
    const key = parts[i];
    if (key === 'A' || key === 'S') {
      // ADS or Sniper section — stop parsing primary section
      break;
    }
    const val = parts[i + 1];
    const num = Number(val);

    switch (key) {
      case 'c':
        if (VALORANT_COLORS[num]) cfg.color = VALORANT_COLORS[num];
        break;
      case 'u': {
        const cleanHex = val.replace(/^#/, '');
        if (/^[0-9a-fA-F]{6,8}$/.test(cleanHex)) {
          cfg.color = '#' + cleanHex.slice(0, 6);
        }
        break;
      }
      case 'h':
        cfg.outlineEnabled = num !== 0;
        break;
      case 't':
        if (!Number.isNaN(num)) cfg.outlineThickness = clamp(num, 1, 6);
        break;
      case 'o':
        if (!Number.isNaN(num)) cfg.outlineOpacity = clamp(num, 0, 1);
        break;
      case 'd':
        cfg.dotEnabled = num !== 0;
        break;
      case 'z':
        if (!Number.isNaN(num)) cfg.dotSize = clamp(num, 1, 8);
        break;
      case 'a':
        if (!Number.isNaN(num)) cfg.dotOpacity = clamp(num, 0, 1);
        break;
      case '0b':
        cfg.innerEnabled = num !== 0;
        break;
      case '0l':
        if (!Number.isNaN(num)) cfg.innerLength = clamp(num, 0, 20);
        break;
      case '0t':
        if (!Number.isNaN(num)) cfg.innerThickness = clamp(num, 1, 10);
        break;
      case '0o':
        if (!Number.isNaN(num)) cfg.innerOffset = clamp(num, 0, 20);
        break;
      case '0a':
        if (!Number.isNaN(num)) cfg.innerOpacity = clamp(num, 0, 1);
        break;
      case '0m':
        cfg.innerMoveError = num !== 0;
        break;
      case '1b':
        cfg.outerEnabled = num !== 0;
        break;
      case '1l':
        if (!Number.isNaN(num)) cfg.outerLength = clamp(num, 0, 20);
        break;
      case '1t':
        if (!Number.isNaN(num)) cfg.outerThickness = clamp(num, 1, 10);
        break;
      case '1o':
        if (!Number.isNaN(num)) cfg.outerOffset = clamp(num, 0, 20);
        break;
      case '1a':
        if (!Number.isNaN(num)) cfg.outerOpacity = clamp(num, 0, 1);
        break;
      case '1m':
        cfg.outerMoveError = num !== 0;
        break;
      default:
        break;
    }
    i += 2;
  }

  return cfg;
}

export function exportValorantCode(cfg) {
  const hex = (cfg.color || '#00f5d4').replace('#', '').toUpperCase() + 'FF';
  const tokens = [
    '0', 'P',
    'c', '8',
    'u', hex,
    'h', cfg.outlineEnabled ? '1' : '0',
    't', String(cfg.outlineThickness),
    'o', String(cfg.outlineOpacity),
    'd', cfg.dotEnabled ? '1' : '0',
    'z', String(cfg.dotSize),
    'a', String(cfg.dotOpacity),
    '0b', cfg.innerEnabled ? '1' : '0',
    '0l', String(cfg.innerLength),
    '0t', String(cfg.innerThickness),
    '0o', String(cfg.innerOffset),
    '0a', String(cfg.innerOpacity),
    '0m', cfg.innerMoveError ? '1' : '0',
    '1b', cfg.outerEnabled ? '1' : '0',
  ];
  if (cfg.outerEnabled) {
    tokens.push(
      '1l', String(cfg.outerLength),
      '1t', String(cfg.outerThickness),
      '1o', String(cfg.outerOffset),
      '1a', String(cfg.outerOpacity),
      '1m', cfg.outerMoveError ? '1' : '0',
    );
  }
  return tokens.join(';');
}

export function drawCrosshair(canvas, cfg, dynamicSpreadPx = 0) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  if (cfg.customImageDataUrl) {
    return;
  }

  const cx = Math.floor(w / 2);
  const cy = Math.floor(h / 2);

  // Scale slightly so crisp on mobile retina
  const scale = 1.65;

  const drawRectWithOutline = (x, y, rw, rh, opacity) => {
    if (rw <= 0 || rh <= 0 || opacity <= 0) return;
    if (cfg.outlineEnabled) {
      const ot = Math.max(1, cfg.outlineThickness);
      ctx.fillStyle = `rgba(0, 0, 0, ${cfg.outlineOpacity})`;
      ctx.fillRect(
        Math.round(x - ot),
        Math.round(y - ot),
        Math.round(rw + ot * 2),
        Math.round(rh + ot * 2)
      );
    }
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.fillStyle = cfg.color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(rw), Math.round(rh));
    ctx.restore();
  };

  const drawFourLines = (len, thick, offset, opacity, applySpread) => {
    const l = len * scale;
    const t = Math.max(1, thick * scale);
    const gap = offset * scale + (applySpread ? dynamicSpreadPx : 0);
    // Top
    drawRectWithOutline(cx - t / 2, cy - gap - l, t, l, opacity);
    // Bottom
    drawRectWithOutline(cx - t / 2, cy + gap, t, l, opacity);
    // Left
    drawRectWithOutline(cx - gap - l, cy - t / 2, l, t, opacity);
    // Right
    drawRectWithOutline(cx + gap, cy - t / 2, l, t, opacity);
  };

  // Outer Lines
  if (cfg.outerEnabled && cfg.outerLength > 0) {
    drawFourLines(
      cfg.outerLength,
      cfg.outerThickness,
      cfg.outerOffset,
      cfg.outerOpacity,
      cfg.outerMoveError
    );
  }

  // Inner Lines
  if (cfg.innerEnabled && cfg.innerLength > 0) {
    drawFourLines(
      cfg.innerLength,
      cfg.innerThickness,
      cfg.innerOffset,
      cfg.innerOpacity,
      cfg.innerMoveError
    );
  }

  // Center Dot
  if (cfg.dotEnabled && cfg.dotSize > 0) {
    const ds = Math.max(2, cfg.dotSize * scale);
    drawRectWithOutline(cx - ds / 2, cy - ds / 2, ds, ds, cfg.dotOpacity);
  }
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}
