(() => {
  // Related voicings let one view ring into the next.
  const chords = [
    [50, 57, 64, 66, 71, 76],
    [47, 54, 62, 66, 69, 76],
    [45, 52, 59, 62, 66, 71],
    [40, 47, 62, 66, 69, 74],
    [38, 45, 59, 64, 66, 69]
  ];
  const levels = [0.035, 0.11, 0.06, 0.14, 0.065];
  let ctx, bus, wash, pulse, suspendTimer;
  let current = 0, step = 0, enabled = false;

  function init() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    ctx = new Audio();
    bus = ctx.createGain();
    bus.gain.value = 0;
    bus.connect(ctx.destination);

    // Two slightly different shores, gently opening and closing their filters.
    wash = ctx.createGain();
    wash.connect(bus);
    for (const side of [-1, 1]) {
      const buffer = ctx.createBuffer(1, ctx.sampleRate * 5, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const sea = ctx.createBufferSource();
      sea.buffer = buffer;
      sea.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.Q.value = -3;
      filter.frequency.value = 640;
      const swell = ctx.createOscillator();
      swell.frequency.value = 0.096 + side * 0.015;
      const depth = ctx.createGain();
      depth.gain.value = 430;
      swell.connect(depth).connect(filter.frequency);
      const pan = ctx.createStereoPanner();
      pan.pan.value = side * 0.7;
      sea.connect(filter).connect(pan).connect(wash);
      swell.start();
      sea.start();
    }
  }

  function note(midi, bass) {
    const t = ctx.currentTime;
    const duration = bass ? 11 : 6.5;
    const envelope = ctx.createGain();
    const pan = ctx.createStereoPanner();
    pan.pan.value = bass ? 0 : Math.random() * 1.2 - 0.6;
    envelope.connect(pan).connect(bus);
    envelope.gain.setValueAtTime(0, t);
    envelope.gain.linearRampToValueAtTime(bass ? 0.052 : 0.03, t + (bass ? 1.6 : 0.38));
    envelope.gain.exponentialRampToValueAtTime(0.00001, t + duration);
    for (const cents of [-3, 3]) {
      const tone = ctx.createOscillator();
      tone.frequency.value = 440 * 2 ** ((midi - 69) / 12);
      tone.detune.value = cents;
      tone.connect(envelope);
      tone.start(t);
      tone.stop(t + duration + 0.05);
    }
  }

  function play() {
    const chord = chords[current];
    if (step % 3 === 0) note(chord[step % 6 ? 1 : 0], true);
    note(chord[[2, 4, 3, 5, 3, 4, 2, 3][step % 8]], false);
    step++;
    pulse = setTimeout(play, 1900 + Math.random() * 950);
  }

  function scene(index) {
    if (!Number.isInteger(index) || !chords[index] || current === index) return;
    current = index;
    step = 0;
    if (wash) wash.gain.setTargetAtTime(levels[current], ctx.currentTime, 1.2);
  }

  async function sync() {
    if (!ctx) return;
    clearTimeout(suspendTimer);
    clearTimeout(pulse);
    if (!enabled || document.hidden) {
      bus.gain.setTargetAtTime(0, ctx.currentTime, 0.09);
      suspendTimer = setTimeout(() => ctx.suspend().catch(() => {}), 720);
      return;
    }
    await ctx.resume();
    if (!enabled || document.hidden) return;
    bus.gain.setTargetAtTime(0.52, ctx.currentTime, 0.25);
    clearTimeout(pulse);
    play();
  }

  document.addEventListener('visibilitychange', () => {
    sync().catch(() => { enabled = false; });
  });
  window.soundscape = {
    scene,
    get active() { return enabled; },
    async toggle() {
      try {
        if (!ctx) {
          init();
          wash.gain.value = levels[current];
        }
        enabled = !enabled;
        await sync();
      } catch {
        enabled = false;
      }
      return enabled;
    }
  };
})();
