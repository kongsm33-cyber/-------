const C = { teal: 0x132b2e, walnut: 0x4a3025, brass: 0xc9a45c, ivory: "#E9DDC5", attack: 0xb94a4a, skill: 0x4f7894, power: 0x9b6da8 };
const POWER_ICONS = {
  combust: ["✹", "마찰"], evolve: ["↟", "적응"], feelNoPain: ["◆", "보호 연산"],
  fireBreathing: ["♨", "역이용"], metallicize: ["▣", "고정 방어"], rupture: ["✦", "반발"],
  darkEmbrace: ["◉", "연쇄 반응"], barricade: ["▥", "유지"], berserk: ["⚡", "과열"],
  brutality: ["♥", "가속"], corruption: ["✧", "폭주"], demonForm: ["▲", "돌파"], juggernaut: ["✚", "반격 시스템"],
};

class BattleScene extends Phaser.Scene {
  constructor() { super("battle"); }
  create() {
    Object.entries(window.battleImages).forEach(([key, image]) => this.textures.addImage(key, image));
    this.state = new BattleState(); this.cardViews = new Map();
    this.hud(); this.combatants(); this.controls(); this.render();
  }
  text(x, y, value, size = 16, color = C.ivory, style = {}) { return this.add.text(x, y, value, { fontFamily: "Malgun Gothic, Arial", fontSize: `${size}px`, color, ...style }); }
  panel(x, y, w, h) { return this.add.rectangle(x, y, w, h, C.teal, .94).setOrigin(0).setStrokeStyle(1, C.brass, .9); }
  hud() {
    this.panel(0, 0, 1280, 48);
    this.text(32, 24, "사서", 20, C.ivory, { fontStyle: "bold" }).setOrigin(0, .5);
    this.text(142, 24, "♥", 22, "#B94A4A").setOrigin(0, .5);
    this.playerHp = this.text(174, 24, "", 20, C.ivory, { fontStyle: "bold" }).setOrigin(0, .5);
    this.text(310, 24, "◈", 22, "#C9A45C").setOrigin(0, .5);
    this.gold = this.text(342, 24, "", 20, "#C9A45C", { fontStyle: "bold" }).setOrigin(0, .5);
    this.text(640, 24, "1층 · 수학 전투", 18, C.ivory, { fontStyle: "bold" }).setOrigin(.5);
  }
  combatants() {
    this.playerHealthBar = this.add.graphics();
    this.playerHealthText = this.text(250, 445, "", 17, C.ivory, { fontStyle: "bold", stroke: "#3a1515", strokeThickness: 4 }).setOrigin(.5);
    this.blockBadge = this.add.container(150, 445);
    const shield = this.add.graphics();
    shield.fillStyle(0x396c7a).lineStyle(2, 0xc4e0df).beginPath().moveTo(-16, -12).lineTo(0, -17).lineTo(16, -12).lineTo(13, 5).lineTo(0, 17).lineTo(-13, 5).closePath().fillPath().strokePath();
    this.blockText = this.text(0, 0, "", 17, C.ivory, { fontStyle: "bold", stroke: "#17373b", strokeThickness: 3 }).setOrigin(.5);
    this.blockBadge.add([shield, this.blockText]);
    this.statusIcons = this.add.container(165, 473);
    this.add.rectangle(980, 315, 180, 235, 0x3b2425, .95).setStrokeStyle(2, C.brass); this.text(980, 228, "오차의 정령", 20, C.ivory, { fontStyle: "bold" }).setOrigin(.5); this.enemyStats = this.text(980, 264, "", 16).setOrigin(.5); this.intent = this.text(980, 287, "", 15).setOrigin(.5); this.text(980, 342, "Δ", 110, "#B94A4A").setOrigin(.5);
  }
  renderPlayerStatus(player) {
    const ratio = Phaser.Math.Clamp(player.hp / player.maxHp, 0, 1);
    const bar = this.playerHealthBar;
    bar.clear();
    bar.fillStyle(0x1c1715, .95).fillRoundedRect(164, 436, 172, 18, 5);
    bar.lineStyle(2, C.brass, .9).strokeRoundedRect(164, 436, 172, 18, 5);
    const width = 166 * ratio;
    if (width > 0) {
      bar.fillStyle(0x762929).fillRect(167, 439, width, 12);
      bar.fillStyle(0xc14c49, .9).fillRect(167, 439, width, 4);
      bar.fillStyle(0x471b1c, .5).fillRect(167, 448, width, 3);
      for (let x = 176; x < 167 + width; x += 23) bar.fillStyle(0xf2b1a0, .2).fillRect(x, 441, Math.min(8, 167 + width - x), 1);
    }
    this.playerHealthText.setText(`${Math.max(0, player.hp)} / ${player.maxHp}`);
    this.blockBadge.setVisible(player.block > 0);
    this.blockText.setText(`${player.block}`);
    this.statusIcons.removeAll(true);
    const effects = [
      ["⚔", "힘", player.strength], ["✕", "취약", player.vulnerable],
      ["↟", "흐름", player.rage], ["✹", "반사", player.thorns],
      ["Ⅱ", "복사", player.doubleTap], ["⊘", "드로우 불가", player.noDraw ? 1 : 0],
      ...Object.entries(player.powers).map(([key, value]) => [...(POWER_ICONS[key] || ["◆", key]), value]),
    ].filter(([, , value]) => value !== 0);
    effects.forEach(([symbol, label, value], index) => {
      const x = (index % 6) * 29, y = Math.floor(index / 6) * 29;
      const icon = this.add.text(x, y, symbol, { fontFamily: "Malgun Gothic, Arial", fontSize: "20px", color: label === "취약" || label === "드로우 불가" ? "#e78a80" : "#c9a45c", backgroundColor: "#132b2e", fixedWidth: 24, fixedHeight: 24, align: "center" });
      icon.setInteractive({ useHandCursor: true });
      const tooltip = this.text(x + 12, y - 8, `${label} ${value}`, 13, C.ivory, { backgroundColor: "#132b2e", padding: { x: 5, y: 3 } }).setOrigin(.5, 1).setVisible(false).setDepth(500);
      icon.on("pointerover", () => tooltip.setVisible(true));
      icon.on("pointerout", () => tooltip.setVisible(false));
      const count = this.text(x + 23, y + 23, `${value}`, 12, "#e9ddc5", { fontStyle: "bold", stroke: "#132b2e", strokeThickness: 3 }).setOrigin(1);
      this.statusIcons.add([icon, count, tooltip]);
    });
  }
  controls() {
    this.message = this.text(640, 492, "", 15, C.ivory, { backgroundColor: "#132b2e", padding: { x: 8, y: 3 } }).setOrigin(.5);
    this.add.image(110, 560, "energy").setDisplaySize(136, 91);
    this.energy = this.text(110, 560, "", 24, "#fff8e2", { fontStyle: "bold", stroke: "#563019", strokeThickness: 5 }).setOrigin(.5);
    this.end = this.add.container(1122, 500);
    const frame = this.add.graphics();
    frame.fillStyle(0x261d18).fillRoundedRect(-96, -27, 192, 56, 6);
    frame.fillStyle(C.walnut).fillRoundedRect(-94, -27, 188, 51, 5);
    frame.lineStyle(2, C.brass).strokeRoundedRect(-94, -27, 188, 51, 5);
    frame.fillStyle(C.teal).fillRoundedRect(-86, -20, 172, 37, 3);
    frame.lineStyle(1, 0x76908a, .45).strokeRoundedRect(-85, -19, 170, 35, 3);
    for (let y = -17; y <= 14; y += 6) frame.lineStyle(1, 0x8b6a48, .16).lineBetween(-92, y, -87, y);
    frame.fillStyle(C.brass, .8).fillCircle(-90, -23, 2).fillCircle(90, -23, 2).fillCircle(-90, 20, 2).fillCircle(90, 20, 2);
    const bg = this.add.rectangle(0, 0, 188, 51, C.teal, 0).setInteractive({ useHandCursor: true });
    this.end.add([frame, bg, this.text(0, -1, "턴 종료", 19, C.ivory, { fontStyle: "bold", stroke: "#0c1d1e", strokeThickness: 3 }).setOrigin(.5)]);
    bg.on("pointerdown", () => { this.state.endTurn(); this.render(); });
    this.restart = this.text(1122, 650, "새 전투", 13, "#C9A45C").setOrigin(.5).setInteractive({ useHandCursor: true }); this.restart.on("pointerdown", () => { this.state.reset(); this.render(); });
    [["덱", "draw", 62], ["버림", "discard", 1168]].forEach(([label, name, x]) => {
      const isDiscard = name === "discard", y = isDiscard ? 625 : 670;
      this.add.image(x, y, isDiscard ? "discardDeck" : "drawDeck").setDisplaySize(isDiscard ? 135 : 104, isDiscard ? 90 : 70);
      if (isDiscard) this.discardCount = this.text(x, 565, "", 18, C.ivory, { fontStyle: "bold", stroke: "#132b2e", strokeThickness: 4 }).setOrigin(.5);
      else {
        this.text(x, 634, label, 14, C.ivory, { fontStyle: "bold", stroke: "#132b2e", strokeThickness: 3 }).setOrigin(.5);
        this.drawCount = this.text(x, 686, "", 21, C.ivory, { fontStyle: "bold", stroke: "#132b2e", strokeThickness: 4 }).setOrigin(.5);
      }
    });
    this.exhaustCount = this.text(1218, 715, "", 12, C.ivory).setOrigin(.5, 1);
  }
  render() {
    const { player: p, enemy: e } = this.state; this.playerHp.setText(`${p.hp} / ${p.maxHp}`); this.gold.setText(`${p.gold}`); this.energy.setText(`${p.energy} / 3`); this.renderPlayerStatus(p); this.enemyStats.setText(`체력 ${e.hp} / ${e.maxHp} · 방어도 ${e.block}`); this.intent.setText(e.intent.type === "attack" ? `의도: 공격 ${e.intent.amount}` : `의도: 방어 ${e.intent.amount}`); this.message.setText(this.state.hand.length > 9 ? "손패 최대 9장 · 버릴 카드 1장을 선택하세요" : this.state.message);
    this.message.setVisible(this.message.text.length > 0);
    this.drawCount.setText(this.state.drawPile.length); this.discardCount.setText(`버림 ${this.state.discardPile.length}`); this.exhaustCount.setText(`소멸 ${this.state.exhaustPile.length}`); this.restart.setVisible(this.state.won || p.hp <= 0);
    this.cardViews.forEach((view) => view.destroy()); this.cardViews.clear(); this.state.hand.forEach((card, index) => this.card(card, index));
    if (this.state.won && !this.overlay) { this.overlay = this.add.container(640, 350); this.overlay.add([this.add.rectangle(0, 0, 410, 110, C.teal, .98).setStrokeStyle(2, C.brass), this.text(0, -18, "전투 승리", 30, "#C9A45C", { fontStyle: "bold" }).setOrigin(.5), this.text(0, 26, "골드 25 획득", 18).setOrigin(.5)]); }
    if (!this.state.won && this.overlay) { this.overlay.destroy(); this.overlay = null; }
  }
  card(card, index) {
    const count = this.state.hand.length, offset = index - (count - 1) / 2, gap = Math.min(150, 780 / Math.max(1, count - 1)), x = 640 + gap * offset, y = 617 + offset * offset * 2.2, angle = offset * Math.min(4, 24 / Math.max(1, count - 1));
    const color = C[card.type === "공격" ? "attack" : card.type === "스킬" ? "skill" : "power"], view = this.add.container(x, y); view.setSize(142, 190);
    const base = this.add.rectangle(0, 0, 142, 190, color).setStrokeStyle(3, C.ivory, .9), inner = this.add.rectangle(0, 0, 130, 178, C.walnut, .96), cost = this.add.image(-51, -73, "energy").setDisplaySize(62, 42);
    view.add([base, inner, cost, this.text(-51, -73, `${this.state.cost(card)}`, 21, C.ivory, { fontStyle: "bold", stroke: "#563019", strokeThickness: 4 }).setOrigin(.5), this.text(0, -61, card.name, 17, C.ivory, { fontStyle: "bold", align: "center", wordWrap: { width: 92 } }).setOrigin(.5), this.text(0, -32, `${card.type} · ${card.rarity}`, 11, "#C9A45C").setOrigin(.5), this.text(0, 15, card.text, 13, C.ivory, { align: "center", wordWrap: { width: 112 }, lineSpacing: 4 }).setOrigin(.5)]);
    view.setAngle(angle); view.setInteractive({ draggable: true, useHandCursor: true }); view.home = { x, y, angle, depth: index };
    view.on("pointerover", () => { if (!view.dragging) { this.tweens.killTweensOf(view); this.tweens.add({ targets: view, y: y - 70, angle: 0, scaleX: 1.2, scaleY: 1.2, duration: 180, ease: "Sine.out" }); } view.setDepth(100); });
    view.on("pointerout", () => { if (!view.dragging) this.returnCard(view); }); view.on("dragstart", () => { view.dragging = true; view.wasDragged = true; view.setDepth(200); this.tweens.killTweensOf(view); });
    view.on("drag", (_, dx, dy) => { view.x = Phaser.Math.Linear(view.x, dx, .55); view.y = Phaser.Math.Linear(view.y, dy, .55); });
    view.on("dragend", (_, dx, dy) => { view.dragging = false; if (this.state.hand.length <= 9 && dx > 790 && dx < 1170 && dy > 180 && dy < 470 && this.state.play(card)) this.render(); else this.returnCard(view); });
    view.on("pointerup", () => { if (!view.wasDragged && (this.state.hand.length > 9 ? this.state.discardOverflow(card) : this.state.play(card))) this.render(); view.wasDragged = false; }); this.cardViews.set(card, view);
  }
  returnCard(view) { this.tweens.killTweensOf(view); this.tweens.add({ targets: view, x: view.home.x, y: view.home.y, angle: view.home.angle, scaleX: 1, scaleY: 1, duration: 180, ease: "Sine.out" }); view.setDepth(view.home.depth); }
}
