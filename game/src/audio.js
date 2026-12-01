// LUMEN DRIFT — every sound is synthesized live with WebAudio: no audio
// files, no network. Short oscillator blips for play, a filtered noise burst
// for a hit, and a quiet two-voice pad loop that hums under the game.
export function createAudio() {
  let context = null;
  let master = null;
  let musicTimer = null;
  let musicStep = 0;
  let muted = false;

  function ensure() {
    if (context) {
      if (context.state === 'suspended') void context.resume();
      return true;
    }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return false;
    context = new AudioContext();
    master = context.createGain();
    master.gain.value = 0.5;
    master.connect(context.destination);
    return true;
  }

  // One short tone: an oscillator through a gain envelope that decays.
  function tone({ freq = 440, end = null, type = 'sine', seconds = 0.12, volume = 0.25, when = 0 }) {
    if (!ensure() || muted) return;
    const t0 = context.currentTime + when;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (end !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(1, end), t0 + seconds);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(volume, t0 + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.05);
  }

  // A burst of filtered noise: the impact when a shard hits the skiff.
  function noiseBurst({ seconds = 0.3, volume = 0.4, cutoff = 1200 }) {
    if (!ensure() || muted) return;
    const t0 = context.currentTime;
    const length = Math.max(1, Math.floor(context.sampleRate * seconds));
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(t0);
  }

  // A slow two-note pad that steps through a minor arpeggio while playing.
  const PAD_ROOTS = [110, 130.81, 98, 146.83];
  const PAD_ARP = [220, 261.63, 329.63, 392, 329.63, 261.63];

  function startMusic() {
    if (!ensure() || musicTimer !== null) return;
    musicStep = 0;
    musicTimer = window.setInterval(() => {
      if (muted || document.hidden) return;
      const root = PAD_ROOTS[Math.floor(musicStep / 4) % PAD_ROOTS.length];
      const note = PAD_ARP[musicStep % PAD_ARP.length];
      tone({ freq: root, type: 'triangle', seconds: 1.4, volume: 0.05 });
      tone({ freq: note, type: 'sine', seconds: 0.5, volume: 0.045 });
      musicStep += 1;
    }, 340);
  }

  function stopMusic() {
    if (musicTimer !== null) {
      window.clearInterval(musicTimer);
      musicTimer = null;
    }
  }

  return {
    // Call from the first user gesture; browsers block audio before one.
    unlock() {
      ensure();
    },
    pickup(combo) {
      const base = 520 + Math.min(combo, 16) * 28;
      tone({ freq: base, end: base * 1.6, type: 'sine', seconds: 0.14, volume: 0.22 });
      tone({ freq: base * 2, type: 'triangle', seconds: 0.08, volume: 0.08, when: 0.02 });
    },
    nearMiss() {
      tone({ freq: 900, end: 1600, type: 'sawtooth', seconds: 0.12, volume: 0.07 });
    },
    hit() {
      noiseBurst({ seconds: 0.35, volume: 0.45, cutoff: 900 });
      tone({ freq: 160, end: 40, type: 'square', seconds: 0.3, volume: 0.2 });
    },
    waveClear() {
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        tone({ freq, type: 'triangle', seconds: 0.22, volume: 0.16, when: i * 0.09 });
      });
    },
    gameOver() {
      [392, 311.13, 233.08, 155.56].forEach((freq, i) => {
        tone({ freq, type: 'triangle', seconds: 0.4, volume: 0.18, when: i * 0.16 });
      });
    },
    startMusic,
    stopMusic,
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    get muted() {
      return muted;
    },
  };
}
