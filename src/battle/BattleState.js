const shuffle = (cards) => Phaser.Utils.Array.Shuffle(cards);
const clone = (card) => ({ ...card, effects: card.effects.map((effect) => ({ ...effect })), currentCost: card.cost });

class BattleState {
  constructor() { this.reset(); }

  reset() {
    this.player = { hp: 80, maxHp: 80, gold: 0, block: 0, energy: 3, strength: 0, vulnerable: 0, powers: {}, temporaryStrength: 0, rage: 0, thorns: 0, doubleTap: 0, noDraw: false };
    this.enemy = { hp: 72, maxHp: 72, block: 0, strength: 0, weak: 0, vulnerable: 0, intent: { type: "attack", amount: 8 } };
    this.drawPile = shuffle(MATH_CARDS.map(clone)); this.hand = []; this.discardPile = []; this.exhaustPile = []; this.pendingHand = []; this.turn = 0; this.won = false; this.message = "카드를 선택하거나 적에게 드래그하세요.";
    this.startTurn();
  }

  startTurn() {
    this.turn += 1; this.player.energy = 3 + (this.player.powers.berserk || 0); this.player.noDraw = false; this.player.rage = 0; this.player.thorns = 0;
    if (!this.player.powers.barricade) this.player.block = 0;
    if (this.player.powers.demonForm) this.player.strength += this.player.powers.demonForm;
    if (this.player.powers.brutality) { this.loseHp(this.player.powers.brutality, true); this.draw(this.player.powers.brutality); }
    this.draw(5); this.rollIntent(); this.message = "";
  }

  draw(amount) {
    if (this.player.noDraw) return;
    for (let i = 0; i < amount; i += 1) this.pendingHand.push({ draw: true });
    this.resolvePendingHand();
  }

  addToHand(card) { this.pendingHand.push({ card }); this.resolvePendingHand(); }

  resolvePendingHand() {
    while (this.pendingHand.length && this.hand.length < 10) {
      const entry = this.pendingHand.shift();
      if (entry.draw && !this.drawPile.length && this.discardPile.length) this.drawPile = shuffle(this.discardPile.splice(0));
      const card = entry.draw ? this.drawPile.pop() : entry.card;
      if (!card) continue;
      this.hand.push(card);
      if (entry.draw && card.tags?.includes("status")) {
        if (this.player.powers.evolve) for (let i = 0; i < this.player.powers.evolve; i += 1) this.pendingHand.unshift({ draw: true });
        if (this.player.powers.fireBreathing) this.damageEnemy(this.player.powers.fireBreathing);
      }
    }
  }

  discardOverflow(card) {
    if (this.hand.length <= 9) return false;
    const index = this.hand.indexOf(card); if (index < 0) return false;
    this.discardPile.push(this.hand.splice(index, 1)[0]);
    this.resolvePendingHand();
    return true;
  }

  canPlay(card) {
    const cost = this.cost(card);
    return !this.won && this.hand.length <= 9 && !card.tags?.includes("unplayable") && this.player.energy >= cost && (!card.tags?.includes("allAttack") || this.hand.every((item) => item.type === "공격"));
  }
  cost(card) { return card.currentCost ?? card.cost; }

  play(card) {
    if (!this.canPlay(card)) { this.message = card.tags?.includes("unplayable") ? "상태이상 카드는 사용할 수 없습니다." : "에너지가 부족하거나 사용 조건을 만족하지 못합니다."; return false; }
    const index = this.hand.indexOf(card); if (index < 0) return false;
    this.hand.splice(index, 1); const xCost = card.cost === "X" ? this.player.energy : this.cost(card); this.player.energy -= xCost;
    const repetitions = card.type === "공격" && this.player.doubleTap ? 2 : 1; if (card.type === "공격") this.player.doubleTap = 0;
    for (let repeat = 0; repeat < repetitions; repeat += 1) this.applyEffects(card, xCost);
    const exhaust = card.tags?.includes("exhaust") || (card.type === "스킬" && this.player.powers.corruption) || card.type === "파워";
    if (exhaust) this.exhaust(card); else this.discardPile.push(card);
    if (this.enemy.hp <= 0) this.victory();
    return true;
  }

  applyEffects(card, xCost) {
    card.effects.forEach((effect) => {
      if (effect.damage) { let damage = effect.damage + this.player.strength * (effect.strengthScale || 1); if (effect.calculationBonus) damage += this.allCards().filter((item) => item.name.includes("계산")).length * effect.calculationBonus; if (effect.ramp) { damage += card.rampDamage || 0; card.rampDamage = (card.rampDamage || 0) + effect.ramp; } for (let i = 0; i < (effect.hits || 1); i += 1) this.damageEnemy(damage, effect.healDamage); }
      if (effect.blockDamage) this.damageEnemy(this.player.block);
      if (effect.xDamage) for (let i = 0; i < xCost; i += 1) this.damageEnemy(effect.xDamage + this.player.strength);
      if (effect.block) this.gainBlock(effect.block); if (effect.draw) this.draw(effect.draw); if (effect.energy) this.player.energy += effect.energy;
      if (effect.strength) this.player.strength += effect.strength; if (effect.temporaryStrength) this.player.temporaryStrength += effect.temporaryStrength;
      if (effect.weakTarget) this.enemy.weak += effect.weakTarget; if (effect.vulnerableTarget) this.enemy.vulnerable += effect.vulnerableTarget; if (effect.selfVulnerable) this.player.vulnerable += effect.selfVulnerable;
      if (effect.selfDamage) this.loseHp(effect.selfDamage, true); if (effect.enemyStrength) this.enemy.strength += effect.enemyStrength;
      if (effect.doubleBlock) this.player.block *= 2; if (effect.thorns) this.player.thorns = effect.thorns; if (effect.rage) this.player.rage = effect.rage; if (effect.doubleTap) this.player.doubleTap = 1;
      if (effect.power) this.player.powers[effect.power] = (this.player.powers[effect.power] || 0) + effect.value;
      if (effect.noDraw) this.player.noDraw = true; if (effect.addStatus) this.drawPile.push(clone(STATUS_CARDS[effect.addStatus])); if (effect.addDiscardStatus) this.discardPile.push(clone(STATUS_CARDS[effect.addDiscardStatus]));
      if (effect.addHandStatus) for (let i = 0; i < effect.amount; i += 1) this.addToHand(clone(STATUS_CARDS[effect.addHandStatus]));
      if (effect.copyDiscard) this.discardPile.push(clone(card)); if (effect.vulnerableBonus && this.enemy.vulnerable) { this.player.energy += 1; this.draw(1); }
      if (effect.feed && this.enemy.hp <= 0) { this.player.maxHp += effect.feed; this.player.hp += effect.feed; }
      if (effect.fiendFire) { const count = this.hand.length; this.hand.splice(0).forEach((item) => this.exhaust(item)); for (let i = 0; i < count; i += 1) this.damageEnemy(effect.fiendFire + this.player.strength); }
      if (effect.exhaustNonAttacks) this.hand.filter((item) => item.type !== "공격").slice().forEach((item) => { this.hand.splice(this.hand.indexOf(item), 1); this.exhaust(item); });
      if (effect.secondWind) { const cards = this.hand.filter((item) => item.type !== "공격"); cards.forEach((item) => { this.hand.splice(this.hand.indexOf(item), 1); this.exhaust(item); }); this.gainBlock(cards.length * effect.secondWind); }
      if (effect.randomAttack) { const attacks = MATH_CARDS.filter((item) => item.type === "공격"); const random = clone(Phaser.Utils.Array.GetRandom(attacks)); random.currentCost = 0; this.addToHand(random); }
      if (effect.strengthIfAttack && this.enemy.intent.type === "attack") this.player.strength += effect.strengthIfAttack;
      if (effect.havoc) { const next = this.drawPile.pop(); if (next) { this.hand.push(next); this.play(next); } }
      if (effect.exhume && this.exhaustPile.length) this.addToHand(this.exhaustPile.pop());
      if (effect.doubleStrength) this.player.strength *= 2;
    });
    if (card.type === "공격" && this.player.rage) this.gainBlock(this.player.rage);
  }

  gainBlock(amount) { this.player.block += amount; if (this.player.powers.juggernaut) this.damageEnemy(this.player.powers.juggernaut); }
  damageEnemy(amount, heal = false) { let damage = Math.max(0, Math.floor(amount * (this.player.vulnerable ? 1.5 : 1))); if (this.enemy.weak) damage = Math.floor(damage * 0.75); const absorbed = Math.min(this.enemy.block, damage); this.enemy.block -= absorbed; const dealt = Math.max(0, damage - absorbed); this.enemy.hp -= dealt; if (heal) this.player.hp = Math.min(this.player.maxHp, this.player.hp + dealt); return dealt; }
  loseHp(amount, fromCard = false) { const damage = Math.max(0, Math.floor(amount * (this.player.vulnerable ? 1.5 : 1))); const absorbed = Math.min(this.player.block, damage); this.player.block -= absorbed; this.player.hp -= damage - absorbed; if (fromCard && this.player.powers.rupture) this.player.strength += this.player.powers.rupture; this.allCards().filter((card) => card.tags?.includes("bloodCost")).forEach((card) => { card.currentCost = Math.max(0, this.cost(card) - 1); }); }
  exhaust(card) { this.exhaustPile.push(card); if (card.id === "sentinel") this.player.energy += 2; if (this.player.powers.feelNoPain) this.gainBlock(this.player.powers.feelNoPain); if (this.player.powers.darkEmbrace) this.draw(this.player.powers.darkEmbrace); }
  endTurn() {
    if (this.won || this.hand.length > 9) return; this.hand.splice(0).forEach((card) => { if (card.tags?.includes("ethereal")) this.exhaust(card); else { if (card.id === "burn") this.loseHp(2); this.discardPile.push(card); } });
    if (this.player.powers.combust) { this.loseHp(1, true); this.damageEnemy(this.player.powers.combust); } if (this.player.powers.metallicize) this.gainBlock(this.player.powers.metallicize);
    if (this.enemy.hp <= 0) { this.victory(); return; } this.enemyTurn(); if (this.player.hp <= 0) { this.message = "패배했습니다. 새 전투를 시작하세요."; return; } this.startTurn();
  }
  enemyTurn() { const intent = this.enemy.intent; if (intent.type === "attack") { let hit = intent.amount + this.enemy.strength; if (this.enemy.weak) hit = Math.floor(hit * 0.75); this.loseHp(hit); if (this.player.thorns) this.damageEnemy(this.player.thorns); } else this.enemy.block += intent.amount; this.enemy.weak = Math.max(0, this.enemy.weak - 1); this.enemy.vulnerable = Math.max(0, this.enemy.vulnerable - 1); this.player.vulnerable = Math.max(0, this.player.vulnerable - 1); this.player.strength -= this.player.temporaryStrength; this.player.temporaryStrength = 0; }
  rollIntent() { this.enemy.intent = Phaser.Math.Between(0, 3) === 0 ? { type: "defend", amount: 7 } : { type: "attack", amount: Phaser.Math.Between(7, 11) }; }
  victory() { if (this.won) return; this.won = true; this.enemy.hp = 0; this.player.gold += 25; this.message = "승리! 골드 25를 획득했습니다."; }
  allCards() { return [...this.drawPile, ...this.hand, ...this.discardPile, ...this.exhaustPile]; }
}
