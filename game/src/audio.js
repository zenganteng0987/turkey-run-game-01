// Sound, all synthesized with WebAudio: no audio files, no network. A tiny tune plays on
// the title screen, and short blips mark pickups, dashes, being spotted, getting hit, being
// caught and getting away. Created lazily on the first user gesture (browsers block audio
// before one); muted with M.

const TUNE = [
  // [midi note, beats] — a jaunty autumn walk, triangle wave.
  [69, 1], [72, 1], [74, 1], [76, 1.5], [74, 0.5], [72, 1], [71, 1], [69, 2],
  [67, 1], [69, 1], [71, 1], [72, 1.5], [71, 0.5], [69, 1], [67, 1], [64, 2],
];
const BEAT = 0.24;

function midiToFreq(midi) {
  return 440 * 2 ** ((midi - 69) / 12);
}

export function createAudio() {
  let context = null;
  let master = null;
  let musicGain = null;
  let muted = false;
  let tuneTimer = null;
  let tuneStep = 0;
  let nextNoteTime = 0;

  function ensure() {
    if (context !== null) return true;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.5;
      master.connect(context.destination);
      musicGain = context.createGain();
      musicGain.gain.value = 0.16;
      musicGain.connect(master);
    } catch {
      return false;
    }
    return true;
  }

  function tone(freq, dur, type, vol, when = 0, slideTo = null) {
    if (context === null || muted) return;
    const t0 = context.currentTime + when;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, vol, when = 0, lowpass = 1200) {
    if (context === null || muted) return;
    const t0 = context.currentTime + when;
    const len = Math.max(1, Math.floor(context.sampleRate * dur));
    const buffer = context.createBuffer(1, len, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = context.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(t0);
  }

  /** The turkey's gobble: three quick low clucks. */
  function gobble() {
    if (!ensure()) return;
    tone(180, 0.09, 'square', 0.22, 0, 120);
    tone(170, 0.09, 'square', 0.22, 0.11, 110);
    tone(190, 0.14, 'square', 0.25, 0.22, 110);
    noise(0.08, 0.1, 0, 900);
  }

  function pickup() {
    tone(660, 0.09, 'sine', 0.3);
    tone(990, 0.14, 'sine', 0.3, 0.07);
  }

  function dash() {
    noise(0.16, 0.18, 0, 2400);
    tone(300, 0.14, 'sine', 0.12, 0, 520);
  }

  function alert() {
    tone(220, 0.16, 'sawtooth', 0.2, 0, 330);
    tone(330, 0.2, 'sawtooth', 0.2, 0.14, 440);
  }

  function hit() {
    noise(0.2, 0.3, 0, 700);
    tone(140, 0.25, 'square', 0.25, 0, 70);
  }

  function caught() {
    tone(392, 0.22, 'sawtooth', 0.25);
    tone(311, 0.22, 'sawtooth', 0.25, 0.2);
    tone(233, 0.5, 'sawtooth', 0.28, 0.4);
    noise(0.3, 0.15, 0.4, 500);
  }

  function escaped() {
    const notes = [72, 76, 79, 84, 79, 84];
    notes.forEach((note, i) => tone(midiToFreq(note), 0.22, 'triangle', 0.28, i * 0.13));
  }

  function gateOpen() {
    tone(523, 0.12, 'triangle', 0.25);
    tone(784, 0.2, 'triangle', 0.25, 0.1);
  }

  function scheduleTune() {
    if (context === null || muted || tuneTimer !== null) return;
    nextNoteTime = context.currentTime + 0.1;
    tuneStep = 0;
    tuneTimer = window.setInterval(() => {
      if (context === null || muted) return;
      while (nextNoteTime < context.currentTime + 0.3) {
        const [note, beats] = TUNE[tuneStep % TUNE.length];
        const t0 = nextNoteTime;
        const osc = context.createOscillator();
        const gain = context.createGain();
        osc.type = 'triangle';
        osc.frequency.value = midiToFreq(note);
        gain.gain.setValueAtTime(0, t0);
        gain.gain.linearRampToValueAtTime(1, t0 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, t0 + beats * BEAT * 0.95);
        osc.connect(gain);
        gain.connect(musicGain);
        osc.start(t0);
        osc.stop(t0 + beats * BEAT);
        nextNoteTime += beats * BEAT;
        tuneStep += 1;
      }
    }, 120);
  }

  function stopTune() {
    if (tuneTimer !== null) {
      window.clearInterval(tuneTimer);
      tuneTimer = null;
    }
  }

  return {
    /** Call on the first gesture so the browser lets audio start. */
    unlock() {
      if (!ensure()) return;
      if (context.state === 'suspended') context.resume().catch(() => {});
    },
    setMuted(value) {
      muted = value;
      if (master !== null) master.gain.value = muted ? 0 : 0.5;
      if (muted) stopTune();
    },
    isMuted() {
      return muted;
    },
    startMusic() {
      if (!ensure()) return;
      scheduleTune();
    },
    stopMusic() {
      stopTune();
    },
    gobble,
    pickup,
    dash,
    alert,
    hit,
    caught,
    escaped,
    gateOpen,
  };
}
