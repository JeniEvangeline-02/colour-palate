/* ==========================================================================
   Chroma – Application Controller
   ========================================================================== */

(function () {
  'use strict';

  const { ColorUtils, ChromaStorage, ChromaComponents } = window;

  // DOM Elements
  const dom = {
    paletteGrid: document.getElementById('paletteGrid'),
    gradientRibbon: document.getElementById('gradientRibbon'),
    savedGrid: document.getElementById('savedGrid'),
    savedSection: document.getElementById('savedSection'),
    savedCountBadge: document.getElementById('savedCountBadge'),
    savedSectionCount: document.getElementById('savedSectionCount'),
    clearSavedBtn: document.getElementById('clearSavedBtn'),
    scrollToSavedBtn: document.getElementById('scrollToSavedBtn'),
    harmonyModes: document.getElementById('harmonyModes'),
    baseColorPicker: document.getElementById('baseColorPicker'),
    baseColorSwatch: document.getElementById('baseColorSwatch'),
    baseHexInput: document.getElementById('baseHexInput'),
    applyBaseBtn: document.getElementById('applyBaseBtn'),
    activeModeLabel: document.getElementById('activeModeLabel'),
    lockedCountLabel: document.getElementById('lockedCountLabel'),
    copyAllBtn: document.getElementById('copyAllBtn'),
    savePaletteBtn: document.getElementById('savePaletteBtn'),
    generateBtn: document.getElementById('generateBtn'),
    toastContainer: document.getElementById('toastContainer'),
  };

  // Application State
  const initialSettings = ChromaStorage.getSettings();
  const state = {
    mode: ColorUtils.MODE_LABELS[initialSettings.mode] ? initialSettings.mode : 'random',
    baseColor: initialSettings.baseColor,
    colors: [],
    savedPalettes: ChromaStorage.getSavedPalettes(),
  };

  // Clipboard helper with reliable fallback for local/sandboxed environments
  async function copyToClipboard(text) {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        // Fall through to execCommand fallback
      }
    }
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.left = '-9999px';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const success = document.execCommand('copy');
      textarea.remove();
      return success;
    } catch {
      return false;
    }
  }

  function toast(message, options) {
    ChromaComponents.showToast(dom.toastContainer, message, options);
  }

  async function handleCopyValue(value, label = 'HEX') {
    const ok = await copyToClipboard(value);
    const swatchColor = label === 'HEX' ? ColorUtils.normalizeHex(value) : null;
    if (ok) {
      toast(`Copied ${label}: ${value}`, { color: swatchColor, type: 'success' });
    } else {
      toast(`Copy failed — please copy manually`, { type: 'warning' });
    }
  }

  async function handleCopyAll(hexList) {
    const list = hexList || state.colors.map((c) => c.hex);
    const formatted = list.join(', ');
    const ok = await copyToClipboard(formatted);
    if (ok) {
      toast(`All 5 HEX codes copied!`, { type: 'success' });
    } else {
      toast(`Could not copy palette codes`, { type: 'warning' });
    }
  }

  async function handleCopyGradient() {
    const hexes = state.colors.map((c) => c.hex);
    const css = `background: linear-gradient(90deg, ${hexes.join(', ')});`;
    const ok = await copyToClipboard(css);
    if (ok) {
      toast(`CSS linear-gradient copied!`, { type: 'success' });
    }
  }

  // Initialization of palette colours honoring any saved locks
  function initColors() {
    const storedActive = ChromaStorage.getActivePalette();
    const storedLocks = ChromaStorage.getLockedColors();

    if (storedActive) {
      state.colors = storedActive.map((item, i) => ({
        hex: storedLocks[i] || item.hex,
        locked: Boolean(storedLocks[i] || item.locked),
      }));
      return;
    }

    const generated =
      state.mode === 'random'
        ? ColorUtils.generateRandomPalette()
        : ColorUtils.generateHarmonyPalette(state.baseColor, state.mode);

    state.colors = generated.map((hex, i) => ({
      hex: storedLocks[i] || hex,
      locked: Boolean(storedLocks[i]),
    }));

    ChromaStorage.saveActivePalette(state.colors);
  }

  function generateNewPalette({ forceMode = null, announce = false } = {}) {
    const activeMode = forceMode || state.mode;
    const allLocked = state.colors.length === 5 && state.colors.every((c) => c.locked);

    if (allLocked) {
      toast(`All 5 colours are locked. Unlock one to regenerate.`, { type: 'warning' });
      return;
    }

    const generated =
      activeMode === 'random'
        ? ColorUtils.generateRandomPalette()
        : ColorUtils.generateHarmonyPalette(state.baseColor, activeMode);

    state.colors = state.colors.map((current, i) => {
      if (current.locked) return current;
      return { hex: generated[i], locked: false };
    });

    ChromaStorage.saveActivePalette(state.colors);
    renderPalette();
    triggerSpin();

    if (announce) {
      toast(`Generated ${ColorUtils.MODE_LABELS[activeMode]}`, { type: 'info' });
    }
  }

  function triggerSpin() {
    dom.generateBtn.classList.remove('is-spinning');
    void dom.generateBtn.offsetWidth;
    dom.generateBtn.classList.add('is-spinning');
  }

  function handleToggleLock(index) {
    const target = state.colors[index];
    if (!target) return;
    target.locked = !target.locked;
    ChromaStorage.saveActivePalette(state.colors);
    renderPalette();
    toast(
      target.locked ? `${target.hex} locked` : `${target.hex} unlocked`,
      { color: target.hex, type: 'info', duration: 1600 }
    );
  }

  function setMode(mode) {
    if (!ColorUtils.MODE_LABELS[mode]) return;
    state.mode = mode;
    ChromaStorage.saveSettings({ mode: state.mode, baseColor: state.baseColor });
    renderControls();
    generateNewPalette({ forceMode: mode, announce: true });
  }

  function updateBaseColor(hex, { regenerate = false } = {}) {
    const normalized = ColorUtils.normalizeHex(hex);
    if (!normalized) {
      dom.baseHexInput.classList.add('is-invalid');
      return false;
    }

    dom.baseHexInput.classList.remove('is-invalid');
    state.baseColor = normalized;
    dom.baseColorPicker.value = normalized;
    dom.baseColorSwatch.style.backgroundColor = normalized;
    dom.baseHexInput.value = normalized;

    if (regenerate && state.mode === 'random') {
      state.mode = 'analogous';
    }

    ChromaStorage.saveSettings({ mode: state.mode, baseColor: state.baseColor });
    renderControls();

    if (regenerate) {
      generateNewPalette({ forceMode: state.mode });
      toast(`Palette updated from ${normalized}`, { color: normalized, type: 'success' });
    }
    return true;
  }

  function handleSavePalette() {
    const hexes = state.colors.map((c) => c.hex);
    const signature = hexes.join('|');
    const duplicate = state.savedPalettes.some((p) => p.colors.join('|') === signature);

    if (duplicate) {
      toast(`This palette is already in your Saved list.`, { type: 'warning' });
      return;
    }

    const newPalette = {
      id: `pal_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      name: ColorUtils.generatePaletteName(state.mode),
      mode: state.mode,
      colors: hexes,
      createdAt: new Date().toISOString(),
    };

    state.savedPalettes = [newPalette, ...state.savedPalettes];
    ChromaStorage.savePalettes(state.savedPalettes);
    renderSavedPalettes();
    toast(`Saved "${newPalette.name}"!`, { color: hexes[1] || hexes[0], type: 'success' });
  }

  function handleLoadPalette(palette) {
    state.colors = palette.colors.map((hex) => ({
      hex: ColorUtils.normalizeHex(hex) || '#7C3AED',
      locked: false,
    }));
    if (palette.mode && ColorUtils.MODE_LABELS[palette.mode]) {
      state.mode = palette.mode;
      ChromaStorage.saveSettings({ mode: state.mode, baseColor: state.baseColor });
    }
    ChromaStorage.saveActivePalette(state.colors);
    renderControls();
    renderPalette();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    toast(`Loaded "${palette.name}"`, { type: 'info' });
  }

  function handleDeletePalette(id) {
    const target = state.savedPalettes.find((p) => p.id === id);
    state.savedPalettes = state.savedPalettes.filter((p) => p.id !== id);
    ChromaStorage.savePalettes(state.savedPalettes);
    renderSavedPalettes();
    toast(target ? `Removed "${target.name}"` : `Palette removed`, { type: 'info' });
  }

  function handleClearAllSaved() {
    if (state.savedPalettes.length === 0) return;
    state.savedPalettes = [];
    ChromaStorage.savePalettes(state.savedPalettes);
    renderSavedPalettes();
    toast(`All saved palettes cleared`, { type: 'info' });
  }

  // Rendering
  function renderControls() {
    dom.baseColorPicker.value = state.baseColor;
    dom.baseColorSwatch.style.backgroundColor = state.baseColor;
    dom.baseHexInput.value = state.baseColor;
    dom.activeModeLabel.textContent = ColorUtils.MODE_LABELS[state.mode];

    const buttons = dom.harmonyModes.querySelectorAll('.segmented__btn');
    buttons.forEach((btn) => {
      const isActive = btn.dataset.mode === state.mode;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });
  }

  function renderPalette() {
    dom.paletteGrid.innerHTML = '';
    const fragment = document.createDocumentFragment();

    state.colors.forEach((color, index) => {
      fragment.appendChild(
        ChromaComponents.createSwatchCard({
          color,
          index,
          onCopy: handleCopyValue,
          onToggleLock: handleToggleLock,
        })
      );
    });

    dom.paletteGrid.appendChild(fragment);

    const lockedCount = state.colors.filter((c) => c.locked).length;
    dom.lockedCountLabel.textContent = `${lockedCount} / 5 locked`;

    const hexes = state.colors.map((c) => c.hex);
    dom.gradientRibbon.style.background = `linear-gradient(90deg, ${hexes.join(', ')})`;
  }

  function renderSavedPalettes() {
    const count = state.savedPalettes.length;
    dom.savedCountBadge.textContent = String(count);
    dom.savedSectionCount.textContent = String(count);
    dom.clearSavedBtn.hidden = count < 2;

    dom.savedGrid.innerHTML = '';

    if (count === 0) {
      dom.savedGrid.appendChild(ChromaComponents.createEmptyState());
      return;
    }

    const fragment = document.createDocumentFragment();
    state.savedPalettes.forEach((palette) => {
      fragment.appendChild(
        ChromaComponents.createSavedPaletteCard({
          palette,
          onLoad: handleLoadPalette,
          onCopyAll: handleCopyAll,
          onCopyHex: (hex) => handleCopyValue(hex, 'HEX'),
          onDelete: handleDeletePalette,
        })
      );
    });
    dom.savedGrid.appendChild(fragment);
  }

  // Event Binding
  function bindEvents() {
    dom.generateBtn.addEventListener('click', () => generateNewPalette());
    dom.copyAllBtn.addEventListener('click', () => handleCopyAll());
    dom.savePaletteBtn.addEventListener('click', handleSavePalette);
    dom.gradientRibbon.addEventListener('click', handleCopyGradient);
    dom.clearSavedBtn.addEventListener('click', handleClearAllSaved);

    dom.scrollToSavedBtn.addEventListener('click', () => {
      dom.savedSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    dom.harmonyModes.addEventListener('click', (e) => {
      const btn = e.target.closest('.segmented__btn');
      if (!btn || !btn.dataset.mode) return;
      setMode(btn.dataset.mode);
    });

    dom.baseColorPicker.addEventListener('input', (e) => {
      updateBaseColor(e.target.value, { regenerate: state.mode !== 'random' });
    });

    dom.baseHexInput.addEventListener('input', (e) => {
      const value = e.target.value;
      const normalized = ColorUtils.normalizeHex(value);
      if (normalized) {
        dom.baseHexInput.classList.remove('is-invalid');
        state.baseColor = normalized;
        dom.baseColorPicker.value = normalized;
        dom.baseColorSwatch.style.backgroundColor = normalized;
        ChromaStorage.saveSettings({ mode: state.mode, baseColor: state.baseColor });
      } else {
        dom.baseHexInput.classList.toggle('is-invalid', value.trim().length > 0);
      }
    });

    dom.baseHexInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        if (!updateBaseColor(dom.baseHexInput.value, { regenerate: true })) {
          toast('Enter a valid HEX code like #7C3AED', { type: 'warning' });
        }
      }
    });

    dom.baseHexInput.addEventListener('blur', () => {
      dom.baseHexInput.classList.remove('is-invalid');
      dom.baseHexInput.value = state.baseColor;
    });

    dom.applyBaseBtn.addEventListener('click', () => {
      if (!updateBaseColor(dom.baseHexInput.value, { regenerate: true })) {
        toast('Enter a valid HEX code like #7C3AED', { type: 'warning' });
      }
    });

    // Press Spacebar anywhere outside inputs/buttons to generate a fresh palette
    window.addEventListener('keydown', (e) => {
      if (e.code !== 'Space') return;
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON') return;
      if (e.target && e.target.getAttribute && e.target.getAttribute('role') === 'button') return;
      e.preventDefault();
      generateNewPalette();
    });
  }

  // Boot
  initColors();
  renderControls();
  renderPalette();
  renderSavedPalettes();
  bindEvents();
})();
