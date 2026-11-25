const battleGame = new Phaser.Game({
  type: Phaser.CANVAS, parent: "game", width: 1280, height: 720, transparent: true,
  scene: [BattleScene], scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  callbacks: { postBoot: (game) => window.oneStore.attachGame(game) },
});

function positionLibrarian() {
  const canvas = document.querySelector("#game canvas");
  if (!canvas) return;
  const bounds = canvas.getBoundingClientRect();
  const sprite = document.querySelector("#librarian");
  sprite.style.left = `${bounds.left + bounds.width * 170 / 1280}px`;
  sprite.style.top = `${bounds.top + bounds.height * 135 / 720}px`;
  sprite.style.width = `${bounds.width * 160 / 1280}px`;
  sprite.style.height = `${bounds.height * 290 / 720}px`;
}
window.addEventListener("resize", positionLibrarian);
requestAnimationFrame(positionLibrarian);
