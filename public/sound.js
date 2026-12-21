// Sons et musique de VOLTE, fabriques en direct avec Web Audio (aucun fichier audio).
(function () {
  let ctx = null, master = null, sfxGain = null, musicGain = null;
  const state = {
    sfx: localStorage.getItem('volte-sfx') !== '0',
    music: localStorage.getItem('volte-music') !== '0',
  };

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
    sfxGain = ctx.createGain(); sfxGain.gain.value = state.sfx ? 0.55 : 0; sfxGain.connect(master);
    musicGain = ctx.createGain(); musicGain.gain.value = state.music ? 1.1 : 0; musicGain.connect(master);
    startMusic();
  }
  // le navigateur n'autorise le son qu'apres un clic
  ['pointerdown', 'keydown'].forEach(t => addEventListener(t, init, { capture: true }));

  function tone(freq, dur, { type = 'sine', vol = 0.5, to = null, at = 0, attack = 0.005, dest = sfxGain } = {}) {
    if (!ctx) return;
    const t = ctx.currentTime + at;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest);
    o.start(t); o.stop(t + dur + 0.05);
  }
  let noiseBuf = null;
  function noise(dur, { vol = 0.3, from = 4000, to = 800, at = 0, q = 1, dest = sfxGain, type = 'bandpass' } = {}) {
    if (!ctx) return;
    if (!noiseBuf) {
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const t = ctx.currentTime + at;
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(dest);
    s.start(t); s.stop(t + dur + 0.05);
  }

  const N = n => 440 * Math.pow(2, (n - 69) / 12); // note MIDI -> Hz
  const SFX = {
    play() { noise(0.18, { vol: 0.35, from: 6000, to: 900 }); tone(520, 0.08, { type: 'triangle', vol: 0.25, at: 0.08 }); },
    draw() { noise(0.1, { vol: 0.18, from: 2500, to: 1200 }); tone(700, 0.08, { vol: 0.15, to: 500 }); },
    turn() { tone(N(76), 0.12, { type: 'triangle', vol: 0.18 }); tone(N(83), 0.16, { type: 'triangle', vol: 0.18, at: 0.08 }); },
    skip() { tone(330, 0.14, { type: 'square', vol: 0.18 }); tone(165, 0.25, { type: 'square', vol: 0.2, at: 0.13 }); },
    rev() { tone(300, 0.22, { type: 'sawtooth', vol: 0.15, to: 900 }); tone(900, 0.22, { type: 'sawtooth', vol: 0.12, to: 300, at: 0.2 }); },
    plus(n) {
      const big = n >= 4;
      tone(big ? 140 : 180, big ? 0.7 : 0.45, { vol: 0.8, to: 35 });
      noise(big ? 0.6 : 0.35, { vol: 0.5, from: 1500, to: 60, type: 'lowpass' });
      if (big) tone(N(45), 0.5, { type: 'sawtooth', vol: 0.12, at: 0.1, to: N(33) });
    },
    stack(n) { SFX.plus(n); [0, 0.1, 0.2].forEach((a, i) => tone(N(72 + i * 4), 0.12, { type: 'square', vol: 0.08, at: 0.25 + a })); },
    wild() { [72, 76, 79, 84].forEach((n, i) => tone(N(n), 0.25, { type: 'triangle', vol: 0.2, at: i * 0.06 })); },
    last() { [79, 84, 88, 91].forEach((n, i) => tone(N(n), 0.35, { type: 'sine', vol: 0.3, at: i * 0.07 })); },
    catch() { for (let i = 0; i < 4; i++) tone(i % 2 ? 620 : 880, 0.12, { type: 'square', vol: 0.15, at: i * 0.12 }); },
    swap() { tone(400, 0.3, { type: 'triangle', vol: 0.25, to: 1200 }); tone(1200, 0.3, { type: 'triangle', vol: 0.2, to: 400, at: 0.15 }); },
    jump() { tone(N(84), 0.08, { type: 'square', vol: 0.12 }); tone(N(91), 0.18, { type: 'square', vol: 0.12, at: 0.07 }); noise(0.15, { vol: 0.2, from: 8000, to: 3000 }); },
    mirror() { [88, 84, 91, 96].forEach((n, i) => tone(N(n), 0.4, { type: 'sine', vol: 0.22, at: i * 0.05 })); tone(1200, 0.5, { type: 'triangle', vol: 0.1, to: 300, at: 0.2 }); },
    shield() { tone(180, 0.35, { type: 'square', vol: 0.15, to: 120 }); tone(N(76), 0.4, { type: 'triangle', vol: 0.25, at: 0.05 }); tone(N(83), 0.5, { type: 'triangle', vol: 0.2, at: 0.12 }); noise(0.3, { vol: 0.15, from: 3000, to: 6000, at: 0.02 }); },
    rain() { for (let i = 0; i < 26; i++) noise(0.05, { vol: 0.12 + Math.random() * 0.1, from: 3000 + Math.random() * 4000, to: 1500, at: Math.random() * 1.4, q: 3 }); tone(N(64), 0.6, { type: 'triangle', vol: 0.12, to: N(57) }); },
    tick(urgent) { tone(urgent ? 1500 : 1100, 0.05, { type: 'square', vol: urgent ? 0.12 : 0.06 }); },
    timeout() { tone(200, 0.5, { type: 'sawtooth', vol: 0.2 }); tone(150, 0.5, { type: 'sawtooth', vol: 0.15, at: 0.05 }); },
    emote() { tone(700, 0.12, { vol: 0.25, to: 1400 }); },
    join() { tone(N(72), 0.12, { type: 'triangle', vol: 0.2 }); tone(N(79), 0.2, { type: 'triangle', vol: 0.2, at: 0.1 }); },
    win() {
      const seq = [72, 76, 79, 84, 79, 84, 88];
      seq.forEach((n, i) => { tone(N(n), 0.3, { type: 'square', vol: 0.12, at: i * 0.13 }); tone(N(n - 12), 0.3, { type: 'triangle', vol: 0.18, at: i * 0.13 }); });
      tone(N(96), 0.9, { type: 'triangle', vol: 0.2, at: seq.length * 0.13 });
    },
  };

  // ---------------- musique : petit trio de jazz (vibraphone, piano, contrebasse, balais)
  // Composition originale ; les sons d'instruments viennent de la banque FluidR3_GM (CC BY 3.0, voir sons/CREDITS.md).
  // 16 mesures en boucle : le vibraphone joue le theme, puis le piano improvise une reponse.
  const BANKS = {                                         // un echantillon toutes les 3 notes, transpose pour les autres
    piano: { lo: 48, hi: 84 }, contrebasse: { lo: 24, hi: 57 }, vibraphone: { lo: 60, hi: 87 },
  };
  const buffers = {};
  let banksLoading = false;
  function loadBanks() {
    if (banksLoading || !ctx) return;
    banksLoading = true;
    for (const [inst, r] of Object.entries(BANKS)) {
      buffers[inst] = {};
      for (let m = r.lo; m <= r.hi; m += 3) {
        fetch(`sons/${inst}/${m}.mp3`).then(res => res.arrayBuffer())
          .then(data => new Promise((ok, ko) => ctx.decodeAudioData(data, ok, ko)))
          .then(buf => { buffers[inst][m] = buf; }).catch(() => {});
      }
    }
  }
  // joue une note d'instrument : echantillon le plus proche, transpose, avec une petite fin douce
  function play(inst, midi, at, dur, vol) {
    const r = BANKS[inst], bank = buffers[inst];
    if (!bank) return;
    let key = r.lo + Math.round((Math.min(r.hi, Math.max(r.lo, midi)) - r.lo) / 3) * 3;
    if (!bank[key]) { key = Object.keys(bank).map(Number).sort((x, y) => Math.abs(x - midi) - Math.abs(y - midi))[0]; if (key === undefined) return; }
    const t = ctx.currentTime + Math.max(0, at + (Math.random() - 0.5) * 0.012);   // un peu de « jeu humain »
    const src = ctx.createBufferSource(), g = ctx.createGain();
    src.buffer = bank[key];
    src.playbackRate.value = Math.pow(2, (midi - key) / 12);
    const v = vol * (0.88 + Math.random() * 0.24);
    g.gain.setValueAtTime(v, t);
    g.gain.setValueAtTime(v, t + dur);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.25);
    src.connect(g); g.connect(musicGain);
    src.start(t); src.stop(t + dur + 0.3);
  }
  const BPM = 120, E = 60 / BPM / 2, SWING = 0.36;       // croche ; retard des croches du temps faible (swing)
  // Fmaj9 Dm7 Gm9 C9 Am7 D7(b9) Gm9 C9 : voicings sans fondamentale, comme au piano jazz
  const PROG = [
    { root: 41, third: 4, voice: [57, 60, 64, 67] },
    { root: 38, third: 3, voice: [57, 60, 62, 65] },
    { root: 43, third: 3, voice: [58, 62, 65, 69] },
    { root: 36, third: 4, voice: [58, 62, 64, 67] },
    { root: 45, third: 3, voice: [55, 60, 64, 67] },
    { root: 38, third: 4, voice: [57, 60, 63, 66] },
    { root: 43, third: 3, voice: [58, 62, 65, 69] },
    { root: 36, third: 4, voice: [58, 62, 64, 67] },
  ];
  // theme au vibraphone : [croche, note, longueur en croches]
  const THEME = [
    [[0, 72, 1], [1, 69, 1], [2, 72, 2], [4, 76, 2], [6, 74, 1], [7, 72, 1]],
    [[0, 69, 3], [4, 65, 1], [5, 67, 1], [6, 69, 2]],
    [[0, 70, 1], [1, 74, 1], [2, 77, 2], [4, 76, 1], [5, 74, 1], [6, 70, 2]],
    [[0, 72, 4], [5, 70, 1], [6, 67, 1], [7, 64, 1]],
    [[0, 72, 1], [1, 76, 1], [2, 79, 2], [4, 77, 1], [5, 76, 1], [6, 72, 2]],
    [[0, 74, 2], [2, 78, 1], [3, 81, 2], [6, 78, 1], [7, 74, 1]],
    [[0, 77, 2], [2, 74, 1], [3, 70, 1], [4, 74, 2], [6, 72, 1], [7, 70, 1]],
    [[0, 69, 1], [1, 70, 1], [2, 72, 1], [3, 76, 1], [4, 79, 3]],
  ];
  // reponse du piano (2e partie)
  const SOLO = [
    [[1, 76, 1], [2, 77, 1], [3, 79, 1], [4, 81, 2], [7, 79, 1]],
    [[0, 77, 1], [1, 76, 1], [2, 74, 1], [3, 72, 1], [4, 69, 3]],
    [[1, 70, 1], [2, 74, 1], [3, 77, 1], [4, 81, 1], [5, 79, 1], [6, 77, 1], [7, 74, 1]],
    [[0, 76, 2], [3, 74, 1], [4, 72, 1], [5, 70, 1], [6, 67, 2]],
    [[0, 69, 1], [1, 72, 1], [2, 76, 1], [3, 79, 1], [4, 81, 2], [6, 79, 1], [7, 76, 1]],
    [[0, 78, 2], [2, 75, 1], [3, 72, 1], [4, 69, 1], [5, 66, 1], [6, 69, 2]],
    [[0, 70, 1], [1, 74, 1], [2, 77, 2], [5, 76, 1], [6, 74, 1], [7, 72, 1]],
    [[0, 70, 2], [2, 67, 1], [3, 64, 1], [4, 65, 4]],
  ];
  // accompagnement du piano : quelques rythmes qui tournent (croche de depart, longueur)
  const COMP = [[[0, 2], [3, 1]], [[1, 1], [4, 2]], [[0, 3], [5, 1]], [[2, 1], [3, 2], [7, 1]]];
  function walk(i) {                                      // contrebasse qui marche vers l'accord suivant
    const c = PROG[i % 8], next = PROG[(i + 1) % 8].root;
    const approach = next + (next > c.root + 7 ? -1 : 1);
    return [c.root, c.root + c.third, c.root + 7, approach];
  }
  function brush(at, vol, dur) {                          // balais sur la caisse claire
    noise(dur, { vol, from: 5000, to: 2500, at, dest: musicGain, type: 'bandpass', q: 0.6 });
  }
  let step = 0, nextT = 0, timer = null;
  function startMusic() {
    loadBanks();
    if (timer) return;
    nextT = ctx.currentTime + 0.3;
    timer = setInterval(schedule, 25);
  }
  function schedule() {
    while (nextT < ctx.currentTime + 0.2) {
      const s = step % 8, bar = Math.floor(step / 8) % 16, i = bar % 8, chord = PROG[i];
      const solo = bar >= 8;
      const at = nextT - ctx.currentTime + (s % 2 ? E * SWING : 0);
      if (s % 2 === 0) play('contrebasse', walk(i)[s / 2], at, E * 1.8, 0.9);
      for (const [st, len] of COMP[(bar + (solo ? 1 : 0)) % COMP.length]) {
        if (st === s) for (const n of chord.voice) play('piano', n, at, E * len * 0.9, solo ? 0.13 : 0.16);
      }
      for (const [st, n, len] of (solo ? SOLO : THEME)[i]) {
        if (st === s) play(solo ? 'piano' : 'vibraphone', n, at, E * len * 0.95, solo ? 0.34 : 0.42);
      }
      // batterie aux balais : frottement sur chaque temps, petit coup sur 2 et 4, cymbale tres douce
      if (s % 2 === 0) brush(at, 0.025, E * 1.9);
      if (s === 2 || s === 6) brush(at, 0.05, 0.09);
      if (s % 2 === 0 || s === 3 || s === 7) noise(0.18, { vol: s % 2 ? 0.012 : 0.02, from: 7000, to: 5000, at, dest: musicGain, type: 'highpass' });
      if (s === 0 && i % 2 === 0) tone(70, 0.25, { vol: 0.12, to: 50, at, dest: musicGain });   // grosse caisse discrete
      step++; nextT += E;
    }
  }

  window.Sound = {
    play(name, arg) { if (!ctx || !state.sfx) return; try { SFX[name] && SFX[name](arg); } catch (e) { /* ignore */ } },
    get sfx() { return state.sfx; },
    get music() { return state.music; },
    toggleSfx() { state.sfx = !state.sfx; localStorage.setItem('volte-sfx', state.sfx ? '1' : '0'); init(); if (sfxGain) sfxGain.gain.value = state.sfx ? 0.55 : 0; return state.sfx; },
    toggleMusic() { state.music = !state.music; localStorage.setItem('volte-music', state.music ? '1' : '0'); init(); if (musicGain) musicGain.gain.setTargetAtTime(state.music ? 1.1 : 0, ctx.currentTime, 0.2); return state.music; },
    duck(on) { if (musicGain && state.music) musicGain.gain.setTargetAtTime(on ? 0.45 : 1.1, ctx.currentTime, 0.3); },
  };
})();
