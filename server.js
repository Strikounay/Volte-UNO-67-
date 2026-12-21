// VOLTE - jeu de cartes multijoueur : l'ordinateur affiche la table, les telephones affichent les mains.
// Aucun module a installer : il faut seulement Node.js.
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const I18N = require('./public/i18n.js');

const PORT = Number(process.env.PORT) || 3000;
const PUBLIC = path.join(__dirname, 'public');
const COLORS = ['r', 'g', 'b', 'y'];
const HAND_SIZE = 7;

// ---------------------------------------------------------------- reseau
function lanAddresses() {
  const out = [];
  for (const [name, list] of Object.entries(os.networkInterfaces())) {
    for (const a of list || []) {
      if (a.family !== 'IPv4' && a.family !== 4) continue;
      if (a.internal) continue;
      if (/vEthernet|VirtualBox|VMware|WSL|Hyper-V|docker|br-|veth/i.test(name)) continue;
      out.push(a.address);
    }
  }
  const score = ip => (ip.startsWith('192.168.') ? 0 : ip.startsWith('10.') ? 1 : ip.startsWith('172.') ? 2 : 3);
  return out.sort((a, b) => score(a) - score(b));
}
function lanUrl() {
  const ip = lanAddresses()[0] || 'localhost';
  return `http://${ip}:${PORT}/j`;
}
// tunnel internet (Cloudflare, gratuit, sans compte) pour jouer en 4G ou depuis n'importe quel reseau
const tunnel = { state: 'off', url: null, error: null, step: null }; // off | starting | on | failed
function joinUrl() {
  if (ONLINE) return `${game.origin}/j?salle=${game.code}`;
  return tunnel.url ? tunnel.url + '/j' : lanUrl();
}

// ---------------------------------------------------------------- cartes
let cardSeq = 0;
function buildDeck(specials, plus6) {
  const deck = [];
  const add = (color, value) => deck.push({ id: ++cardSeq, color, value });
  for (const c of COLORS) {
    add(c, '0');
    for (let n = 1; n <= 9; n++) { add(c, String(n)); add(c, String(n)); }
    for (const v of ['skip', 'rev', '+2']) { add(c, v); add(c, v); }
  }
  for (let i = 0; i < 4; i++) { add(null, 'wild'); add(null, '+4'); }
  if (specials) for (let i = 0; i < 2; i++) { add(null, 'mirror'); add(null, 'shield'); add(null, 'rain'); }
  if (plus6) add(null, '+6');                             // une seule dans tout le paquet : tres rare
  return shuffle(deck);
}
function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function points(card) {
  if (/^\d$/.test(card.value)) return Number(card.value);
  if (['mirror', 'shield', 'rain'].includes(card.value)) return 30;
  if (card.value === '+6') return 60;
  if (card.color === null) return 50;
  return 20;
}

// ---------------------------------------------------------------- etat
const AVATARS = ['#ff6b6b', '#4ecdc4', '#ffd93d', '#a78bfa', '#f472b6', '#60a5fa', '#34d399', '#fb923c', '#e879f9', '#94a3b8'];
const EMOJI_AVATARS = ['🦊', '🐼', '🐸', '🐙', '🦁', '🐧', '🐯', '🦄', '🐵', '🐨', '🦖', '🐝', '👽', '🤖', '👻', '🐱'];
const EMOTES = ['😂', '😡', '😱', '👍', '🔥', '😭', '🤡', '💀', '😎', '🙏'];
const TIMERS = [0, 10, 15, 20, 30, 45, 60];
function newGame(code) {
  return {
  code,                  // code de salle (mode en ligne) ; 'LOCAL' en mode Wi-Fi
  hostKey: crypto.randomBytes(12).toString('hex'),
  version: 1,
  timer: { turn: -1, handle: null },
  lastActive: Date.now(),
  origin: null,
  phase: 'lobby',        // lobby | playing | over
  players: [],           // {id, name, hand, connected, saidLast, score, avatar, emoji}
  rules: { stack: false, stackMix: false, jumpIn: false, jumpAny: false, seven: false, specials: true, plus6: true, score: 'wins', timer: 0 },
  deck: [],
  discard: [],
  color: null,           // couleur active (utile apres un joker)
  current: 0,
  direction: 1,
  pendingDrawn: null,    // {playerId, cardId} : carte piochee jouable
  pendingDraw: 0,        // regle du cumul : cartes a piocher en attente
  stackBy: null,
  vulnerable: null,      // id du joueur qui n'a pas annonce sa derniere carte
  winner: null,
  roundPoints: 0,
  log: [],
  events: [],            // derniers evenements pour les animations [{seq, type, ...}]
  eventSeq: 0,
  turnId: 0,
  turnEnds: null,
};
}
// en ligne : une partie par salle. En Wi-Fi local : une seule salle 'LOCAL'.
const ONLINE = process.env.VOLTE_EN_LIGNE === '1' || !!process.env.RENDER;
const rooms = new Map();
let game = newGame('LOCAL');
rooms.set('LOCAL', game);
function use(room) { game = room; return room; }


function top() { return game.discard[game.discard.length - 1]; }
function playerById(id) { return game.players.find(p => p.id === id); }
// le journal garde une cle de traduction : chaque ecran l'affiche dans sa langue
function say(k, p) {
  game.log.push({ t: Date.now(), k, p: p || {}, text: I18N.logText('fr', { k, p }) });
  if (game.log.length > 8) game.log.shift();
}
function emit(type, extra) {
  const e = { seq: ++game.eventSeq, type, ...extra };
  game.events.push(e);
  if (game.events.length > 30) game.events.shift();
  return e;
}

function drawOne() {
  if (game.deck.length === 0) {
    const keep = game.discard.pop();
    game.deck = shuffle(game.discard);
    game.discard = keep ? [keep] : [];
  }
  return game.deck.pop() || null;
}
function giveCards(p, n) {
  let got = 0;
  for (let i = 0; i < n; i++) {
    const c = drawOne();
    if (!c) break;
    p.hand.push(c);
    got++;
  }
  if (p.hand.length > 1) p.saidLast = false;
  return got;
}
const REACTIONS = ['mirror', 'shield'];
const NEEDS_COLOR = ['wild', '+4', 'rain'];
const PLUS = { '+2': 2, '+4': 4, '+6': 6 };
// cumul : +4 et +6 vont sur n'importe quelle penalite, +2 seulement sur +2
// (regle « melange » : n'importe quel +2/+4/+6 sur n'importe quel autre)
function canStack(card) {
  const r = game.rules;
  if (!PLUS[card.value] || !(r.stack || r.stackMix)) return false;
  if (r.stackMix || card.value !== '+2') return true;
  return top().value === '+2';
}
function canPlay(card) {
  const t = top();
  if (game.pendingDraw > 0) return REACTIONS.includes(card.value) || canStack(card);
  return card.color === null || card.color === game.color || card.value === t.value;
}
function canCounter(p) {
  return p.hand.some(c => REACTIONS.includes(c.value) || canStack(c));
}
// hors tour : carte identique (regle jumpIn) ou meme symbole de n'importe quelle couleur (regle jumpAny)
function canJump(card) {
  const t = top(), r = game.rules;
  if (!(r.jumpIn || r.jumpAny) || game.phase !== 'playing' || game.pendingDraw !== 0 || !t || card.color === null || card.value !== t.value) return false;
  return r.jumpAny || card.color === t.color;
}
function nextIndex(steps = 1) {
  const n = game.players.length;
  return (((game.current + steps * game.direction) % n) + n) % n;
}
function advance(steps) { game.current = nextIndex(steps); game.turnId++; }

function startRound() {
  game.deck = buildDeck(game.rules.specials, game.rules.plus6);
  game.discard = [];
  game.direction = 1;
  game.pendingDrawn = null;
  game.pendingDraw = 0;
  game.stackBy = null;
  game.vulnerable = null;
  game.winner = null;
  game.roundPoints = 0;
  game.log = [];
  for (const p of game.players) { p.hand = []; p.saidLast = false; }
  for (const p of game.players) giveCards(p, HAND_SIZE);
  // premiere carte : on retourne jusqu'a tomber sur un chiffre
  let first = drawOne();
  while (!/^\d$/.test(first.value)) { game.deck.unshift(first); first = drawOne(); }
  game.discard.push(first);
  game.color = first.color;
  shuffle(game.players);                                 // nouvel ordre autour de la table a chaque manche
  game.current = crypto.randomInt(game.players.length);
  game.turnId++;
  game.phase = 'playing';
  say('l.newRound', { n: game.players[game.current].name });
  emit('start');
}

function endRound(winner) {
  game.phase = 'over';
  game.winner = winner.id;
  game.pendingDraw = 0;
  let pts = 1;                                           // par defaut : 1 point par manche gagnee
  if (game.rules.score === 'cards') { pts = 0; for (const p of game.players) for (const c of p.hand) pts += points(c); }
  winner.score += pts;
  game.roundPoints = pts;
  say('l.win', { n: winner.name, pts });
  emit('win', { playerId: winner.id });
}

function clearVulnerable(actorId) {
  if (game.vulnerable && game.vulnerable !== actorId) game.vulnerable = null;
}

// ---------------------------------------------------------------- actions joueurs
const lastEmote = new Map();
function act(p, a) {
  if (a.type === 'emote') {                              // emoji envoye depuis le telephone
    if (!EMOTES.includes(a.emoji)) return 'e.emoji';
    const now = Date.now();
    if (now - (lastEmote.get(p.id) || 0) < 1200) return 'e.slow';
    lastEmote.set(p.id, now);
    emit('emote', { playerId: p.id, emoji: a.emoji });
    return;
  }
  if (a.type === 'profile') {                            // changer d'avatar (hors manche)
    if (game.phase === 'playing') return 'e.waitRound';
    if (EMOJI_AVATARS.includes(a.emoji)) p.emoji = a.emoji;
    if (AVATARS.includes(a.color)) p.avatar = a.color;
    if (a.photo !== undefined && !setPhoto(p, a.photo)) return 'e.photo';
    return;
  }
  if (a.type === 'last') {                               // annonce "derniere carte"
    if (p.hand.length <= 2) {
      p.saidLast = true;
      if (game.vulnerable === p.id) game.vulnerable = null;
      say('l.last', { n: p.name });
      emit('last', { playerId: p.id });
    }
    return;
  }
  if (a.type === 'catch') {                              // denoncer un oubli
    const v = playerById(game.vulnerable);
    if (!v || v.id === p.id || v.hand.length !== 1) return 'e.late';
    giveCards(v, 2);
    game.vulnerable = null;
    say('l.catch', { n: p.name, v: v.name });
    emit('catch', { playerId: v.id, by: p.id });
    return;
  }
  if (game.phase !== 'playing') return 'e.notStarted';
  const cur = game.players[game.current];

  // regle maison : jouer une carte identique hors de son tour
  if (a.type === 'play' && cur.id !== p.id) {
    const idx = p.hand.findIndex(c => c.id === a.cardId);
    if (idx < 0) return 'e.noCard';
    if (!canJump(p.hand[idx])) return game.rules.jumpAny ? 'e.jumpAnyOnly' : game.rules.jumpIn ? 'e.jumpOnly' : 'e.notTurn';
    game.pendingDrawn = null;
    game.current = game.players.indexOf(p);
    game.turnId++;
    say('l.jump', { n: p.name });
    emit('jump', { playerId: p.id });
    return playCard(p, idx, a);
  }
  if (cur.id !== p.id) return 'e.notTurn';

  if (a.type === 'draw') {
    if (game.pendingDrawn) return 'e.alreadyDrew';
    clearVulnerable(p.id);
    if (game.pendingDraw > 0) {                          // fin du cumul : on encaisse tout
      const k = game.pendingDraw;
      giveCards(p, k);
      say('l.drawK', { n: p.name, k });
      emit('draw', { playerId: p.id, n: k, by: game.stackBy, stacked: true });
      game.pendingDraw = 0; game.stackBy = null;
      advance(1);
      return;
    }
    const before = p.hand.length;
    giveCards(p, 1);
    if (p.hand.length === before) { advance(1); say('l.passEmpty', { n: p.name }); return; }
    const card = p.hand[p.hand.length - 1];
    emit('draw', { playerId: p.id, n: 1 });
    if (canPlay(card)) {
      game.pendingDrawn = { playerId: p.id, cardId: card.id };
      say('l.drawOne', { n: p.name });
    } else {
      say('l.drawPass', { n: p.name });
      advance(1);
    }
    return;
  }

  if (a.type === 'pass') {
    if (!game.pendingDrawn) return 'e.drawFirst';
    game.pendingDrawn = null;
    say('l.pass', { n: p.name });
    advance(1);
    return;
  }

  if (a.type === 'play') {
    const idx = p.hand.findIndex(c => c.id === a.cardId);
    if (idx < 0) return 'e.noCard';
    const card = p.hand[idx];
    if (game.pendingDrawn && game.pendingDrawn.cardId !== card.id) return 'e.onlyDrawn';
    if (!canPlay(card)) return game.pendingDraw > 0 ? { k: 'e.counter', p: { k: game.pendingDraw, stack: game.rules.stack || game.rules.stackMix } } : 'e.noFit';
    return playCard(p, idx, a);
  }
  return 'e.unknown';
}

function playCard(p, idx, a) {
  const card = p.hand[idx];
  if (NEEDS_COLOR.includes(card.value) && !COLORS.includes(a.color)) return 'e.chooseColor';
  const swapWith = card.value === '7' && game.rules.seven && p.hand.length > 1 ? playerById(a.target) : null;
  if (card.value === '7' && game.rules.seven && p.hand.length > 1 && (!swapWith || swapWith.id === p.id)) return 'e.chooseSwap';
  clearVulnerable(p.id);
  game.pendingDrawn = null;
  p.hand.splice(idx, 1);
  game.discard.push(card);
  if (card.color) game.color = card.color; else if (NEEDS_COLOR.includes(card.value)) game.color = a.color;
  else if (card.value === '+6') game.color = COLORS[crypto.randomInt(COLORS.length)];   // +6 : couleur tiree au hasard
  if (a.last && p.hand.length === 1) p.saidLast = true;
  const wasPending = game.pendingDraw > 0;
  say('l.play', { n: p.name, card: { value: card.value, color: card.color }, color: game.color });
  const ev = emit('play', { playerId: p.id, card, color: game.color });

  // cartes speciales VOLTE en reaction a un +2/+4
  if (wasPending && card.value === 'mirror') {
    const att = playerById(game.stackBy);
    const k = game.pendingDraw;
    game.pendingDraw = 0; game.stackBy = null;
    if (att && att !== p) {
      giveCards(att, k);
      say('l.mirror', { n: att.name, k });
      emit('mirror', { playerId: p.id, target: att.id, n: k });
      if (game.vulnerable === att.id) game.vulnerable = null;
    }
    if (p.hand.length === 0) return endRound(p);
    if (p.hand.length === 1 && !p.saidLast) game.vulnerable = p.id;
    advance(1);
    return;
  }
  if (wasPending && card.value === 'shield') {
    const k = game.pendingDraw;
    game.pendingDraw = 0; game.stackBy = null;
    say('l.shield', { n: p.name, k });
    emit('shield', { playerId: p.id, n: k });
    if (p.hand.length === 0) return endRound(p);
    if (p.hand.length === 1 && !p.saidLast) game.vulnerable = p.id;
    advance(1);
    return;
  }

  if (p.hand.length === 0) return endRound(p);
  if (p.hand.length === 1 && !p.saidLast) game.vulnerable = p.id;

  if (swapWith) {                                        // regle maison : echange de main sur le 7
    [p.hand, swapWith.hand] = [swapWith.hand, p.hand];
    for (const q of [p, swapWith]) { q.saidLast = false; if (game.vulnerable === q.id) game.vulnerable = null; }
    say('l.swap', { n: p.name, v: swapWith.name });
    emit('swap', { playerId: p.id, target: swapWith.id });
  }

  const n = game.players.length;
  switch (card.value) {
    case 'skip': {
      const victim = game.players[nextIndex(1)];
      say('l.skipped', { n: victim.name });
      ev.victim = victim.id;
      advance(2);
      break;
    }
    case 'rev':
      game.direction *= -1;
      if (n === 2) { ev.victim = game.players[nextIndex(1)].id; advance(2); } else advance(1);
      break;
    case 'rain': {                                       // Pluie : tous les autres piochent 1
      const others = game.players.filter(q => q !== p);
      for (const q of others) giveCards(q, 1);
      const self = crypto.randomInt(4) === 0;           // 1 chance sur 4 de se mouiller aussi
      if (self) giveCards(p, 1);
      if (self && game.vulnerable === p.id) game.vulnerable = null;
      say(self ? 'l.rainSelf' : 'l.rain', { n: p.name });
      emit('rain', { playerId: p.id, self });
      advance(1);
      break;
    }
    case '+2':
    case '+4':
    case '+6': {
      const victim = game.players[nextIndex(1)];
      const k = PLUS[card.value];
      if (game.rules.stack || game.rules.stackMix || canCounter(victim)) {      // cumul ou carte de reaction possible : la victime decide
        game.pendingDraw += k;
        game.stackBy = p.id;
        say('l.mustDraw', { n: victim.name, k: game.pendingDraw });
        emit('stack', { playerId: victim.id, total: game.pendingDraw, by: p.id, card });
        advance(1);
      } else {
        giveCards(victim, k);
        say('l.drawK', { n: victim.name, k });
        emit('draw', { playerId: victim.id, n: k, card, by: p.id });
        advance(2);
      }
      break;
    }
    default:
      advance(1);
  }
}

// ---------------------------------------------------------------- chrono par tour
function checkTimer() {
  const T = game.rules.timer, tm = game.timer;
  if (game.phase !== 'playing' || !T) {
    clearTimeout(tm.handle); tm.handle = null; game.turnEnds = null; tm.turn = -1;
    return;
  }
  if (game.turnId === tm.turn) return;
  tm.turn = game.turnId;
  clearTimeout(tm.handle);
  game.turnEnds = Date.now() + T * 1000;
  const turn = game.turnId, room = game;
  tm.handle = setTimeout(() => { use(room); onTimeout(turn); }, T * 1000);
  if (tm.handle.unref) tm.handle.unref();
}
function onTimeout(turn) {
  if (game.phase !== 'playing' || game.turnId !== turn) return;
  const p = game.players[game.current];
  say('l.timeout', { n: p.name });
  emit('timeout', { playerId: p.id });
  if (game.pendingDrawn) act(p, { type: 'pass' });
  else {
    act(p, { type: 'draw' });
    if (game.turnId === turn && game.pendingDrawn) act(p, { type: 'pass' });
  }
  broadcast();
}

// ---------------------------------------------------------------- actions hote
function hostAct(a) {
  if (a.type === 'start') {
    if (game.players.length < 2) return 'e.min2';
    if (game.phase === 'playing') return 'e.inProgress';
    startRound();
    return;
  }
  if (a.type === 'rules') {
    if (game.phase === 'playing') return 'e.rulesBetween';
    const r = a.rules || {};
    game.rules = {
      stack: !!r.stack, stackMix: !!r.stackMix, jumpIn: !!r.jumpIn, jumpAny: !!r.jumpAny, seven: !!r.seven,
      specials: !!r.specials, plus6: !!r.plus6, score: r.score === 'cards' ? 'cards' : 'wins',
      timer: TIMERS.includes(Number(r.timer)) ? Number(r.timer) : 0,
    };
    return;
  }
  if (a.type === 'kick') {
    const i = game.players.findIndex(p => p.id === a.playerId);
    if (i < 0) return;
    const [p] = game.players.splice(i, 1);
    game.deck.unshift(...p.hand);
    say('l.left', { n: p.name });
    if (game.phase === 'playing') {
      if (game.players.length < 2) { game.phase = 'lobby'; say('l.notEnough'); return; }
      if (game.pendingDrawn && game.pendingDrawn.playerId === p.id) game.pendingDrawn = null;
      if (game.vulnerable === p.id) game.vulnerable = null;
      const wasCurrent = i === game.current;
      if (i < game.current) game.current--;
      if (game.current >= game.players.length) game.current = 0;
      if (wasCurrent) game.turnId++;
    }
    return;
  }
  if (a.type === 'lobby') {
    game.phase = 'lobby';
    for (const p of game.players) { p.hand = []; }
    game.discard = [];
    game.pendingDraw = 0;
    return;
  }
  if (a.type === 'tunnel') {
    if (process.env.VOLTE_WIFI_SEUL === '1') return 'e.netOff';
    startTunnel(a.provider === 'lhr' ? 'lhr' : 'cloudflare');
    return;
  }
  if (a.type === 'resetScores') { for (const p of game.players) p.score = 0; return; }
  return 'e.unknown';
}

// ---------------------------------------------------------------- vues
// photo de profil (galerie ou appareil photo), deja reduite en 160x160 par le telephone
function setPhoto(p, data) {
  if (data === null) { p.photo = null; p.photoV = (p.photoV || 0) + 1; return true; }
  const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(data || ''));
  if (!m || m[2].length > 300000) return false;
  p.photo = { mime: m[1], buf: Buffer.from(m[2], 'base64') };
  p.photoV = (p.photoV || 0) + 1;
  return true;
}
function publicPlayers() {
  return game.players.map((p, i) => ({
    id: p.id, name: p.name, avatar: p.avatar, emoji: p.emoji, photo: p.photo ? `/photo/${p.id}?v=${p.photoV}` : null, count: p.hand.length, connected: p.connected,
    score: p.score, current: game.phase === 'playing' && i === game.current,
    vulnerable: game.vulnerable === p.id, saidLast: p.saidLast && p.hand.length === 1,
  }));
}
function common() {
  return {
    phase: game.phase, players: publicPlayers(), top: top() || null, color: game.color, direction: game.direction,
    rules: game.rules, pendingDraw: game.pendingDraw, winner: game.winner,
    turnEndsIn: game.turnEnds ? Math.max(0, game.turnEnds - Date.now()) : null, turnTotal: game.rules.timer * 1000,
    events: game.events.slice(-10), emotes: EMOTES,
  };
}
function hostView() {
  return {
    role: 'host', ...common(), online: ONLINE, code: game.code,
    joinUrl: joinUrl(), tunnel: tunnel.state, tunnelError: tunnel.error, tunnelStep: tunnel.step, tunnelProvider: tunnel.provider, tunnelUrl: tunnel.url ? tunnel.url + '/j' : null, lanUrl: lanUrl(),
    pile: game.discard.slice(-5), deckCount: game.deck.length, log: game.log, roundPoints: game.roundPoints,
    timers: TIMERS,
  };
}
function playerView(p) {
  const myTurn = game.phase === 'playing' && game.players[game.current] && game.players[game.current].id === p.id;
  const pd = game.pendingDrawn && game.pendingDrawn.playerId === p.id ? game.pendingDrawn.cardId : null;
  const hand = sortHand(p.hand).map(c => ({
    ...c,
    playable: myTurn && canPlay(c) && (pd === null || pd === c.id),
    jump: !myTurn && canJump(c),
  }));
  return {
    role: 'player', ...common(),
    me: { id: p.id, name: p.name, avatar: p.avatar, emoji: p.emoji, photo: p.photo ? `/photo/${p.id}?v=${p.photoV}` : null, score: p.score, saidLast: p.saidLast },
    hand, myTurn, pendingDrawn: pd, canCatch: !!game.vulnerable && game.vulnerable !== p.id,
    vulnerable: game.vulnerable === p.id, log: game.log.slice(-3),
  };
}
function sortHand(hand) {
  const co = { r: 0, y: 1, g: 2, b: 3 };
  const vo = v => (/^\d$/.test(v) ? Number(v) : { skip: 10, rev: 11, '+2': 12, wild: 13, '+4': 14, rain: 15, mirror: 16, shield: 17, '+6': 18 }[v]);
  return [...hand].sort((a, b) => (co[a.color] ?? 9) - (co[b.color] ?? 9) || vo(a.value) - vo(b.value));
}

// ---------------------------------------------------------------- long polling
// (le tunnel gratuit ne supporte pas les flux SSE : chaque client redemande l'etat en boucle,
//  le serveur garde la requete ouverte jusqu'au prochain changement)
const waiting = new Set();      // {res, role, playerId, timer}
const lastSeen = new Map();     // playerId -> date de la derniere requete
function viewFor(c) {
  use(c.room);
  if (c.role === 'host') return hostView();
  const p = playerById(c.playerId);
  return p ? playerView(p) : null;
}
function reply(c) {
  waiting.delete(c);
  clearTimeout(c.timer);
  const view = viewFor(c);
  if (!view) return json(c.res, 410, { kicked: true });
  json(c.res, 200, { v: c.room.version, view });
}
function broadcast() {
  const room = game;
  checkTimer();
  room.version++;
  room.lastActive = Date.now();
  for (const c of [...waiting]) if (c.room === room) reply(c);
  use(room);
}
function refreshConnected() {
  const now = Date.now();
  let changed = false;
  for (const p of game.players) {
    const on = [...waiting].some(c => c.room === game && c.playerId === p.id) || now - (lastSeen.get(p.id) || 0) < 6000;
    if (on !== p.connected) { p.connected = on; changed = true; }
  }
  return changed;
}
setInterval(() => {
  for (const room of rooms.values()) { use(room); if (refreshConnected()) broadcast(); }
  // en ligne : on oublie les tables abandonnees depuis 3 h
  for (const [code, room] of rooms) if (code !== 'LOCAL' && Date.now() - room.lastActive > 3 * 3600e3 && ![...waiting].some(c => c.room === room)) rooms.delete(code);
}, 2000).unref();
function makeRoom(origin) {
  const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let code;
  do { code = Array.from({ length: 4 }, () => A[crypto.randomInt(A.length)]).join(''); } while (rooms.has(code));
  const r = newGame(code);
  r.origin = origin;
  rooms.set(code, r);
  return r;
}
function roomFor(code) {
  if (!ONLINE) return rooms.get('LOCAL');
  return rooms.get(String(code || '').trim().toUpperCase()) || null;
}
function originOf(req) {
  const proto = String(req.headers['x-forwarded-proto'] || 'http').split(',')[0].trim();
  return `${proto}://${req.headers['x-forwarded-host'] || req.headers.host}`;
}

// ---------------------------------------------------------------- HTTP
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.mp3': 'audio/mpeg' };
// cle secrete de l'ecran de table : seule la page ouverte par le serveur sur ce PC la connait
const HOST_KEY = rooms.get('LOCAL').hostKey;
function hostUrl() { return `http://localhost:${PORT}/?cle=${HOST_KEY}`; }
function isHost(req, url) {
  const key = url.searchParams.get('cle') || req.headers['x-volte-cle'];
  if (ONLINE) return !!key && key === game.hostKey;
  return isLocal(req) && key === game.hostKey;
}
function isLocal(req) {
  // les requetes qui passent par le tunnel arrivent aussi de 127.0.0.1, mais avec des en-tetes Cloudflare
  if (req.headers['cf-connecting-ip'] || req.headers['cf-ray'] || req.headers['x-forwarded-for']) return false;
  const a = req.socket.remoteAddress || '';
  return a === '127.0.0.1' || a === '::1' || a === '::ffff:127.0.0.1';
}
function serveFile(res, file, longCache) {
  fs.readFile(path.join(PUBLIC, file), (err, buf) => {
    if (err) { res.writeHead(404); return res.end('Introuvable'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': longCache ? 'public, max-age=604800' : 'no-cache' });
    res.end(buf);
  });
}
function readJson(req) {
  return new Promise(resolve => {
    let body = '';
    req.on('data', d => { body += d; if (body.length > 4e5) req.destroy(); });
    req.on('end', () => { try { resolve(JSON.parse(body || '{}')); } catch { resolve({}); } });
  });
}
function json(res, code, obj) {
  if (res.writableEnded || res.destroyed) return;
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const p = url.pathname;
  const body = req.method === 'POST' ? await readJson(req) : {};
  // chaque requete travaille sur la partie de sa salle
  const room = roomFor(url.searchParams.get('salle') || body.salle);
  if (room) { use(room); room.lastActive = Date.now(); }
  const lang = I18N.LANGS.includes(body.lang) ? body.lang : (url.searchParams.get('lang') || 'fr');
  const tr = (k, prm) => I18N.t(lang, k, prm);
  const errOut = e => (typeof e === 'object' ? { error: tr(e.k, e.p), code: e.k } : { error: tr(e), code: e });
  const noRoom = () => json(res, 404, { error: tr('e.noRoom'), code: 'e.noRoom', noRoom: true });

  if (req.method === 'GET') {
    if (p === '/' && ONLINE) {
      if (room && isHost(req, url)) return serveFile(res, 'host.html');
      return serveFile(res, 'accueil.html');
    }
    if (p === '/') {
      if (!isHost(req, url)) {
        if (isLocal(req) && !url.searchParams.get('cle')) return serveFile(res, 'local.html');
        res.writeHead(302, { Location: '/j' }); return res.end();
      }
      return serveFile(res, 'host.html');
    }
    if (p === '/j') return serveFile(res, 'phone.html');
    if (p.startsWith('/photo/')) {
      let pl = null;
      for (const r of rooms.values()) { pl = r.players.find(q => q.id === p.slice(7)); if (pl) break; }
      if (!pl || !pl.photo) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { 'Content-Type': pl.photo.mime, 'Cache-Control': 'public, max-age=86400' });
      return res.end(pl.photo.buf);
    }
    if (p === '/favicon.ico') { res.writeHead(204); return res.end(); }
    if (p === '/api/options') return !room ? json(res, 200, { colors: AVATARS, emojis: EMOJI_AVATARS, taken: [], online: ONLINE }) : json(res, 200, { colors: AVATARS, emojis: EMOJI_AVATARS, taken: game.players.map(q => ({ color: q.avatar, emoji: q.emoji })), online: ONLINE });
    if (p === '/poll') {
      if (!room) return noRoom();
      const role = url.searchParams.get('role') === 'host' ? 'host' : 'player';
      if (role === 'host' && !isHost(req, url)) return json(res, 403, { error: tr('e.hostOnly'), code: 'e.hostOnly' });
      const playerId = url.searchParams.get('id');
      if (role === 'player' && !playerById(playerId)) return json(res, 410, { kicked: true });
      const c = { res, role, playerId, room };
      if (role === 'player') lastSeen.set(playerId, Date.now());
      const since = Number(url.searchParams.get('v')) || 0;
      if (since !== room.version) return reply(c);            // il y a du nouveau : reponse immediate
      waiting.add(c);
      c.timer = setTimeout(() => reply(c), 25000);       // sinon on attend au plus 25 s
      req.on('close', () => { waiting.delete(c); clearTimeout(c.timer); if (role === 'player') lastSeen.set(playerId, Date.now()); });
      if (refreshConnected()) broadcast();
      return;
    }
    if (/^\/[\w-]+\.(js|css|svg|png|ico)$/.test(p)) return serveFile(res, p.slice(1));
    if (/^\/sons\/[a-z]+\/\d+\.mp3$/.test(p)) return serveFile(res, p.slice(1), true);   // echantillons des instruments
    res.writeHead(404); return res.end('Introuvable');
  }

  if (req.method === 'POST') {
    if (p === '/api/room' && ONLINE) {                   // creer une table (mode en ligne)
      if (rooms.size > 300) return json(res, 503, { error: tr('e.tooMany'), code: 'e.tooMany' });
      const r = makeRoom(originOf(req));
      return json(res, 200, { code: r.code, key: r.hostKey });
    }
    if (!room) return noRoom();
    if (p === '/api/join') {
      if (body.id && playerById(body.id)) return json(res, 200, { id: body.id });
      const name = String(body.name || '').trim().replace(/\s+/g, ' ').slice(0, 14);
      if (!name) return json(res, 400, { error: tr('e.name'), code: 'e.name' });
      if (game.phase !== 'lobby') return json(res, 409, { error: tr('e.roundOn'), code: 'e.roundOn' });
      if (game.players.length >= 10) return json(res, 409, { error: tr('e.full'), code: 'e.full' });
      if (game.players.some(q => q.name.toLowerCase() === name.toLowerCase())) return json(res, 409, { error: tr('e.nameTaken'), code: 'e.nameTaken' });
      const used = new Set(game.players.map(q => q.avatar));
      const avatar = AVATARS.includes(body.color) ? body.color : (AVATARS.find(a => !used.has(a)) || AVATARS[0]);
      const usedE = new Set(game.players.map(q => q.emoji));
      const emoji = EMOJI_AVATARS.includes(body.emoji) ? body.emoji : (EMOJI_AVATARS.find(e => !usedE.has(e)) || EMOJI_AVATARS[0]);
      const player = { id: crypto.randomUUID(), name, hand: [], connected: false, saidLast: false, score: 0, avatar, emoji };
      if (body.photo) setPhoto(player, body.photo);
      game.players.push(player);
      say('l.joined', { n: name });
      broadcast();
      return json(res, 200, { id: player.id });
    }
    if (p === '/api/action') {
      const pl = playerById(body.id);
      if (!pl) return json(res, 410, { error: tr('e.unknownPlayer'), code: 'e.unknownPlayer' });
      const err = act(pl, body);
      broadcast();
      return json(res, err ? 400 : 200, err ? errOut(err) : { ok: true });
    }
    if (p === '/api/host') {
      if (!isHost(req, url)) return json(res, 403, { error: tr('e.hostOnly'), code: 'e.hostOnly' });
      const err = hostAct(body);
      broadcast();
      return json(res, err ? 400 : 200, err ? errOut(err) : { ok: true });
    }
  }
  res.writeHead(404); res.end();
});

// ---------------------------------------------------------------- tunnel Cloudflare
const { spawn } = require('child_process');
const https = require('https');
function cloudflaredPath() {
  const exe = process.platform === 'win32' ? 'cloudflared.exe' : 'cloudflared';
  return path.join(__dirname, 'outils', exe);
}
function download(url, dest, cb, hops = 0) {
  if (hops > 6) return cb(new Error('trop de redirections'));
  https.get(url, { headers: { 'User-Agent': 'volte' } }, res => {
    if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
      res.resume();
      return download(new URL(res.headers.location, url).toString(), dest, cb, hops + 1);
    }
    if (res.statusCode !== 200) { res.resume(); return cb(new Error('HTTP ' + res.statusCode)); }
    const tmp = dest + '.part';
    const out = fs.createWriteStream(tmp);
    const total = Number(res.headers['content-length']) || 0;
    let got = 0, lastPct = -1;
    res.on('data', d => {
      got += d.length;
      const pct = total ? Math.floor(got * 100 / total) : -1;
      if (pct !== lastPct && pct % 5 === 0) {
        lastPct = pct;
        tunnel.step = { k: 't.download', p: { pct } };
        process.stdout.write(`\r  Telechargement de cloudflared : ${pct}%   `);
        broadcast();
      }
    });
    res.pipe(out);
    out.on('finish', () => out.close(() => { fs.renameSync(tmp, dest); if (process.platform !== 'win32') fs.chmodSync(dest, 0o755); cb(null); }));
    out.on('error', cb);
  }).on('error', cb);
}
function ensureCloudflared(cb) {
  const dest = cloudflaredPath();
  if (fs.existsSync(dest)) return cb(null, dest);
  const arch = process.arch === 'arm64' ? 'arm64' : process.arch === 'ia32' ? '386' : 'amd64';
  const name = process.platform === 'win32' ? `cloudflared-windows-${arch}.exe`
    : process.platform === 'darwin' ? null : `cloudflared-linux-${arch}`;
  if (!name) return cb(new Error('systeme non pris en charge pour le telechargement automatique'));
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  console.log('  Premier lancement : telechargement de cloudflared (outil officiel Cloudflare, ~50 Mo)...');
  download(`https://github.com/cloudflare/cloudflared/releases/latest/download/${name}`, dest, err => cb(err, dest));
}
// deux services possibles : si un reseau ou un controle parental bloque l'un, on essaie l'autre
const PROVIDERS = {
  cloudflare: { label: 'Cloudflare', re: /https:\/\/(?!api\.)[a-z0-9-]+\.trycloudflare\.com/ },
  lhr: { label: 'localhost.run', re: /https:\/\/[a-z0-9-]+\.lhr\.life/ },
};
let tunnelProc = null, tunnelGen = 0;
tunnel.provider = process.env.VOLTE_TUNNEL === 'lhr' ? 'lhr' : 'cloudflare';
function stopTunnel() {
  tunnelGen++;
  if (tunnelProc) { try { tunnelProc.kill(); } catch { /* deja arrete */ } tunnelProc = null; }
}
function startTunnel(provider) {
  if (provider) tunnel.provider = provider;
  stopTunnel();
  const gen = tunnelGen;
  const prov = PROVIDERS[tunnel.provider];
  tunnel.state = 'starting'; tunnel.error = null; tunnel.url = null; tunnel.step = { k: 't.opening', p: { prov: prov.label } };
  broadcast();
  const launch = (bin, args) => {
    if (gen !== tunnelGen) return;
    tunnel.step = { k: 't.opening', p: { prov: prov.label } }; broadcast();
    let proc;
    try { proc = spawn(bin, args, { windowsHide: true }); } catch (e) { return fail(e.message); }
    tunnelProc = proc;
    let buf = '';
    const onData = d => {
      if (gen !== tunnelGen) return;
      buf = (buf + String(d)).slice(-4000);
      const m = buf.match(prov.re);
      if (m && !tunnel.url) {
        tunnel.url = m[0]; tunnel.state = 'on'; tunnel.step = null; tunnel.error = null;
        console.log(`  Telephones (4G ou n'importe quel Wi-Fi, ${prov.label}) : ${joinUrl()}`);
        broadcast();
      }
    };
    proc.stdout.on('data', onData);
    proc.stderr.on('data', onData);
    proc.on('error', e => fail(e.code === 'ENOENT' ? { k: 't.notFound', p: { bin } } : e.message));
    proc.on('exit', code => {
      if (gen !== tunnelGen || shuttingDown) return;
      tunnelProc = null;
      fail({ k: 't.stopped', p: { prov: prov.label, code } });
    });
    setTimeout(() => {
      if (gen === tunnelGen && !tunnel.url) { tunnel.error = { k: 't.slow', p: { prov: prov.label } }; broadcast(); }
    }, 30000);
  };
  const fail = msg => {
    if (gen !== tunnelGen) return;
    tunnel.state = 'failed'; tunnel.url = null; tunnel.step = null;
    tunnel.error = { k: 't.fail', p: { msg } };
    console.log('  ' + I18N.t('fr', 't.fail', { msg: typeof msg === 'object' ? I18N.t('fr', msg.k, msg.p) : msg }) + ' Nouvel essai dans 10 s...');
    broadcast();
    setTimeout(() => { if (gen === tunnelGen) startTunnel(); }, 10000);
  };
  if (tunnel.provider === 'lhr') {
    // SSH est deja installe dans Windows 10/11 : rien a telecharger
    launch('ssh', ['-T', '-o', 'StrictHostKeyChecking=accept-new', '-o', 'ServerAliveInterval=30', '-o', 'ExitOnForwardFailure=yes',
      '-R', `80:localhost:${PORT}`, 'nokey@localhost.run']);
  } else {
    ensureCloudflared((err, bin) => {
      if (err) return fail({ k: 't.dlFail', p: { msg: err.message } });
      launch(bin, ['tunnel', '--no-autoupdate', '--url', `http://localhost:${PORT}`]);
    });
  }
}
function openBrowser(u) {
  try {
    if (process.platform === 'win32') spawn('cmd', ['/c', `start "" "${u}"`], { windowsVerbatimArguments: true, windowsHide: true, detached: true, stdio: 'ignore' }).unref();
    else if (process.platform === 'darwin') spawn('open', [u], { detached: true, stdio: 'ignore' }).unref();
    else spawn('xdg-open', [u], { detached: true, stdio: 'ignore' }).on('error', () => {}).unref();
  } catch { /* pas de navigateur : l'adresse est affichee dans la fenetre */ }
}
let shuttingDown = false;
function shutdown() { shuttingDown = true; stopTunnel(); process.exit(0); }
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
process.on('SIGHUP', shutdown);
process.on('exit', () => { if (tunnelProc) tunnelProc.kill(); });

if (require.main === module) {
  server.listen(PORT, '0.0.0.0', () => {
    if (ONLINE) { console.log(`VOLTE en ligne sur le port ${PORT} : ouvre l'adresse du site pour creer une table.`); return; }
    console.log('');
    console.log('  VOLTE est lance !');
    console.log(`  Ecran de jeu (sur cet ordinateur) : ${hostUrl()}`);
    console.log(`  Telephones (meme Wi-Fi)          : ${lanUrl()}`);
    console.log('');
    console.log('  Laisse cette fenetre ouverte pendant la partie. Ferme-la pour arreter.');
    console.log('');
    if (process.env.VOLTE_NO_BROWSER !== '1') openBrowser(hostUrl());
    if (process.env.VOLTE_WIFI_SEUL !== '1') startTunnel(); else { tunnel.error = { k: 't.disabled' }; tunnel.state = 'failed'; }
  });
}
module.exports = { HOST_KEY, server, game, rooms, ONLINE, act, hostAct, canPlay, top, broadcast };
