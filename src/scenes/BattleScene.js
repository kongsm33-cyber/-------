const COLORS = {
  teal: 0x132b2e,
  walnut: 0x4a3025,
  brass: 0xc9a45c,
  ivory: "#E9DDC5",
  crimson: "#B94A4A",
};

export class BattleScene extends Phaser.Scene {
  constructor() { super("battle"); }

  preload() { this.load.image("first-floor", "assets/images/firstfloor.jpeg"); }

  create() {
    this.add.image(640, 360, "first-floor").setDisplaySize(1280, 720);
    this.add.rectangle(640, 360, 1280, 720, COLORS.teal, 0.24);
    this.createStatusPanel(42, 36, "♥", "체력", "80 / 80", COLORS.crimson);
    this.createStatusPanel(292, 36, "●", "골드", "0", "#C9A45C");
    this.createBattleSpace();
    this.createHandArea();
  }

  createStatusPanel(x, y, icon, label, value, accent) {
    const panel = this.add.container(x, y);
    const background = this.add.rectangle(0, 0, 216, 68, COLORS.teal, 0.94).setOrigin(0);
    background.setStrokeStyle(1, COLORS.brass, 0.9);
    const iconText = this.add.text(18, 16, icon, { fontFamily: "Arial", fontSize: "26px", color: accent });
    const labelText = this.add.text(53, 12, label, { fontSize: "14px", color: COLORS.ivory });
    const valueText = this.add.text(53, 31, value, { fontStyle: "bold", fontSize: "22px", color: COLORS.ivory });
    panel.add([background, iconText, labelText, valueText]);
  }

  createBattleSpace() {
    const title = this.add.text(640, 106, "1층 · 첫 전투", { fontSize: "20px", color: COLORS.ivory, fontStyle: "bold" }).setOrigin(0.5);
    title.setShadow(0, 2, "#132B2E", 4, true, true);
    this.add.rectangle(640, 140, 210, 1, COLORS.brass, 0.75);
  }

  createHandArea() {
    const panel = this.add.rectangle(640, 628, 1050, 160, COLORS.walnut, 0.92);
    panel.setStrokeStyle(2, COLORS.brass, 0.8);
    this.add.text(640, 582, "손패", { fontSize: "14px", color: COLORS.ivory }).setOrigin(0.5);
    this.add.text(640, 638, "카드 영역", { fontSize: "20px", color: COLORS.ivory, fontStyle: "bold" }).setOrigin(0.5);
    this.add.text(640, 669, "카드와 상호작용은 다음 작업에서 추가됩니다.", { fontSize: "14px", color: COLORS.ivory }).setOrigin(0.5);
  }
}
