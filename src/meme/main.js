if (!window.Phaser) {
  document.getElementById('load-error').hidden = false;
} else {
  const { MemeBattle } = window.MemeGame;
  const viewportWidth = () => Math.max(1, Math.round(1440 * window.innerWidth / window.innerHeight));
  const game = new Phaser.Game({
    // file://에서 WebGL은 로컬 이미지를 보안상 거부할 수 있다.
    type: location.protocol === 'file:' ? Phaser.CANVAS : Phaser.AUTO,
    parent: 'game',
    width: viewportWidth(),
    height: 1440,
    backgroundColor: '#687554',
    loader: { imageLoadType: 'HTMLImageElement' },
    scale: { mode: Phaser.Scale.NONE },
    scene: MemeBattle,
  });
  window.addEventListener('resize', () => game.scale.resize(viewportWidth(), 1440));
}
