(function () {
function createGameAudio(memes) {
  const music = new Audio('assets/sound/배경음/Miss U_Duggy.mp3');
  music.loop = true;
  music.volume = .25;
  const choices = Object.fromEntries(Object.entries(memes).filter(([, meme]) => meme.sound).map(([id, meme]) => {
    const sound = new Audio(meme.sound);
    sound.volume = id === 'sweet' ? .72 : .8;
    return [id, sound];
  }));
  let boostContext = null;
  let waveContext = null;
  let shockCopy = null;
  let shockReady = null;
  let disposed = false;

  function activeRms(buffer) {
    const blockSize = Math.max(1, Math.floor(buffer.sampleRate * .05));
    const levels = [];
    for (let start = 0; start < buffer.length; start += blockSize) {
      let sum = 0, count = 0;
      for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
        const samples = buffer.getChannelData(channel);
        for (let i = start; i < Math.min(start + blockSize, samples.length); i++) { sum += samples[i] * samples[i]; count++; }
      }
      if (count) levels.push(sum / count);
    }
    const threshold = Math.max(...levels, 0) * .01;
    const audible = levels.filter((level) => level > threshold);
    return audible.length ? Math.sqrt(audible.reduce((sum, level) => sum + level, 0) / audible.length) : 0;
  }

  function prepareShock() {
    if (shockReady) return shockReady;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    const data = window.MemeGame.choiceAudioData;
    if (!AudioContext || !data) return null;
    try {
      boostContext = new AudioContext();
      const decodeFallback = (encoded) => {
        const binary = window.atob(encoded);
        const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
        return boostContext.decodeAudioData(bytes.buffer);
      };
      const decode = async (id) => {
        if (window.location.protocol !== 'file:' && window.fetch) {
          try {
            const response = await window.fetch(memes[id].sound);
            if (response.ok) return await boostContext.decodeAudioData(await response.arrayBuffer());
          } catch (_) { /* 로컬 음원 사본으로 재시도한다. */ }
        }
        return decodeFallback(data[id]);
      };
      shockReady = Promise.all([decode('sweet'), decode('shock')]).then(([sweet, shock]) => {
        const sweetLevel = activeRms(sweet), shockLevel = activeRms(shock);
        return { buffer: shock, gain: shockLevel ? Math.min(64, .72 * sweetLevel / shockLevel) : 1.6 };
      });
      return shockReady;
    } catch (_) {
      if (boostContext) boostContext.close();
      boostContext = null;
      return null;
    }
  }

  function playShockFallback() {
    if (!shockCopy) { shockCopy = new Audio(memes.shock.sound); shockCopy.volume = .8; }
    choices.shock.currentTime = 0;
    shockCopy.currentTime = 0;
    choices.shock.play().catch(() => {});
    shockCopy.play().catch(() => {});
  }

  function startMusic() {
    if (music.paused) music.play().catch(() => {});
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (AudioContext && !waveContext) waveContext = new AudioContext();
    if (waveContext && waveContext.state === 'suspended') waveContext.resume().catch(() => {});
  }
  window.addEventListener('pointerdown', startMusic);
  window.addEventListener('keydown', startMusic);
  startMusic();

  return {
    playWave() {
      if (!waveContext || waveContext.state !== 'running') return;
      const now = waveContext.currentTime;
      const tone = waveContext.createOscillator();
      const gain = waveContext.createGain();
      tone.type = 'sine';
      tone.frequency.setValueAtTime(105, now);
      tone.frequency.exponentialRampToValueAtTime(48, now + .24);
      gain.gain.setValueAtTime(.001, now);
      gain.gain.exponentialRampToValueAtTime(.18, now + .015);
      gain.gain.exponentialRampToValueAtTime(.001, now + .32);
      tone.connect(gain); gain.connect(waveContext.destination);
      tone.start(now); tone.stop(now + .32);
    },
    playChoice(id) {
      if (id === 'shock') {
        const ready = prepareShock();
        if (!ready) { playShockFallback(); return; }
        const resumed = boostContext.state === 'suspended' ? boostContext.resume() : Promise.resolve();
        Promise.all([ready, resumed]).then(([sound]) => {
          if (disposed) return;
          const source = boostContext.createBufferSource();
          const gain = boostContext.createGain();
          const compressor = boostContext.createDynamicsCompressor();
          gain.gain.value = sound.gain;
          compressor.threshold.value = -3;
          compressor.knee.value = 6;
          compressor.ratio.value = 12;
          source.buffer = sound.buffer;
          source.connect(gain); gain.connect(compressor); compressor.connect(boostContext.destination);
          source.start();
        }).catch(() => { if (!disposed) playShockFallback(); });
        return;
      }
      const sound = choices[id];
      if (!sound) return;
      sound.currentTime = 0;
      sound.play().catch(() => {});
    },
    destroy() {
      disposed = true;
      window.removeEventListener('pointerdown', startMusic);
      window.removeEventListener('keydown', startMusic);
      music.pause();
      Object.values(choices).forEach((sound) => sound.pause());
      if (shockCopy) shockCopy.pause();
      if (boostContext) boostContext.close();
      if (waveContext) waveContext.close();
    },
  };
}
window.MemeGame.createGameAudio = createGameAudio;
})();
