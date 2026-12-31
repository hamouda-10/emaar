(() => {
  // Warm atmospheric voicings transitioning smoothly across scenes.
  const chords = [
    [50, 57, 64, 66, 71, 76],
    [47, 54, 62, 66, 69, 76],
    [45, 52, 59, 62, 66, 71],
    [40, 47, 62, 66, 69, 74],
    [38, 45, 59, 64, 66, 69]
  ];
  const levels = [0.048, 0.125, 0.072, 0.155, 0.082];
  let ctx, bus, wash, pulse, suspendTimer, jetGain, jetFilter, jetPan;
  let current = 0, step = 0, enabled = true, running = false;
  let jetPlayedOnce = false;
  const listeners = new Set();

  function notify() {
    for (const fn of listeners) fn(enabled);
  }

  function init() {
    if (ctx) return;
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    ctx = new Audio();
    bus = ctx.createGain();
    bus.gain.value = 0;
    bus.connect(ctx.destination);

    // Two stereo shorelines gently opening and closing their low-pass filters.
    wash = ctx.createGain();
    wash.gain.value = levels[current];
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
      filter.Q.value = 0.7;
      filter.frequency.value = 620;
      const swell = ctx.createOscillator();
      swell.frequency.value = 0.095 + side * 0.015;
      const depth = ctx.createGain();
      depth.gain.value = 390;
      swell.connect(depth).connect(filter.frequency);
      const pan = ctx.createStereoPanner();
      pan.pan.value = side * 0.68;
      sea.connect(filter).connect(pan).connect(wash);
      swell.start();
      sea.start();
    }

    // Subtle distant jet air-whoosh synced gently when the Emirates A380 crosses behind the tower
    const jetBuf = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
    const jetData = jetBuf.getChannelData(0);
    for (let i = 0; i < jetData.length; i++) jetData[i] = Math.random() * 2 - 1;
    const jetSrc = ctx.createBufferSource();
    jetSrc.buffer = jetBuf;
    jetSrc.loop = true;
    jetFilter = ctx.createBiquadFilter();
    jetFilter.type = 'bandpass';
    jetFilter.Q.value = 0.9;
    jetFilter.frequency.value = 260;
    jetGain = ctx.createGain();
    jetGain.gain.value = 0;
    jetPan = ctx.createStereoPanner();
    jetPan.pan.value = -0.8;
    jetSrc.connect(jetFilter).connect(jetGain).connect(jetPan).connect(bus);
    jetSrc.start();
  }

  function note(midi, bass) {
    if (!ctx || ctx.state !== 'running') return;
    const t = ctx.currentTime;
    const duration = bass ? 11.5 : 6.8;
    const envelope = ctx.createGain();
    const pan = ctx.createStereoPanner();
    pan.pan.value = bass ? 0 : Math.random() * 1.1 - 0.55;
    envelope.connect(pan).connect(bus);
    envelope.gain.setValueAtTime(0, t);
    envelope.gain.linearRampToValueAtTime(bass ? 0.068 : 0.038, t + (bass ? 1.5 : 0.36));
    envelope.gain.exponentialRampToValueAtTime(0.00001, t + duration);
    for (const cents of [-3.5, 3.5]) {
      const tone = ctx.createOscillator();
      tone.type = bass ? 'sine' : 'triangle';
      tone.frequency.value = 440 * 2 ** ((midi - 69) / 12);
      tone.detune.value = cents;
      tone.connect(envelope);
      tone.start(t);
      tone.stop(t + duration + 0.06);
    }
  }

  function play() {
    clearTimeout(pulse);
    if (!enabled || !ctx || ctx.state !== 'running' || document.hidden) {
      running = false;
      return;
    }
    running = true;
    const chord = chords[current];
    if (step % 3 === 0) note(chord[step % 6 ? 1 : 0], true);
    note(chord[[2, 4, 3, 5, 3, 4, 2, 3][step % 8]], false);
    step++;
    pulse = setTimeout(play, 1850 + Math.random() * 900);
  }

  function scene(index) {
    if (!Number.isInteger(index) || !chords[index] || current === index) return;
    current = index;
    step = 0;
    if (wash && ctx) wash.gain.setTargetAtTime(levels[current], ctx.currentTime, 1.1);
  }

  // Subtle distant jet pass synced smoothly as the plane glides across the sky behind the tower (0..1)
  function flyby(progress) {
    if (!enabled || !ctx || ctx.state !== 'running' || !jetGain) return;
    const t = ctx.currentTime;
    if (progress > 0.04 && progress < 0.62) {
      const norm = (progress - 0.04) / 0.58; // 0..1
      const bell = Math.sin(norm * Math.PI); // peaks behind tower at norm=0.5
      jetGain.gain.setTargetAtTime(bell * 0.085, t, 0.14);
      jetPan.pan.setTargetAtTime(-0.85 + norm * 1.7, t, 0.14);
      jetFilter.frequency.setTargetAtTime(210 + bell * 230, t, 0.18);
      if (norm > 0.5 && !jetPlayedOnce) jetPlayedOnce = true;
    } else {
      jetGain.gain.setTargetAtTime(0, t, 0.18);
    }
  }

  async function sync() {
    init();
    if (!ctx) return;
    clearTimeout(suspendTimer);
    clearTimeout(pulse);
    if (!enabled || document.hidden) {
      running = false;
      bus.gain.setTargetAtTime(0, ctx.currentTime, 0.1);
      suspendTimer = setTimeout(() => ctx.suspend().catch(() => {}), 720);
      notify();
      return;
    }
    try {
      if (ctx.state !== 'running') await ctx.resume();
    } catch {
      // Browser autoplay restriction: wait for first gesture unlock
    }
    if (!enabled || document.hidden) return;
    if (ctx.state === 'running') {
      bus.gain.setTargetAtTime(0.62, ctx.currentTime, 0.28);
      if (!running) play();
    }
    notify();
  }

  // Auto-unlock audio immediately on the very first user gesture if autoplay was suspended
  const unlockEvents = ['pointerdown', 'click', 'touchstart', 'keydown', 'wheel', 'scroll'];
  function tryUnlock() {
    if (!enabled) return;
    init();
    if (!ctx) return;
    if (ctx.state === 'running') {
      if (!running) sync();
      for (const ev of unlockEvents) window.removeEventListener(ev, tryUnlock, { passive: true });
      return;
    }
    ctx.resume().then(() => {
      if (enabled && ctx.state === 'running') {
        bus.gain.setTargetAtTime(0.62, ctx.currentTime, 0.25);
        if (!running) play();
        notify();
        for (const ev of unlockEvents) window.removeEventListener(ev, tryUnlock, { passive: true });
      }
    }).catch(() => {});
  }
  for (const ev of unlockEvents) window.addEventListener(ev, tryUnlock, { passive: true });

  document.addEventListener('visibilitychange', () => {
    sync().catch(() => {});
  });

  // Start immediately on load (enabled = true continuously)
  sync().catch(() => {});

  window.soundscape = {
    scene,
    flyby,
    onChange(fn) { listeners.add(fn); },
    get active() { return enabled; },
    async toggle() {
      enabled = !enabled;
      await sync();
      return enabled;
    }
  };
})();
