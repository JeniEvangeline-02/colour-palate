/* ==========================================================================
   Chroma – Accurate Colour Conversion & Harmony Generation Utilities
   ========================================================================== */

(function (global) {
  'use strict';

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function wrapHue(hue) {
    return ((hue % 360) + 360) % 360;
  }

  function normalizeHex(input) {
    if (typeof input !== 'string') return null;
    let hex = input.trim().replace(/^#/, '').toUpperCase();
    if (/^[0-9A-F]{3}$/.test(hex)) {
      hex = hex
        .split('')
        .map((c) => c + c)
        .join('');
    }
    if (!/^[0-9A-F]{6}$/.test(hex)) return null;
    return `#${hex}`;
  }

  function hexToRgb(hex) {
    const clean = normalizeHex(hex);
    if (!clean) return { r: 0, g: 0, b: 0 };
    const value = parseInt(clean.slice(1), 16);
    return {
      r: (value >> 16) & 255,
      g: (value >> 8) & 255,
      b: value & 255,
    };
  }

  function rgbToHex(r, g, b) {
    const toHex = (n) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0');
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
  }

  function rgbToHsl(r, g, b) {
    const rn = r / 255;
    const gn = g / 255;
    const bn = b / 255;

    const max = Math.max(rn, gn, bn);
    const min = Math.min(rn, gn, bn);
    const delta = max - min;

    let h = 0;
    let s = 0;
    const l = (max + min) / 2;

    if (delta !== 0) {
      s = l > 0.5 ? delta / (2 - max - min) : delta / (max + min);
      switch (max) {
        case rn:
          h = ((gn - bn) / delta + (gn < bn ? 6 : 0)) * 60;
          break;
        case gn:
          h = ((bn - rn) / delta + 2) * 60;
          break;
        case bn:
          h = ((rn - gn) / delta + 4) * 60;
          break;
      }
    }

    return {
      h: Math.round(wrapHue(h)),
      s: Math.round(s * 100),
      l: Math.round(l * 100),
    };
  }

  function hslToRgb(h, s, l) {
    const hn = wrapHue(h) / 360;
    const sn = clamp(s, 0, 100) / 100;
    const ln = clamp(l, 0, 100) / 100;

    if (sn === 0) {
      const gray = Math.round(ln * 255);
      return { r: gray, g: gray, b: gray };
    }

    const q = ln < 0.5 ? ln * (1 + sn) : ln + sn - ln * sn;
    const p = 2 * ln - q;

    const hue2rgb = (t) => {
      let tv = t;
      if (tv < 0) tv += 1;
      if (tv > 1) tv -= 1;
      if (tv < 1 / 6) return p + (q - p) * 6 * tv;
      if (tv < 1 / 2) return q;
      if (tv < 2 / 3) return p + (q - p) * (2 / 3 - tv) * 6;
      return p;
    };

    return {
      r: Math.round(hue2rgb(hn + 1 / 3) * 255),
      g: Math.round(hue2rgb(hn) * 255),
      b: Math.round(hue2rgb(hn - 1 / 3) * 255),
    };
  }

  function hslToHex(h, s, l) {
    const { r, g, b } = hslToRgb(h, s, l);
    return rgbToHex(r, g, b);
  }

  function hexToHsl(hex) {
    const { r, g, b } = hexToRgb(hex);
    return rgbToHsl(r, g, b);
  }

  function formatRgb(hex) {
    const { r, g, b } = hexToRgb(hex);
    return `rgb(${r}, ${g}, ${b})`;
  }

  function formatHsl(hex) {
    const { h, s, l } = hexToHsl(hex);
    return `hsl(${h}, ${s}%, ${l}%)`;
  }

  // Relative luminance per WCAG 2.1
  function getLuminance(hex) {
    const { r, g, b } = hexToRgb(hex);
    const channel = (v) => {
      const c = v / 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
  }

  function getContrastRatio(hexA, hexB) {
    const lumA = getLuminance(hexA);
    const lumB = getLuminance(hexB);
    const lighter = Math.max(lumA, lumB);
    const darker = Math.min(lumA, lumB);
    return (lighter + 0.05) / (darker + 0.05);
  }

  function getBestTextContrast(hex) {
    const whiteRatio = getContrastRatio(hex, '#FFFFFF');
    const darkRatio = getContrastRatio(hex, '#0F1219');
    if (whiteRatio >= darkRatio) {
      return { theme: 'on-dark', ratio: whiteRatio.toFixed(1), label: `W ${whiteRatio.toFixed(1)}:1` };
    }
    return { theme: 'on-light', ratio: darkRatio.toFixed(1), label: `B ${darkRatio.toFixed(1)}:1` };
  }

  function getToneLabel(hex) {
    const { h, s, l } = hexToHsl(hex);
    if (l >= 92) return 'Snow Tint';
    if (l <= 10) return 'Deep Obsidian';
    if (s <= 10) {
      if (l >= 70) return 'Silver Mist';
      if (l >= 40) return 'Slate Neutral';
      return 'Charcoal';
    }

    let family = 'Rose';
    if (h < 15 || h >= 345) family = 'Crimson';
    else if (h < 40) family = 'Coral';
    else if (h < 62) family = 'Amber';
    else if (h < 85) family = 'Chartreuse';
    else if (h < 145) family = 'Emerald';
    else if (h < 178) family = 'Teal';
    else if (h < 208) family = 'Cyan';
    else if (h < 245) family = 'Cobalt';
    else if (h < 278) family = 'Violet';
    else if (h < 312) family = 'Orchid';
    else family = 'Magenta';

    let depth = 'Vivid';
    if (l >= 78) depth = 'Soft';
    else if (l >= 64) depth = 'Bright';
    else if (l <= 28) depth = 'Deep';
    else if (s <= 40) depth = 'Muted';

    return `${depth} ${family}`;
  }

  function randomRange(min, max) {
    return min + Math.random() * (max - min);
  }

  function randomInt(min, max) {
    return Math.floor(randomRange(min, max + 1));
  }

  // Generate 5 designer-grade random colours with balanced luminance curve
  function generateRandomPalette() {
    const seedHue = randomInt(0, 359);
    const strategies = ['split', 'editorial', 'sunset', 'jewel', 'pastel'];
    const strategy = strategies[randomInt(0, strategies.length - 1)];

    if (strategy === 'editorial') {
      const accentHue = wrapHue(seedHue + randomInt(140, 210));
      return [
        hslToHex(seedHue, randomInt(25, 45), randomInt(14, 22)),
        hslToHex(seedHue, randomInt(45, 72), randomInt(34, 46)),
        hslToHex(wrapHue(seedHue + randomInt(18, 42)), randomInt(55, 82), randomInt(54, 66)),
        hslToHex(accentHue, randomInt(68, 88), randomInt(56, 68)),
        hslToHex(accentHue, randomInt(28, 48), randomInt(84, 92)),
      ];
    }

    if (strategy === 'pastel') {
      const step = randomInt(28, 56);
      return Array.from({ length: 5 }, (_, i) =>
        hslToHex(
          wrapHue(seedHue + i * step + randomInt(-6, 6)),
          randomInt(56, 82),
          clamp(52 + (i - 1) * 9 + randomInt(-4, 4), 38, 88)
        )
      );
    }

    if (strategy === 'jewel') {
      const offsets = [0, 28, 125, 195, 290];
      return offsets.map((off, i) =>
        hslToHex(
          wrapHue(seedHue + off + randomInt(-8, 8)),
          randomInt(58, 86),
          [22, 38, 52, 64, 80][i] + randomInt(-4, 4)
        )
      );
    }

    if (strategy === 'sunset') {
      const dir = Math.random() > 0.5 ? 1 : -1;
      const step = randomInt(22, 36);
      return Array.from({ length: 5 }, (_, i) =>
        hslToHex(
          wrapHue(seedHue + dir * i * step),
          randomInt(68, 92) - i * 4,
          [24, 40, 56, 68, 84][i] + randomInt(-3, 3)
        )
      );
    }

    // Default split harmony
    const offsets = [0, 32, 180, 212, 150];
    return offsets.map((off, i) =>
      hslToHex(
        wrapHue(seedHue + off + randomInt(-8, 8)),
        clamp(randomInt(52, 86), 35, 92),
        [28, 52, 60, 44, 82][i] + randomInt(-5, 5)
      )
    );
  }

  function generateHarmonyPalette(baseHex, mode) {
    const cleanBase = normalizeHex(baseHex) || '#7C3AED';
    const { h, s, l } = hexToHsl(cleanBase);

    const sat = clamp(s, 18, 92);
    const light = clamp(l, 22, 78);

    switch (mode) {
      case 'complementary': {
        const comp = wrapHue(h + 180);
        return [
          hslToHex(h, clamp(sat + 6, 20, 95), clamp(light - 22, 14, 34)),
          cleanBase,
          hslToHex(h, clamp(sat - 16, 15, 78), clamp(light + 22, 68, 88)),
          hslToHex(comp, clamp(sat + 4, 30, 94), clamp(light, 36, 62)),
          hslToHex(comp, clamp(sat - 8, 22, 85), clamp(light - 16, 18, 42)),
        ];
      }

      case 'analogous': {
        return [
          hslToHex(wrapHue(h - 48), clamp(sat - 4, 22, 90), clamp(light - 10, 20, 62)),
          hslToHex(wrapHue(h - 24), clamp(sat + 4, 28, 94), clamp(light + 6, 30, 74)),
          cleanBase,
          hslToHex(wrapHue(h + 24), clamp(sat + 6, 28, 94), clamp(light + 4, 28, 74)),
          hslToHex(wrapHue(h + 48), clamp(sat - 6, 20, 88), clamp(light + 18, 46, 86)),
        ];
      }

      case 'triadic': {
        const t1 = wrapHue(h + 120);
        const t2 = wrapHue(h + 240);
        return [
          hslToHex(h, clamp(sat - 8, 20, 86), clamp(light - 20, 14, 36)),
          cleanBase,
          hslToHex(t1, clamp(sat, 36, 92), clamp(light + 4, 36, 66)),
          hslToHex(t2, clamp(sat, 36, 92), clamp(light + 2, 34, 66)),
          hslToHex(t1, clamp(sat - 18, 20, 74), clamp(light + 26, 76, 90)),
        ];
      }

      case 'monochromatic': {
        return [
          hslToHex(h, clamp(sat + 8, 16, 92), 18),
          hslToHex(h, clamp(sat + 4, 16, 90), 34),
          cleanBase,
          hslToHex(h, clamp(sat - 6, 14, 86), 70),
          hslToHex(h, clamp(sat - 18, 10, 72), 88),
        ];
      }

      case 'random':
      default:
        return generateRandomPalette();
    }
  }

  const ADJECTIVES = [
    'Midnight', 'Electric', 'Velvet', 'Solar', 'Nordic', 'Neon',
    'Amber', 'Aurora', 'Obsidian', 'Prism', 'Coastal', 'Lush',
    'Cosmic', 'Studio', 'Muted', 'Silk',
  ];

  const NOUNS = [
    'Bloom', 'Pulse', 'Horizon', 'Drift', 'Glow', 'Echo',
    'Mist', 'Forge', 'Spark', 'Canvas', 'Dusk', 'Wave',
    'Aura', 'Flux', 'Story', 'Harmony',
  ];

  function generatePaletteName(mode) {
    const adj = ADJECTIVES[randomInt(0, ADJECTIVES.length - 1)];
    const noun = NOUNS[randomInt(0, NOUNS.length - 1)];
    const modeLabel = mode.charAt(0).toUpperCase() + mode.slice(1);
    return `${adj} ${noun} · ${modeLabel}`;
  }

  const MODE_LABELS = {
    random: 'Random Harmony',
    complementary: 'Complementary Scheme',
    analogous: 'Analogous Scheme',
    triadic: 'Triadic Scheme',
    monochromatic: 'Monochromatic Scheme',
  };

  global.ColorUtils = {
    normalizeHex,
    hexToRgb,
    rgbToHex,
    rgbToHsl,
    hslToRgb,
    hslToHex,
    hexToHsl,
    formatRgb,
    formatHsl,
    getLuminance,
    getContrastRatio,
    getBestTextContrast,
    getToneLabel,
    generateRandomPalette,
    generateHarmonyPalette,
    generatePaletteName,
    MODE_LABELS,
  };
})(window);
