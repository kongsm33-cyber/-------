import { BattleState } from "../battle/BattleState.js";

const C = { teal: 0x132b2e, walnut: 0x4a3025, brass: 0xc9a45c, ivory: "#E9DDC5", attack: 0xb94a4a, skill: 0x4f7894, power: 0x9b6da8 };

export class BattleScene extends Phaser.Scene {
  constructor() { super("battle"); }
  preload() { this.load.image("first-floor", "assets/images/firstfloor.jpeg"); }
  create() {
    this.state = new BattleState(); this.cardViews = new Map();
    this.add.image(640, 360, "first-floor").setDisplaySize(1280, 720); this.add.rectangle(640, 360, 1280, 720, C.teal, .47);
    this.hud(); this.combatants(); this.controls(); this.render();
  }
  text(x, y, value, size = 16, color = C.ivory, style = {}) { return this.add.text(x, y, value, { fontFamily: "Malgun Gothic, Arial", fontSize: `${size}px`, color, ...style }); }
  panel(x, y, w, h) { return this.add.rectangle(x, y, w, h, C.teal, .94).setOrigin(0).setStrokeStyle(1, C.brass, .9); }
  hud() {
    this.panel(42, 30, 224, 66); this.text(58, 41, "♥", 25, "#B94A4A"); this.text(92, 42, "플레이어 체력", 13); this.playerHp = this.text(92, 62, "", 23, C.ivory, { fontStyle: "bold" });
    this.panel(290, 30, 138, 66); this.text(306, 41, "◈", 25, "#C9A45C"); this.text(341, 42, "에너지", 13); this.energy = this.text(341, 62, "", 23, C.ivory, { fontStyle: "bold" });
    this.text(640, 28, "1층 · 수학 전투", 20, C.ivory, { fontStyle: "bold" }).setOrigin(.5); this.text(640, 53, "카드를 클릭하거나 적에게 드래그하세요", 13).setOrigin(.5);
  }
  combatants() {
    this.add.rectangle(250, 315, 170, 235, 0x18363a, .94).setStrokeStyle(2, C.brass); this.text(250, 228, "플레이어", 20, C.ivory, { fontStyle: "bold" }).setOrigin(.5); this.playerStats = this.text(250, 265, "", 16, "#8DC5D8").setOrigin(.5); this.text(250, 335, "∑", 105).setOrigin(.5);
    this.add.rectangle(980, 315, 180, 235, 0x3b2425, .95).setStrokeStyle(2, C.brass); this.text(980, 228, "오차의 정령", 20, C.ivory, { fontStyle: "bold" }).setOrigin(.5); this.enemyStats = this.text(980, 264, "", 16).setOrigin(.5); this.intent = this.text(980, 287, "", 15).setOrigin(.5); this.text(980, 342, "Δ", 110, "#B94A4A").setOrigin(.5);
  }
  controls() {
    this.add.rectangle(640, 630, 1150, 180, C.walnut, .94).setStrokeStyle(2, C.brass, .9); this.message = this.text(640, 510, "", 15).setOrigin(.5);
    this.end = this.add.container(1122, 500); const bg = this.add.rectangle(0, 0, 184, 48, C.teal, 1).setStrokeStyle(2, C.brass).setInteractive({ useHandCursor: true }); this.end.add([bg, this.text(0, 0, "턴 종료", 19, C.ivory, { fontStyle: "bold" }).setOrigin(.5)]); bg.on("pointerdown", () => { this.state.endTurn(); this.render(); });
    this.restart = this.text(1122, 550, "새 전투", 13, "#C9A45C").setOrigin(.5).setInteractive({ useHandCursor: true }); this.restart.on("pointerdown", () => { this.state.reset(); this.render(); });
    [["뽑기", "draw"], ["버림", "discard"], ["소멸", "exhaust"]].forEach(([label, name], index) => { const x = 76 + index * 84; this.text(x, 533, label, 13); this[`${name}Count`] = this.text(x, 552, "", 19, "#C9A45C", { fontStyle: "bold" }); });
  }
  render() {
    const { player: p, enemy: e } = this.state; this.playerHp.setText(`${p.hp} / ${p.maxHp}`); this.energy.setText(`${p.energy} / 3`); this.playerStats.setText(`방어도 ${p.block} · 힘 ${p.strength}`); this.enemyStats.setText(`체력 ${e.hp} / ${e.maxHp} · 방어도 ${e.block}`); this.intent.setText(e.intent.type === "attack" ? `의도: 공격 ${e.intent.amount}` : `의도: 방어 ${e.intent.amount}`); this.message.setText(this.state.message);
    this.drawCount.setText(this.state.drawPile.length); this.discardCount.setText(this.state.discardPile.length); this.exhaustCount.setText(this.state.exhaustPile.length); this.restart.setVisible(this.state.won || p.hp <= 0);
    this.cardViews.forEach((view) => view.destroy()); this.cardViews.clear(); this.state.hand.forEach((card, index) => this.card(card, index));
    if (this.state.won && !this.overlay) { this.overlay = this.add.container(640, 350); this.overlay.add([this.add.rectangle(0, 0, 410, 110, C.teal, .98).setStrokeStyle(2, C.brass), this.text(0, -18, "전투 승리", 30, "#C9A45C", { fontStyle: "bold" }).setOrigin(.5), this.text(0, 26, "골드 25 획득", 18).setOrigin(.5)]); }
    if (!this.state.won && this.overlay) { this.overlay.destroy(); this.overlay = null; }
  }
  card(card, index) {
    const count = this.state.hand.length, gap = Math.min(170, 830 / Math.max(1, count - 1)), x = 640 - gap * (count - 1) / 2 + gap * index, y = 625 + Math.abs(index - (count - 1) / 2) * 5;
    const color = C[card.type === "공격" ? "attack" : card.type === "스킬" ? "skill" : "power"], view = this.add.container(x, y); view.setSize(142, 190);
    const base = this.add.rectangle(0, 0, 142, 190, color).setStrokeStyle(3, C.ivory, .9), inner = this.add.rectangle(0, 0, 130, 178, C.walnut, .96), cost = this.add.circle(-51, -73, 19, C.teal).setStrokeStyle(2, C.ivory);
    view.add([base, inner, cost, this.text(-51, -73, `${this.state.cost(card)}`, 22, C.ivory, { fontStyle: "bold" }).setOrigin(.5), this.text(0, -61, card.name, 17, C.ivory, { fontStyle: "bold", align: "center", wordWrap: { width: 92 } }).setOrigin(.5), this.text(0, -32, `${card.type} · ${card.rarity}`, 11, "#C9A45C").setOrigin(.5), this.text(0, 15, card.text, 13, C.ivory, { align: "center", wordWrap: { width: 112 }, lineSpacing: 4 }).setOrigin(.5)]);
    view.setInteractive({ draggable: true, useHandCursor: true }); view.home = { x, y, depth: index };
    view.on("pointerover", () => { if (!view.dragging) this.tweens.add({ targets: view, y: y - 55, scaleX: 1.13, scaleY: 1.13, duration: 150, ease: "Sine.out" }); view.setDepth(100); });
    view.on("pointerout", () => { if (!view.dragging) this.returnCard(view); }); view.on("dragstart", () => { view.dragging = true; view.wasDragged = true; view.setDepth(200); this.tweens.killTweensOf(view); });
    view.on("drag", (_, dx, dy) => { view.x = Phaser.Math.Linear(view.x, dx, .55); view.y = Phaser.Math.Linear(view.y, dy, .55); });
    view.on("dragend", (_, dx, dy) => { view.dragging = false; if (dx > 790 && dx < 1170 && dy > 180 && dy < 470 && this.state.play(card)) this.render(); else this.returnCard(view); });
    view.on("pointerup", () => { if (!view.wasDragged && this.state.play(card)) this.render(); view.wasDragged = false; }); this.cardViews.set(card, view);
  }
  returnCard(view) { this.tweens.add({ targets: view, x: view.home.x, y: view.home.y, scaleX: 1, scaleY: 1, duration: 180, ease: "Back.out" }); view.setDepth(view.home.depth); }
}
