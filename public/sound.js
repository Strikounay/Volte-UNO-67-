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

  // ---------------- musique : petite boucle joyeuse generee en direct
  const BPM = 104, STEP = 60 / BPM / 2;       // croches
  const CHORDS = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]; // Am F C G
  const MELO = [0, 2, 1, 2, 0, 2, 1, 2, 1, 2, 0, 2, 1, 0, 2, 1];
  let step = 0, nextT = 0, timer = null;
  function startMusic() {
    if (timer) return;
    nextT = ctx.currentTime + 0.1;
    timer = setInterval(schedule, 25);
  }
  function schedule() {
    while (nextT < ctx.currentTime + 0.12) {
      const bar = Math.floor(step / 8) % CHORDS.length, s = step % 8, ch = CHORDS[bar];
      const at = nextT - ctx.currentTime;
      if (s === 0 || s === 4 || s === 6) tone(N(ch[0] - 24), STEP * 1.8, { type: 'triangle', vol: 0.5, at, dest: musicGain });
      const n = ch[MELO[(step % 16)]] + 12 + (s === 7 ? 12 : 0);
      tone(N(n), STEP * 0.9, { type: 'square', vol: 0.06, at, dest: musicGain, attack: 0.01 });
      if (s % 2 === 1) noise(0.05, { vol: 0.12, from: 9000, to: 7000, at, dest: musicGain, type: 'highpass' });
      if (s === 0 || s === 4) tone(110, 0.12, { vol: 0.35, to: 45, at, dest: musicGain });
      if (s === 2 || s === 6) noise(0.12, { vol: 0.15, from: 2500, to: 1200, at, dest: musicGain });
      step++; nextT += STEP;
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
