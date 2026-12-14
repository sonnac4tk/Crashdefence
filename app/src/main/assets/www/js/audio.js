/* CrashDefence - sons e música
 * Sons gravados: Kenney (kenney.nl) e "Apple Cider Juiced!" de Zane Little Music (OpenGameArt), todos CC0.
 * Explosões e efeitos especiais são sintetizados. Se um arquivo não carregar, cai para um som sintetizado. */
(function (G) {
  'use strict';
  const CD = (G.CD = G.CD || {});

  const SONS = ['clique', 'compra', 'erro', 'moeda', 'vitoria', 'derrota', 'pedra', 'quebra', 'batida_2', 'madeira'];

  const Audio = {
    ctx: null, enabled: true, musicOn: true, buf: {}, loading: {},
    music: null, musicName: null, wantMusic: null, lastBoom: 0,
    init() {
      if (this.ctx) return;
      try {
        const AC = G.AudioContext || G.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.enabled ? 0.8 : 0;
        this.master.connect(this.ctx.destination);
        this.musicGain = this.ctx.createGain();
        this.musicGain.gain.value = this.musicOn ? 0.32 : 0;
        this.musicGain.connect(this.master);
        for (const n of SONS) this._load(n);
        if (this.wantMusic) this.playMusic(this.wantMusic);
      } catch (e) { this.ctx = null; }
    },
    _load(name) {
      if (this.buf[name] || this.loading[name] || !this.ctx) return this.loading[name] || Promise.resolve(this.buf[name] || null);
      const p = fetch('audio/' + name + '.ogg')
        .then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
        .then(a => new Promise((ok, fail) => this.ctx.decodeAudioData(a, ok, fail)))
        .then(b => { this.buf[name] = b; return b; })
        .catch(() => null);
      this.loading[name] = p;
      return p;
    },
    resume() { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); },
    setEnabled(on) { this.enabled = on; if (this.master) this.master.gain.value = on ? 0.8 : 0; },
    setMusic(on) { this.musicOn = on; if (this.musicGain) this.musicGain.gain.value = on ? 0.32 : 0; },

    play(name, vol, rate) {
      if (!this.ctx || !this.enabled) return true;
      const b = this.buf[name];
      if (!b) { this._load(name); return false; }
      const s = this.ctx.createBufferSource();
      s.buffer = b;
      s.playbackRate.value = rate || (0.92 + Math.random() * 0.16);
      const g = this.ctx.createGain();
      g.gain.value = vol === undefined ? 1 : vol;
      s.connect(g); g.connect(this.master);
      s.start();
      return true;
    },

    // ---------- música ----------
    playMusic(name) {
      this.wantMusic = name;
      if (!this.ctx) return;
      if (this.musicName === name && this.music) return;
      this.stopMusic(true);
      this.musicName = name;
      this._load(name).then(b => {
        if (!b || this.musicName !== name || this.music) return;
        const s = this.ctx.createBufferSource();
        s.buffer = b; s.loop = true;
        s.connect(this.musicGain);
        s.start();
        this.music = s;
      });
    },
    stopMusic(keepWish) {
      if (!keepWish) this.wantMusic = null;
      if (this.music) { try { this.music.stop(); } catch (e) { /* já parou */ } this.music = null; }
      this.musicName = null;
    },
    levelMusic(lv) { this.playMusic('musica_' + (((lv - 1) % 5) + 1)); },

    // ---------- sintetizados ----------
    _noise(dur, freq, vol, type) {
      if (!this.ctx || !this.enabled) return;
      const c = this.ctx, n = Math.floor(c.sampleRate * dur);
      const buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
      const s = c.createBufferSource(); s.buffer = buf;
      const f = c.createBiquadFilter(); f.type = type || 'lowpass'; f.frequency.value = freq;
      const g = c.createGain(); g.gain.value = vol;
      s.connect(f); f.connect(g); g.connect(this.master); s.start();
    },
    _tone(freq, dur, type, vol, slide, delay) {
      if (!this.ctx || !this.enabled) return;
      const c = this.ctx, now = c.currentTime + (delay || 0);
      const o = c.createOscillator(), g = c.createGain();
      o.type = type || 'square'; o.frequency.setValueAtTime(freq, now);
      if (slide) o.frequency.exponentialRampToValueAtTime(slide, now + dur);
      g.gain.setValueAtTime(vol || 0.15, now); g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      o.connect(g); g.connect(this.master); o.start(now); o.stop(now + dur + 0.02);
    },

    // ---------- efeitos do jogo ----------
    _rate: {},
    _ok(ev, ms) { const now = performance.now(); if (now - (this._rate[ev] || 0) < ms) return false; this._rate[ev] = now; return true; },
    on(ev, d) {
      d = d || {};
      switch (ev) {
        case 'boom':
          if (!this._ok('boom', 70)) return;
          this._noise(d.big ? 0.6 : 0.35, d.big ? 500 : 900, d.big ? 0.55 : 0.3); this._tone(110, 0.25, 'sawtooth', 0.08, 40);
          if (d.big) this.play('pedra', 0.35, 0.6 + Math.random() * 0.1);
          break;
        case 'shoot':
          if (!this._ok('shoot' + d.w, 60)) return;
          switch (d.w) {
            case 'estilingue': this._tone(700, 0.08, 'triangle', 0.08, 300); break;
            case 'lata': this._tone(160, 0.15, 'square', 0.1, 60); this._noise(0.12, 1200, 0.15); break;
            case 'parafuso': this._tone(1200, 0.03, 'square', 0.04, 800); break;
            case 'torradeira': this._tone(900, 0.05, 'square', 0.05, 1400); break;
            case 'robo': this._tone(220, 0.12, 'sawtooth', 0.08, 90); this.play('batida_2', 0.3, 1.5); break;
            case 'botijao': this._noise(0.5, 2000, 0.2, 'bandpass'); this._tone(300, 0.4, 'sawtooth', 0.05, 900); break;
            case 'arpao': this._tone(400, 0.12, 'triangle', 0.1, 1200); break;
            default: this._tone(500, 0.08, 'square', 0.06, 200);
          }
          break;
        case 'lob': if (this._ok('lob', 100)) { this._tone(300, 0.25, 'triangle', 0.08, 120); if (d.w === 'panela') this._tone(1800, 0.3, 'sine', 0.04, 2200, 0.05); } break;
        case 'zap': if (this._ok('zap', 90)) { this._noise(0.18, 5000, 0.15, 'highpass'); this._tone(1500, 0.12, 'sawtooth', 0.05, 300); } break;
        case 'gust': if (this._ok('gust', 150)) this._noise(0.4, 900, 0.2, 'bandpass'); break;
        case 'flame': if (this._ok('flame', 120)) this._noise(0.3, 1800, 0.12, 'bandpass'); break;
        case 'beam': this._tone(1800, 0.25, 'sine', 0.08, 600); this._tone(2400, 0.1, 'sine', 0.05, 0, 0.12); break;
        case 'saw': if (this._ok('saw', 120)) this._tone(800, 0.25, 'sawtooth', 0.04, 1200); break;
        case 'build': this.play('madeira', 0.7, 1); this._tone(330, 0.08, 'square', 0.08, 0); this._tone(494, 0.1, 'square', 0.08, 0, 0.07); break;
        case 'upgrade': [523, 659, 784, d.lvl >= 10 ? 1319 : 1047].forEach((f, i) => this._tone(f, 0.12, 'square', 0.08, 0, i * 0.06)); break;
        case 'sell': this.play('moeda', 0.6, 0.9); this._tone(600, 0.15, 'square', 0.06, 300); break;
        case 'smash': this.play('batida_2', 0.6, 0.9 + Math.random() * 0.2); this.play('pedra', 0.4, 1.3); break;
        case 'broken': this.play('quebra', 0.6, 0.9 + Math.random() * 0.2); break;
        case 'loot': if (d.good) this.play('moeda', 0.7, 1.1); break;
        case 'die': if (this._ok('die', 50)) { this._tone(700 + Math.random() * 300, 0.14, 'square', 0.06, 180); } break;
        case 'bossDie': this._noise(1.4, 400, 0.7); [523, 392, 262, 131].forEach((f, i) => this._tone(f, 0.3, 'sawtooth', 0.12, 0, i * 0.18)); break;
        case 'bite': this._tone(180, 0.2, 'sawtooth', 0.14, 80); this.play('batida_2', 0.7, 0.8); break;
        case 'wave': [392, 523, 659].forEach((f, i) => this._tone(f, 0.14, 'square', 0.08, 0, i * 0.08)); break;
        case 'waveDone': [659, 784].forEach((f, i) => this._tone(f, 0.12, 'triangle', 0.1, 0, i * 0.08)); break;
        case 'boss': case 'roar': this._tone(90, 0.7, 'sawtooth', 0.18, 55); this._noise(0.6, 500, 0.25); break;
        case 'early': this.play('moeda', 0.7, 1.2); break;
        case 'click': if (!this.play('clique', 0.6, 1)) this._tone(600, 0.05, 'square', 0.06); break;
        case 'buy': if (!this.play('compra', 0.8, 1)) { this._tone(523, 0.1, 'square', 0.1); this._tone(784, 0.15, 'square', 0.1, 0, 0.09); } break;
        case 'error': if (!this.play('erro', 0.6, 1)) this._tone(200, 0.15, 'square', 0.08); break;
        case 'win': this.stopMusic(); if (!this.play('vitoria', 0.9, 1)) [523, 659, 784, 1047].forEach((f, i) => this._tone(f, 0.22, 'square', 0.12, 0, i * 0.14)); break;
        case 'lose': this.stopMusic(); if (!this.play('derrota', 0.9, 1)) [392, 330, 262, 196].forEach((f, i) => this._tone(f, 0.25, 'sawtooth', 0.1, 0, i * 0.16)); break;
      }
    }
  };

  CD.Audio = Audio;
})(typeof window !== 'undefined' ? window : globalThis);
