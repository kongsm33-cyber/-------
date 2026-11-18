import { BattleScene } from "./scenes/BattleScene.js";

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: "game",
  width: 1280,
  height: 720,
  backgroundColor: "#132B2E",
  scene: [BattleScene],
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
});

window.addEventListener("beforeunload", () => game.destroy(true));
