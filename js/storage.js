/* ==========================================================================
   Chroma – Safe localStorage Persistence Layer
   ========================================================================== */

(function (global) {
  'use strict';

  const STORAGE_KEYS = {
    SAVED_PALETTES: 'chroma_saved_palettes_v1',
    LOCKED_COLORS: 'chroma_locked_colors_v1',
    ACTIVE_PALETTE: 'chroma_active_palette_v1',
    SETTINGS: 'chroma_settings_v1',
  };

  function readJson(key, fallback) {
    try {
      const raw = global.localStorage.getItem(key);
      if (!raw) return fallback;
      return JSON.parse(raw);
    } catch {
      return fallback;
    }
  }

  function writeJson(key, value) {
    try {
      global.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }

  function getSavedPalettes() {
    const data = readJson(STORAGE_KEYS.SAVED_PALETTES, []);
    return Array.isArray(data) ? data : [];
  }

  function savePalettes(palettes) {
    return writeJson(STORAGE_KEYS.SAVED_PALETTES, palettes);
  }

  // Stores an array of 5 entries: either a valid HEX string (locked) or null (unlocked)
  function getLockedColors() {
    const data = readJson(STORAGE_KEYS.LOCKED_COLORS, [null, null, null, null, null]);
    if (!Array.isArray(data) || data.length !== 5) {
      return [null, null, null, null, null];
    }
    return data.map((item) => (typeof item === 'string' ? global.ColorUtils.normalizeHex(item) : null));
  }

  function saveLockedColors(colors) {
    const locked = colors.map((c) => (c.locked ? global.ColorUtils.normalizeHex(c.hex) : null));
    return writeJson(STORAGE_KEYS.LOCKED_COLORS, locked);
  }

  function getActivePalette() {
    const data = readJson(STORAGE_KEYS.ACTIVE_PALETTE, null);
    if (!Array.isArray(data) || data.length !== 5) return null;
    const valid = data.every((c) => c && typeof c.hex === 'string' && global.ColorUtils.normalizeHex(c.hex));
    if (!valid) return null;
    return data.map((c) => ({
      hex: global.ColorUtils.normalizeHex(c.hex),
      locked: Boolean(c.locked),
    }));
  }

  function saveActivePalette(colors) {
    saveLockedColors(colors);
    return writeJson(STORAGE_KEYS.ACTIVE_PALETTE, colors);
  }

  function getSettings() {
    const defaults = { mode: 'random', baseColor: '#7C3AED' };
    const data = readJson(STORAGE_KEYS.SETTINGS, defaults);
    return {
      mode: data && typeof data.mode === 'string' ? data.mode : defaults.mode,
      baseColor: global.ColorUtils.normalizeHex(data && data.baseColor) || defaults.baseColor,
    };
  }

  function saveSettings(settings) {
    return writeJson(STORAGE_KEYS.SETTINGS, settings);
  }

  global.ChromaStorage = {
    getSavedPalettes,
    savePalettes,
    getLockedColors,
    saveLockedColors,
    getActivePalette,
    saveActivePalette,
    getSettings,
    saveSettings,
  };
})(window);
