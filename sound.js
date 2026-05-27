// SoundManager — gera todos os efeitos sonoros via Web Audio API (sem arquivos externos).
// Cada som é construído com osciladores e ruído filtrado, programado no tempo do AudioContext.
class SoundManager {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = 0.35;
  }

  // Inicializa o AudioContext na primeira vez (precisa de gesto do usuário em alguns browsers)
  _ensureCtx() {
    if (!this.ctx) {
      try {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        this.ctx = new Ctx();
      } catch (e) {
        return false;
      }
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return true;
  }

  unlock() { this._ensureCtx(); }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  // Tom com envelope ADSR simplificado e rampa opcional de frequência
  _beep(time, freq, duration, type = 'square', vol = 1, freqEnd = null) {
    if (this.muted || !this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, time);
    if (freqEnd != null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(freqEnd, 0.01), time + duration);
    }
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(this.master * vol, time + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(time);
    osc.stop(time + duration + 0.02);
  }

  // Ruído branco filtrado (pra impactos)
  _noise(time, duration, vol = 1, filterFreq = 1000, filterQ = 1) {
    if (this.muted || !this.ctx) return;
    const bufSize = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
    const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufSize);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = filterQ;
    const gain = this.ctx.createGain();
    gain.gain.value = this.master * vol;
    src.connect(filter).connect(gain).connect(this.ctx.destination);
    src.start(time);
  }

  play(name) {
    if (!this._ensureCtx()) return;
    const fn = SoundManager.LIBRARY[name];
    if (fn) fn.call(this, this.ctx.currentTime);
  }
}

// Biblioteca de sons do jogo
SoundManager.LIBRARY = {
  jump(t)        { this._beep(t, 380, 0.12, 'square', 0.4, 720); },
  shoot(t)       { this._beep(t, 900, 0.06, 'square', 0.22, 400); },
  hit(t)         { this._beep(t, 220, 0.08, 'sawtooth', 0.4, 100); },
  kill(t) {
    this._beep(t,         440, 0.06, 'square', 0.35, 200);
    this._beep(t + 0.05,  220, 0.12, 'square', 0.3,  80);
  },
  stomp(t) {
    this._beep(t, 180, 0.1, 'square', 0.45, 90);
    this._noise(t, 0.05, 0.2, 300);
  },
  crystal(t) {
    this._beep(t,        660, 0.07, 'sine', 0.4);
    this._beep(t + 0.06, 990, 0.1,  'sine', 0.4);
  },
  hurt(t) {
    this._beep(t, 220, 0.2, 'sawtooth', 0.45, 60);
    this._noise(t, 0.08, 0.18, 400);
  },
  spikeDeath(t) {
    this._beep(t, 660, 0.5, 'sawtooth', 0.5, 50);
    this._noise(t, 0.35, 0.25, 200);
    this._beep(t + 0.3, 140, 0.4, 'square', 0.3, 40);
  },
  portal(t) {
    this._beep(t,        440, 0.08, 'sine', 0.4);
    this._beep(t + 0.08, 660, 0.08, 'sine', 0.4);
    this._beep(t + 0.16, 880, 0.2,  'sine', 0.4);
  },
  portalUnlock(t) {
    this._beep(t,        523, 0.1, 'sine',   0.4);
    this._beep(t + 0.08, 659, 0.1, 'sine',   0.4);
    this._beep(t + 0.16, 784, 0.12, 'sine',  0.4);
    this._beep(t + 0.26, 1047, 0.28, 'sine', 0.45);
  },
  portalLocked(t) {
    this._beep(t,        140, 0.12, 'sawtooth', 0.35, 80);
    this._beep(t + 0.1,  100, 0.16, 'sawtooth', 0.3,  60);
  },
  bossHit(t) {
    this._beep(t, 140, 0.12, 'sawtooth', 0.45, 60);
  },
  bossShoot(t) {
    this._beep(t, 280, 0.1, 'sawtooth', 0.18, 140);
  },
  flyerShoot(t) {
    this._beep(t, 720, 0.07, 'sawtooth', 0.18, 300);
  },
  bossJump(t) {
    this._beep(t, 200, 0.18, 'square', 0.3, 380);
  },
  bossRage(t) {
    this._beep(t, 100, 0.4, 'sawtooth', 0.5, 60);
    this._noise(t, 0.4, 0.25, 200, 0.7);
  },
  bossDefeat(t) {
    [0, 0.15, 0.3, 0.5, 0.75].forEach((d, i) => {
      this._beep(t + d, 220 * (i + 1), 0.25, 'square', 0.4);
    });
    this._noise(t, 0.6, 0.25, 200, 0.5);
  },
  victory(t) {
    const notes = [262, 330, 392, 523, 659];
    notes.forEach((f, i) => this._beep(t + i * 0.12, f, 0.18, 'square', 0.32));
    this._beep(t + 0.6, 784, 0.5, 'square', 0.35);
  },
  gameOver(t) {
    [440, 330, 247, 165].forEach((f, i) => {
      this._beep(t + i * 0.2, f, 0.32, 'sawtooth', 0.4);
    });
  },
  menuStart(t) {
    this._beep(t,        660, 0.06, 'square', 0.32);
    this._beep(t + 0.05, 880, 0.1,  'square', 0.32);
  },
  levelStart(t) {
    this._beep(t,        523, 0.1,  'square', 0.3);
    this._beep(t + 0.1,  784, 0.12, 'square', 0.3);
  }
};

const Sounds = new SoundManager();

// Tecla M (global): mute/unmute
window.addEventListener('keydown', (e) => {
  if (e.key === 'm' || e.key === 'M') {
    const muted = Sounds.toggleMute();
    if (!muted) Sounds.play('menuStart');
  }
});
