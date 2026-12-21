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
    musicGain = ctx.createGain(); musicGain.gain.value = state.music ? 0.16 : 0; musicGain.connect(master);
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

  // ---------------- musique : pop arcade avec une touche de jazz (composition originale, generee en direct)
  // 16 mesures en boucle : 8 avec la melodie, 8 plus calmes avec des petits arpeges facon borne d'arcade.
  // Croches swinguees, basse qui marche, accords de piano electrique, batterie avec ride jazz.
  const BPM = 116, E = 60 / BPM / 2, SWING = 0.34;      // duree d'une croche, retard des croches du temps faible
  // accords (fa majeur) : Fmaj7 Dm7 Gm7 C7 Am7 D7 Gm7 C7 ; voicings sans fondamentale, facon jazz
  const PROG = [
    { root: 41, third: 4, voice: [57, 60, 64, 67] },     // Fmaj9
    { root: 38, third: 3, voice: [57, 60, 62, 65] },     // Dm7
    { root: 43, third: 3, voice: [58, 62, 65, 69] },     // Gm9
    { root: 36, third: 4, voice: [58, 62, 64, 67] },     // C9
    { root: 45, third: 3, voice: [55, 60, 64, 69] },     // Am7
    { root: 38, third: 4, voice: [57, 60, 63, 66] },     // D7(b9)
    { root: 43, third: 3, voice: [58, 62, 65, 69] },     // Gm9
    { root: 36, third: 4, voice: [58, 62, 64, 67] },     // C9
  ];
  // melodie : [croche, note MIDI, longueur en croches], une ligne par mesure
  const MELODY = [
    [[0, 72, 1], [1, 69, 1], [2, 72, 2], [4, 76, 2], [6, 74, 1], [7, 72, 1]],
    [[0, 69, 3], [4, 65, 1], [5, 67, 1], [6, 69, 2]],
    [[0, 70, 1], [1, 74, 1], [2, 77, 2], [4, 76, 1], [5, 74, 1], [6, 70, 2]],
    [[0, 72, 4], [5, 70, 1], [6, 67, 1], [7, 64, 1]],
    [[0, 72, 1], [1, 76, 1], [2, 79, 2], [4, 77, 1], [5, 76, 1], [6, 72, 2]],
    [[0, 74, 2], [2, 78, 1], [3, 81, 2], [6, 78, 1], [7, 74, 1]],
    [[0, 77, 2], [2, 74, 1], [3, 70, 1], [4, 74, 2], [6, 72, 1], [7, 70, 1]],
    [[0, 69, 1], [1, 70, 1], [2, 72, 1], [3, 76, 1], [4, 79, 3]],
  ];
  function lead(n, dur, at) {                               // lead « arcade » : carre + triangle legerement desaccorde
    tone(N(n), dur, { type: 'square', vol: 0.05, at, dest: musicGain, attack: 0.012 });
    tone(N(n) * 1.004, dur * 1.1, { type: 'triangle', vol: 0.07, at, dest: musicGain, attack: 0.012 });
  }
  function keys(notes, dur, at, vol = 0.055) {              // piano electrique doux
    for (const n of notes) {
      tone(N(n), dur, { type: 'sine', vol, at, dest: musicGain, attack: 0.008 });
      tone(N(n) * 2, dur * 0.4, { type: 'triangle', vol: vol * 0.25, at, dest: musicGain, attack: 0.004 });
    }
  }
  function bassNote(n, at) {
    tone(N(n), E * 1.7, { type: 'triangle', vol: 0.55, at, dest: musicGain, attack: 0.01 });
    tone(N(n), E * 0.5, { type: 'sine', vol: 0.3, at, dest: musicGain, attack: 0.003 });
  }
  function walk(i) {                                        // basse qui marche : fondamentale, tierce, quinte, note d'approche
    const c = PROG[i % 8], next = PROG[(i + 1) % 8].root;
    const approach = next + (next > c.root + 7 ? -1 : 1);
    return [c.root, c.root + c.third, c.root + 7, approach];
  }
  let step = 0, nextT = 0, timer = null;
  function startMusic() {
    if (timer) return;
    nextT = ctx.currentTime + 0.1;
    timer = setInterval(schedule, 25);
  }
  function schedule() {
    while (nextT < ctx.currentTime + 0.15) {
      const s = step % 8, bar = Math.floor(step / 8) % 16, i = bar % 8, chord = PROG[i];
      const B = bar >= 8;                                   // 2e partie : sans melodie
      const at = Math.max(0, nextT - ctx.currentTime + (s % 2 ? E * SWING : 0));
      // basse
      if (s % 2 === 0) bassNote(walk(i)[s / 2], at);
      // piano : rythme « charleston » (1 et le « et » du 2), decale dans la 2e partie
      if (!B && (s === 0 || s === 3)) keys(chord.voice, s === 0 ? E * 1.6 : E * 1.2, at);
      if (B && (s === 1 || s === 4 || s === 7)) keys(chord.voice, E * 0.9, at, 0.045);
      // melodie
      if (!B) for (const [st, n, len] of MELODY[i]) if (st === s) lead(n, E * len * 0.92, at);
      // arpeges d'arcade a la fin des mesures 12 et 16
      if (B && (i === 3 || i === 7) && s >= 4) {
        const arp = chord.voice.map(n => n + 12);
        for (let k = 0; k < 2; k++) tone(N(arp[((s - 4) * 2 + k) % 4] + 12), E * 0.45, { type: 'square', vol: 0.035, at: at + k * E / 2, dest: musicGain });
      }
      // batterie
      if (s === 0 || s === 4 || (s === 7 && i === 7)) tone(120, 0.14, { vol: 0.4, to: 42, at, dest: musicGain });
      if (s === 2 || s === 6) { noise(0.13, { vol: 0.13, from: 2200, to: 1100, at, dest: musicGain }); tone(190, 0.06, { type: 'triangle', vol: 0.08, at, dest: musicGain }); }
      if (s !== 1 && s !== 5) noise(s % 2 ? 0.06 : 0.12, { vol: s % 2 ? 0.05 : 0.08, from: 9500, to: 7000, at, dest: musicGain, type: 'highpass' });  // ride
      if (s === 2 || s === 6) noise(0.03, { vol: 0.06, from: 8000, to: 6000, at, dest: musicGain, type: 'highpass' });                  // charleston au pied
      step++; nextT += E;
    }
  }

  window.Sound = {
    play(name, arg) { if (!ctx || !state.sfx) return; try { SFX[name] && SFX[name](arg); } catch (e) { /* ignore */ } },
    get sfx() { return state.sfx; },
    get music() { return state.music; },
    toggleSfx() { state.sfx = !state.sfx; localStorage.setItem('volte-sfx', state.sfx ? '1' : '0'); init(); if (sfxGain) sfxGain.gain.value = state.sfx ? 0.55 : 0; return state.sfx; },
    toggleMusic() { state.music = !state.music; localStorage.setItem('volte-music', state.music ? '1' : '0'); init(); if (musicGain) musicGain.gain.setTargetAtTime(state.music ? 0.16 : 0, ctx.currentTime, 0.2); return state.music; },
    duck(on) { if (musicGain && state.music) musicGain.gain.setTargetAtTime(on ? 0.06 : 0.16, ctx.currentTime, 0.3); },
  };
})();
