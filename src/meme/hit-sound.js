(function () {
function createHitSound() {
  let context, noise, nextPlay = 0;
  function unlock() {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    if (!context) {
      context = new AudioContext();
      noise = context.createBuffer(1, Math.floor(context.sampleRate * .08), context.sampleRate);
      const samples = noise.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    }
    if (context.state === 'suspended') context.resume();
  }
  window.addEventListener('pointerdown', unlock, { once: true });
  window.addEventListener('keydown', unlock, { once: true });
  return function playHit() {
    if (!context || context.state !== 'running' || context.currentTime < nextPlay) return;
    const now = context.currentTime;
    nextPlay = now + .09;
    const gain = context.createGain();
    gain.gain.setValueAtTime(.18, now);
    gain.gain.exponentialRampToValueAtTime(.001, now + .08);
    gain.connect(context.destination);
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1700;
    filter.connect(gain);
    const source = context.createBufferSource();
    source.buffer = noise;
    source.connect(filter);
    source.start(now);
    source.stop(now + .08);
  };
}
window.MemeGame.createHitSound = createHitSound;
})();
