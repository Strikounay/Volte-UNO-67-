// Rendu des cartes VOLTE en HTML (partage ecran / telephone)
(function () {
  const tr = k => (window.T ? window.T(k) : k);
  const ICONS = {
    skip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"><circle cx="12" cy="12" r="8.5"/><path d="M6 18 18 6"/></svg>',
    rev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h13l-4-4"/><path d="M20 15H7l4 4"/></svg>',
    mirror: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><ellipse cx="12" cy="9" rx="6.2" ry="7.3"/><path d="M12 16.3V22M9 22h6"/><path d="M9 6.2l3.2-2M8.6 9.6l5.6-4" stroke-width="1.8"/></svg>',
    shield: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 1.8l8.5 3.2v6.3c0 5.4-3.6 9.6-8.5 11.6-4.9-2-8.5-6.2-8.5-11.6V5z"/><path d="M12 5.5l5 1.9v4c0 3.4-2.1 6-5 7.4z" fill="rgba(20,18,43,.28)"/></svg>',
    rain: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 14.5a4.5 4.5 0 01-.6-9 6 6 0 0111.4 1.6A3.8 3.8 0 0117.5 14.5z"/><path d="M8 17l-1.3 3.2M12.5 17l-1.3 3.2M17 17l-1.3 3.2" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    wild: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.5l2.6 6.3 6.8.5-5.2 4.4 1.6 6.6L12 16.8l-5.8 3.5 1.6-6.6L2.6 9.3l6.8-.5z"/></svg>',
  };
  function face(v) {
    if (ICONS[v]) return ICONS[v];
    if (v === '+4' || v === '+6') return v;
    return v;
  }
  function corner(v) {
    if (v === 'skip' || v === 'rev' || v === 'mirror' || v === 'shield' || v === 'rain') return ICONS[v];
    if (v === 'wild') return '★';
    return v;
  }
  window.cardHTML = function (card, opts) {
    opts = opts || {};
    if (!card) return '';
    if (card.back) {
      return `<div class="card back" style="${opts.style || ''}"><div class="hex"><span class="logo">VOLTE</span></div></div>`;
    }
    const c = card.color || ({ mirror: 'm', shield: 'h', rain: 'p', '+6': 'x' }[card.value] || 'w');
    const chosen = !card.color && opts.chosen ? ` chosen-${opts.chosen}` : '';
    const under = (card.value === '6' || card.value === '9') ? ' style="text-decoration:underline;text-underline-offset:.08em;text-decoration-thickness:.06em"' : '';
    const isText = card.value === '+2' || card.value === '+4' || card.value === '+6';
    // petit resume de l'effet sur les cartes speciales (dans la langue choisie)
    const cap = /^\d$/.test(card.value) || opts.noCap ? '' : `<span class="cap">${tr('cap.' + card.value)}</span>`;
    return `<div class="card c-${c}${chosen} ${opts.cls || ''}" data-id="${card.id}" style="${opts.style || ''}">
      <span class="corner tl">${corner(card.value)}</span>
      <div class="hex"><span class="big${isText ? ' small' : ''}"${under}>${face(card.value)}</span></div>
      <span class="corner br">${corner(card.value)}</span>${cap}
    </div>`;
  };
  // textes d'aide et noms des couleurs : toujours dans la langue choisie (i18n.js)
  Object.defineProperty(window, 'CARD_HELP', { get: () => {
    const o = {};
    for (const v of ['skip', 'rev', '+2', 'wild', '+4', 'mirror', 'shield', 'rain', '+6']) o[v] = [tr('card.' + v), tr('help.' + v)];
    return o;
  } });
  window.HELP_CARDS = [{ id: 0, color: 'r', value: 'skip' }, { id: 0, color: 'g', value: 'rev' }, { id: 0, color: 'b', value: '+2' }, { id: 0, color: null, value: 'wild' }, { id: 0, color: null, value: '+4' }, { id: 0, color: null, value: 'mirror' }, { id: 0, color: null, value: 'shield' }, { id: 0, color: null, value: 'rain' }, { id: 0, color: null, value: '+6' }];
  Object.defineProperty(window, 'COLOR_NAMES', { get: () => ({ r: tr('color.r'), y: tr('color.y'), g: tr('color.g'), b: tr('color.b') }) });
})();
