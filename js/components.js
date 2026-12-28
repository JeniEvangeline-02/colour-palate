/* ==========================================================================
   Chroma – Reusable UI Component Builders
   ========================================================================== */

(function (global) {
  'use strict';

  const ICONS = {
    copy: `<svg class="code-row__copy" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`,
    check: `<svg class="code-row__copy" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>`,
    lock: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`,
    unlock: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/></svg>`,
    trash: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>`,
    copySm: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`,
    load: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>`,
    heartEmpty: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>`,
    toastCheck: `<svg class="toast__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>`,
    toastInfo: `<svg class="toast__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`,
  };

  function createCodeRow(label, value, onCopy) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'code-row';
    btn.title = `Copy ${label} value`;
    btn.setAttribute('aria-label', `Copy ${label} value ${value}`);
    btn.innerHTML = `
      <span class="code-row__label">${label}</span>
      <span class="code-row__value">${value}</span>
      <span class="code-row__icon-wrap">${ICONS.copy}</span>
    `;

    let resetTimer = null;
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      onCopy(value, label, btn);
      btn.classList.add('is-copied');
      const wrap = btn.querySelector('.code-row__icon-wrap');
      if (wrap) wrap.innerHTML = ICONS.check;
      clearTimeout(resetTimer);
      resetTimer = setTimeout(() => {
        btn.classList.remove('is-copied');
        if (wrap) wrap.innerHTML = ICONS.copy;
      }, 1100);
    });

    return btn;
  }

  function createSwatchCard({ color, index, onCopy, onToggleLock }) {
    const { hex, locked } = color;
    const rgb = global.ColorUtils.formatRgb(hex);
    const hsl = global.ColorUtils.formatHsl(hex);
    const contrast = global.ColorUtils.getBestTextContrast(hex);
    const tone = global.ColorUtils.getToneLabel(hex);

    const card = document.createElement('article');
    card.className = `swatch-card${locked ? ' is-locked' : ''}`;
    card.dataset.index = String(index);

    const hero = document.createElement('div');
    hero.className = `swatch-card__color ${contrast.theme}`;
    hero.style.backgroundColor = hex;
    hero.setAttribute('role', 'button');
    hero.tabIndex = 0;
    hero.setAttribute('aria-label', `Copy colour ${hex}`);

    hero.innerHTML = `
      <div class="swatch-card__top">
        <span class="swatch-card__index">0${index + 1}</span>
        <button
          type="button"
          class="lock-btn${locked ? ' is-locked' : ''}"
          aria-pressed="${locked ? 'true' : 'false'}"
          aria-label="${locked ? 'Unlock' : 'Lock'} colour ${hex}"
          title="${locked ? 'Unlock colour' : 'Lock colour so it stays fixed'}"
        >
          ${locked ? ICONS.lock : ICONS.unlock}
          <span>${locked ? 'Locked' : 'Lock'}</span>
        </button>
      </div>
      <span class="swatch-card__center-hint">Click to copy</span>
      <div class="swatch-card__bottom-meta">
        <div>
          <div class="swatch-card__hex-big">${hex}</div>
          <div class="swatch-card__tone">${tone}</div>
        </div>
        <span class="swatch-card__contrast" title="Best WCAG contrast ratio">${contrast.label}</span>
      </div>
    `;

    const lockBtn = hero.querySelector('.lock-btn');
    lockBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      onToggleLock(index);
    });

    const handleHeroCopy = () => onCopy(hex, 'HEX');
    hero.addEventListener('click', handleHeroCopy);
    hero.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleHeroCopy();
      }
    });

    const info = document.createElement('div');
    info.className = 'swatch-card__info';
    info.appendChild(createCodeRow('HEX', hex, (val, lbl) => onCopy(val, lbl)));
    info.appendChild(createCodeRow('RGB', rgb, (val, lbl) => onCopy(val, lbl)));
    info.appendChild(createCodeRow('HSL', hsl, (val, lbl) => onCopy(val, lbl)));

    card.appendChild(hero);
    card.appendChild(info);
    return card;
  }

  function createSavedPaletteCard({ palette, onLoad, onCopyAll, onCopyHex, onDelete }) {
    const card = document.createElement('article');
    card.className = 'saved-card';
    card.dataset.id = palette.id;

    const strip = document.createElement('div');
    strip.className = 'saved-card__strip';

    palette.colors.forEach((hex) => {
      const sw = document.createElement('button');
      sw.type = 'button';
      sw.className = 'saved-card__swatch';
      sw.style.backgroundColor = hex;
      sw.title = `Copy ${hex}`;
      sw.setAttribute('aria-label', `Copy colour ${hex}`);
      sw.addEventListener('click', () => onCopyHex(hex));
      strip.appendChild(sw);
    });

    const body = document.createElement('div');
    body.className = 'saved-card__body';

    const meta = document.createElement('div');
    meta.className = 'saved-card__meta';
    meta.innerHTML = `
      <h3 class="saved-card__name">${escapeHtml(palette.name)}</h3>
      <span class="saved-card__tag">${escapeHtml(palette.mode || 'custom')}</span>
    `;

    const chips = document.createElement('div');
    chips.className = 'saved-card__chips';
    palette.colors.forEach((hex) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'hex-chip';
      chip.title = `Copy ${hex}`;
      chip.innerHTML = `<span class="hex-chip__dot" style="background:${hex}"></span>${hex}`;
      chip.addEventListener('click', () => onCopyHex(hex));
      chips.appendChild(chip);
    });

    const actions = document.createElement('div');
    actions.className = 'saved-card__actions';

    const loadBtn = document.createElement('button');
    loadBtn.type = 'button';
    loadBtn.className = 'btn btn--subtle btn--sm';
    loadBtn.innerHTML = `${ICONS.load}<span>Load</span>`;
    loadBtn.addEventListener('click', () => onLoad(palette));

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'btn btn--surface btn--sm';
    copyBtn.title = 'Copy all 5 HEX codes';
    copyBtn.innerHTML = `${ICONS.copySm}<span>Copy All</span>`;
    copyBtn.addEventListener('click', () => onCopyAll(palette.colors));

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'btn btn--danger-ghost btn--sm';
    deleteBtn.title = 'Remove saved palette';
    deleteBtn.setAttribute('aria-label', `Remove palette ${palette.name}`);
    deleteBtn.innerHTML = ICONS.trash;
    deleteBtn.addEventListener('click', () => onDelete(palette.id));

    actions.appendChild(loadBtn);
    actions.appendChild(copyBtn);
    actions.appendChild(deleteBtn);

    body.appendChild(meta);
    body.appendChild(chips);
    body.appendChild(actions);

    card.appendChild(strip);
    card.appendChild(body);
    return card;
  }

  function createEmptyState() {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    empty.innerHTML = `
      <div class="empty-state__icon">${ICONS.heartEmpty}</div>
      <h3 class="empty-state__title">No saved palettes yet</h3>
      <p class="empty-state__desc">
        Generate a palette you love and click <strong>Save Palette</strong> to keep it in your personal studio collection.
      </p>
    `;
    return empty;
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  function showToast(container, message, options = {}) {
    const { type = 'success', color = null, duration = 2400 } = options;

    const toast = document.createElement('div');
    toast.className = `toast toast--${type}`;
    const indicator = color
      ? `<span class="toast__dot" style="background:${color}"></span>`
      : type === 'success'
      ? ICONS.toastCheck
      : ICONS.toastInfo;

    toast.innerHTML = `${indicator}<span>${escapeHtml(message)}</span>`;
    container.appendChild(toast);

    // Keep toast stack tidy
    while (container.children.length > 4) {
      container.firstElementChild.remove();
    }

    setTimeout(() => {
      toast.classList.add('is-leaving');
      toast.addEventListener('animationend', () => toast.remove(), { once: true });
      setTimeout(() => toast.remove(), 350);
    }, duration);
  }

  global.ChromaComponents = {
    createSwatchCard,
    createSavedPaletteCard,
    createEmptyState,
    showToast,
  };
})(window);
