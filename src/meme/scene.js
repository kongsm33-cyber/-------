(function () {
if (!window.Phaser) return;
const { MEMES, stats, enemyPool, enemyHealth, renderSlots, updateHud, flashWave, showChoices, showGameOver } = window.MemeGame;

const ENEMIES = {
  tralalero: 'tralalero-new-walk', bombardiro: 'bombardiro-flying', lirili: 'lirili-larila-walk',
  brr: 'brr-brr-patapim-walk', chimp: 'chimpanzini-bananini-v2-walk',
  cappuccino: 'cappuccino-assassino-walk', vaca: 'la-vaca-saturno-saturnita-v5-walk',
};
const DIRECTIONS = ['right', 'down-right', 'down', 'down-left', 'left', 'up-left', 'up', 'up-right'];
const BASE = 'assets/images/';

class MemeBattle extends Phaser.Scene {
  constructor() { super('MemeBattle'); }

  preload() {
    this.load.image('ground', `${BASE}backgrounds/grass-field-01.png`);
    for (const dir of DIRECTIONS) for (const n of ['01', '02']) this.load.image(`player-${dir}-${n}`, `${BASE}player/player-ghost-${dir === 'down' ? 'idle' : dir}-${n}.png`);
    this.load.image('player-idle', `${BASE}player/player-ghost-idle-01.png`);
    for (const [key, file] of Object.entries(ENEMIES)) {
      this.load.image(`${key}-01`, `${BASE}enemies/normal/${file}-01.png`);
      if (key !== 'bombardiro') this.load.image(`${key}-02`, `${BASE}enemies/normal/${file}-02.png`);
    }
    for (const n of ['01', '02']) {
      this.load.image(`fan-${n}`, `${BASE}attacks/fan-swing-${n}.png`);
      this.load.image(`sweet-${n}`, `${BASE}attacks/hobak-goguma-projectile-${n}.png`);
    }
    this.load.image('bolt', `${BASE}attacks/jjirijjiri-bolt-01.png`);
    this.load.image('outline', `${BASE}attacks/jjirijjiri-outline-01.png`);
    this.load.image('tropicana', `${BASE}attacks/tropicana-projectile-02.png`);
    for (const color of ['yellow', 'orange', 'red']) this.load.image(`xp-${color}`, `${BASE}effects/xp-orb-${color}-02.png`);
  }

  create() {
    for (const key of this.textures.getTextureKeys().filter((name) => name.startsWith('player-'))) this.textures.get(key).add('actor', 0, 100, 530, 670, 680);
    this.textures.get('tropicana').add('drop', 0, 430, 180, 680, 680);
    for (const key of ['sweet-01', 'sweet-02']) this.textures.get(key).add('drop', 0, 300, 175, 900, 680);
    for (const key of ['fan-01', 'fan-02']) this.textures.get(key).add('fan', 0, 175, 70, 1180, 900);
    const outline = this.textures.createCanvas('outline-bright', 144, 80);
    const outlineSource = this.textures.get('outline').getSourceImage();
    const outlineContext = outline.getContext();
    for (const x of [-.5, 0, .5]) for (const y of [-.5, 0, .5]) for (let i = 0; i < 5; i++) outlineContext.drawImage(outlineSource, 2 + x, 2 + y, 140, 76);
    outline.refresh();
    this.elapsed = 0;
    this.level = 1;
    this.required = 100;
    this.experience = 0;
    this.pendingXp = 0;
    this.xpRate = 200;
    this.levels = Object.fromEntries(Object.keys(MEMES).map((id) => [id, 0]));
    this.health = 100;
    this.invulnerable = 0;
    this.enemies = [];
    this.pickups = [];
    this.projectiles = [];
    this.effects = [];
    this.chests = [];
    this.cooldowns = { fan: 0, sweet: 0, shock: 0, tropicana: 0 };
    this.sweetBurst = null;
    this.tropicanaBurst = null;
    this.spawnTimer = 0;
    this.orbSpawnTimer = 0;
    this.wasWave = false;
    this.choosing = false;
    this.gameOver = false;
    this.maxed = false;
    this.walkTime = 0;
    this.wasMoving = false;
    this.lastDirection = Math.PI / 2;
    this.pointerOrigin = null;
    this.pointerVector = { x: 0, y: 0 };
    this.ground = this.add.tileSprite(0, 0, 1, 720, 'ground').setOrigin(0).setTileScale(.5).setDepth(-10);
    this.player = this.add.image(0, 0, 'player-idle', 'actor').setDisplaySize(49, 50).setDepth(4);
    this.healthBar = this.add.graphics().setDepth(6);
    this.drawHealthBar();
    for (let i = 0; i < 3; i++) {
      const angle = Math.random() * Math.PI * 2;
      const distance = 70 + Math.random() * 110;
      this.dropXp(Math.cos(angle) * distance, Math.sin(angle) * distance);
    }
    this.cameras.main.setZoom(2).centerOn(0, 0);
    this.keys = this.input.keyboard.createCursorKeys();
    this.input.on('pointerdown', (pointer) => { if (!this.choosing) this.pointerOrigin = { x: pointer.x, y: pointer.y }; });
    this.input.on('pointermove', (pointer) => {
      if (!this.pointerOrigin || !pointer.isDown) return;
      this.pointerVector = { x: pointer.x - this.pointerOrigin.x, y: pointer.y - this.pointerOrigin.y };
    });
    this.input.on('pointerup', () => { this.pointerOrigin = null; this.pointerVector = { x: 0, y: 0 }; });
    this.input.on('pointerupoutside', () => { this.pointerOrigin = null; this.pointerVector = { x: 0, y: 0 }; });
    this.input.on('gameout', () => { this.pointerOrigin = null; this.pointerVector = { x: 0, y: 0 }; });
    renderSlots(this.levels);
    updateHud(this);
  }

  update(_, delta) {
    if (this.choosing || this.gameOver) return;
    const dt = Math.min(delta / 1000, .05);
    this.elapsed += dt;
    this.invulnerable = Math.max(0, this.invulnerable - dt);
    this.movePlayer(dt);
    this.cameras.main.centerOn(this.player.x, this.player.y);
    this.drawGround();
    const wave = this.elapsed >= 60 && this.elapsed % 60 < 30;
    if (wave && !this.wasWave) flashWave();
    if (!wave && this.wasWave) this.makeChest();
    this.wasWave = wave;
    this.spawnTimer += dt;
    const interval = wave ? .125 : .25;
    while (this.spawnTimer >= interval) { this.spawnTimer -= interval; this.spawnEnemy(); }
    this.orbSpawnTimer += dt;
    while (this.orbSpawnTimer >= 1) { this.orbSpawnTimer -= 1; this.spawnNaturalOrb(); }
    this.updateEnemies(dt);
    this.drawHealthBar();
    if (this.gameOver) { updateHud(this); return; }
    this.attack();
    this.updateProjectiles(dt);
    this.updateEffects(dt);
    this.collectPickups();
    this.updateExperience(dt);
    updateHud(this);
  }

  drawGround() {
    const halfWidth = this.cameras.main.width / 4;
    const x = this.player.x - halfWidth, y = this.player.y - 360;
    if (this.ground.width !== halfWidth * 2) this.ground.setSize(halfWidth * 2, 720);
    this.ground.setPosition(x, y);
    this.ground.tilePositionX = x / .5;
    this.ground.tilePositionY = y / .5;
  }

  movePlayer(dt) {
    let x = Number(this.keys.right.isDown) - Number(this.keys.left.isDown);
    let y = Number(this.keys.down.isDown) - Number(this.keys.up.isDown);
    if (!x && !y && Math.hypot(this.pointerVector.x, this.pointerVector.y) > 8) ({ x, y } = this.pointerVector);
    const length = Math.hypot(x, y);
    if (length) {
      x /= length; y /= length;
      this.player.x += x * 155 * dt; this.player.y += y * 155 * dt;
      this.lastDirection = Math.atan2(y, x);
      this.walkTime = this.wasMoving ? this.walkTime + dt : 0;
      const direction = DIRECTIONS[(Math.round(this.lastDirection / (Math.PI / 4)) + 8) % 8];
      this.player.setTexture(`player-${direction}-${Math.floor(this.walkTime / .4) % 2 ? '02' : '01'}`, 'actor');
      this.player.setDisplaySize(49, 50);
    } else {
      this.player.setTexture('player-idle', 'actor');
      this.player.setDisplaySize(49, 50 + Math.sin(this.elapsed * 3) * 1.2);
    }
    this.wasMoving = !!length;
    this.player.setAlpha(this.invulnerable > 0 && Math.floor(this.elapsed * 12) % 2 ? .45 : 1);
  }

  drawHealthBar() {
    const x = this.player.x - 18, y = this.player.y - 37;
    this.healthBar.clear();
    this.healthBar.fillStyle(0x17201a, .9).fillRoundedRect(x - 1, y - 1, 38, 7, 2);
    this.healthBar.fillStyle(0x75db72, 1).fillRoundedRect(x, y, 36 * Math.max(0, Math.min(1, this.health / 100)), 5, 1);
  }

  spawnEnemy() {
    const pool = enemyPool(this.elapsed);
    const kind = pool[Math.floor(Math.random() * pool.length)];
    const angle = Math.random() * Math.PI * 2;
    const dx = Math.cos(angle), dy = Math.sin(angle);
    const distance = Math.min((this.cameras.main.width / 4) / (Math.abs(dx) || .00001), 360 / (Math.abs(dy) || .00001)) + 52;
    const sprite = this.add.image(this.player.x + dx * distance, this.player.y + dy * distance, `${kind}-01`).setDepth(2);
    sprite.setDisplaySize(68.4, 68.4 * sprite.height / sprite.width);
    this.enemies.push({ kind, sprite, health: enemyHealth(this.levels), dead: false });
  }

  updateEnemies(dt) {
    const frame = Math.floor(this.elapsed) % 2 ? '02' : '01';
    for (const enemy of this.enemies) {
      const sprite = enemy.sprite;
      const dx = this.player.x - sprite.x, dy = this.player.y - sprite.y;
      const distance = Math.hypot(dx, dy) || 1;
      sprite.x += dx / distance * 42 * dt; sprite.y += dy / distance * 42 * dt;
      if (enemy.kind !== 'bombardiro') sprite.setTexture(`${enemy.kind}-${frame}`);
      sprite.setDisplaySize(68.4, 68.4 * sprite.height / sprite.width).setFlipX(dx < 0);
      if (distance < 33 && this.invulnerable <= 0) {
        this.health -= 20 + .1 * Math.min(this.elapsed, 300);
        this.invulnerable = 1;
        if (this.health <= 0) { this.gameOver = true; showGameOver(this.elapsed); return; }
      }
    }
  }

  nearestEnemy() {
    return this.enemies.reduce((best, enemy) => {
      if (enemy.dead) return best;
      const distance = Math.hypot(enemy.sprite.x - this.player.x, enemy.sprite.y - this.player.y);
      return !best || distance < best.distance ? { enemy, distance } : best;
    }, null);
  }

  damage(enemy, amount) {
    if (enemy.dead) return;
    enemy.health -= amount;
    if (enemy.health <= 0) {
      enemy.dead = true;
      if (Math.random() < .3) this.dropXp(enemy.sprite.x, enemy.sprite.y);
      enemy.sprite.destroy();
    }
  }

  attack() {
    const nearest = this.nearestEnemy();
    if (nearest && nearest.distance <= 75 && this.elapsed >= this.cooldowns.fan) {
      const angle = Math.atan2(nearest.enemy.sprite.y - this.player.y, nearest.enemy.sprite.x - this.player.x);
      this.cooldowns.fan = this.elapsed + .75;
      const start = angle - Math.PI / 3;
      const fan = this.add.image(this.player.x + Math.cos(start) * 45, this.player.y + Math.sin(start) * 45, 'fan-01', 'fan').setOrigin(.5, .5).setDisplaySize(119.6, 91).setRotation(start + Math.PI / 2).setDepth(5);
      this.effects.push({ kind: 'fan', sprite: fan, angle, age: 0, duration: .25, hits: new Set() });
    }
    if (this.levels.sweet && !this.sweetBurst && this.elapsed >= this.cooldowns.sweet) {
      this.sweetBurst = { remaining: stats('sweet', this.levels.sweet).count, index: 0, next: this.elapsed };
    }
    if (this.sweetBurst) {
      const burst = this.sweetBurst;
      while (burst.remaining && this.elapsed >= burst.next) {
        const offsets = [0, -Math.PI / 18, Math.PI / 18];
        this.makeSweet(this.lastDirection + offsets[burst.index % 3], burst.index);
        burst.index++; burst.remaining--; burst.next += .1;
      }
      if (!burst.remaining) { this.sweetBurst = null; this.cooldowns.sweet = this.elapsed + stats('sweet', this.levels.sweet).cooldown; }
    }
    if (this.levels.tropicana && !this.tropicanaBurst && this.elapsed >= this.cooldowns.tropicana) {
      const s = stats('tropicana', this.levels.tropicana);
      this.cooldowns.tropicana = this.elapsed + s.cooldown;
      this.tropicanaBurst = { remaining: s.count, index: 0, next: this.elapsed };
    }
    if (this.tropicanaBurst) {
      const burst = this.tropicanaBurst;
      while (burst.remaining && this.elapsed >= burst.next) {
        const target = this.nearestEnemy();
        const angle = burst.index === 0 && target ? Math.atan2(target.enemy.sprite.y - this.player.y, target.enemy.sprite.x - this.player.x) : Math.random() * Math.PI * 2;
        this.makeProjectile('tropicana', angle, burst.index);
        burst.index++; burst.remaining--; burst.next += .075;
      }
      if (!burst.remaining) this.tropicanaBurst = null;
    }
    if (this.levels.shock && this.elapsed >= this.cooldowns.shock) {
      const s = stats('shock', this.levels.shock);
      this.cooldowns.shock = this.elapsed + s.cooldown;
      for (let i = 0; i < s.count; i++) this.lightning(Math.random() * Math.PI * 2, s.damage);
    }
    this.enemies = this.enemies.filter((enemy) => !enemy.dead);
  }

  makeProjectile(kind, angle, index) {
    const s = stats(kind, this.levels[kind]);
    const sweet = kind === 'sweet';
    const key = sweet ? `sweet-${index % 2 ? '02' : '01'}` : 'tropicana';
    const size = sweet ? 37 * s.size : 20 + Math.random() * 18;
    const sprite = this.add.image(this.player.x, this.player.y, key, 'drop').setDepth(3);
    sprite.setDisplaySize(size, size * sprite.height / sprite.width);
    if (sweet) sprite.setRotation(angle);
    this.projectiles.push({ sprite, kind, angle, age: 0, duration: sweet ? 1.35 : 1.8, speed: sweet ? 235 : 200 + Math.random() * 80, damage: s.damage, hits: new Set() });
  }

  makeSweet(angle, index) {
    const s = stats('sweet', this.levels.sweet);
    const sprite = this.add.image(this.player.x, this.player.y, `sweet-${index % 2 ? '02' : '01'}`, 'drop').setDisplaySize(117.6 * s.size, 120 * s.size).setRotation(angle + Math.PI / 6).setDepth(3);
    this.effects.push({ kind: 'sweet', sprite, angle, age: 0, duration: .2, damage: s.damage, hits: new Set() });
  }

  updateProjectiles(dt) {
    for (const projectile of this.projectiles) {
      projectile.age += dt;
      const factor = projectile.kind === 'tropicana' ? Math.max(0, 1 - projectile.age / projectile.duration) : 1;
      projectile.sprite.x += Math.cos(projectile.angle) * projectile.speed * factor * dt;
      projectile.sprite.y += Math.sin(projectile.angle) * projectile.speed * factor * dt;
      for (const enemy of this.enemies) {
        if (enemy.dead || projectile.hits.has(enemy)) continue;
        if (Math.hypot(enemy.sprite.x - projectile.sprite.x, enemy.sprite.y - projectile.sprite.y) < 28 + projectile.sprite.displayWidth / 3) {
          projectile.hits.add(enemy);
          this.damage(enemy, projectile.damage);
        }
      }
      if (projectile.age >= projectile.duration) projectile.sprite.destroy();
    }
    this.projectiles = this.projectiles.filter((item) => item.age < item.duration);
    this.enemies = this.enemies.filter((enemy) => !enemy.dead);
  }

  lightning(angle, damage) {
    const dx = Math.cos(angle), dy = Math.sin(angle);
    // 끝의 투명 여백과 발사 후 카메라 이동을 고려해 화면 밖까지 연장한다.
    const length = Math.min((this.cameras.main.width / 4) / (Math.abs(dx) || .00001), 360 / (Math.abs(dy) || .00001)) / .7;
    const bolt = this.add.image(this.player.x, this.player.y, 'bolt').setOrigin(0, .5).setDisplaySize(length, 55).setRotation(angle).setDepth(3);
    bolt.setCrop(0, 0, 1, bolt.height);
    const nx = -dy, ny = dx;
    const side = dx * nx > 0 ? -1 : 1;
    const portraitWidth = 76 * 1.3, portraitHeight = 42 * 1.3;
    const clearance = 11 + (Math.abs(nx) * portraitWidth + Math.abs(ny) * portraitHeight) / 2;
    const portrait = this.add.image(this.player.x + dx * 45 + nx * clearance * side, this.player.y + dy * 45 + ny * clearance * side, 'outline-bright').setDisplaySize(portraitWidth, portraitHeight).setDepth(5);
    this.effects.push({ kind: 'bolt', sprite: bolt, portrait, age: 0, duration: .4 });
    for (const enemy of this.enemies) {
      if (enemy.dead) continue;
      const x = enemy.sprite.x - this.player.x, y = enemy.sprite.y - this.player.y;
      const along = x * dx + y * dy, across = Math.abs(x * -dy + y * dx);
      if (along >= 0 && along <= length && across <= 26) this.damage(enemy, damage);
    }
  }

  updateEffects(dt) {
    for (const effect of this.effects) {
      effect.age += dt;
      if (effect.kind === 'fan') {
        const progress = Math.min(1, effect.age / effect.duration);
        const swingAngle = effect.angle + (progress - .5) * 2 * Math.PI / 3;
        effect.sprite.x = this.player.x + Math.cos(swingAngle) * 45;
        effect.sprite.y = this.player.y + Math.sin(swingAngle) * 45;
        effect.sprite.setRotation(swingAngle + Math.PI / 2);
        for (const enemy of this.enemies) {
          if (enemy.dead || effect.hits.has(enemy)) continue;
          const dx = enemy.sprite.x - this.player.x, dy = enemy.sprite.y - this.player.y;
          const enemyAngle = Math.atan2(dy, dx);
          if (Math.hypot(dx, dy) <= 75 && Math.abs(Phaser.Math.Angle.Wrap(enemyAngle - effect.angle)) <= Math.PI / 3 && Math.abs(Phaser.Math.Angle.Wrap(enemyAngle - swingAngle)) <= Math.PI / 6) {
            effect.hits.add(enemy); this.damage(enemy, 500);
          }
        }
        if (effect.age > .12) effect.sprite.setTexture('fan-02', 'fan').setOrigin(.5, .5).setDisplaySize(119.6, 91);
      } else if (effect.kind === 'sweet') {
        const offset = effect.sprite.displayWidth / 2;
        effect.sprite.x = this.player.x + Math.cos(effect.angle) * offset;
        effect.sprite.y = this.player.y + Math.sin(effect.angle) * offset;
        for (const enemy of this.enemies) {
          if (!enemy.dead && !effect.hits.has(enemy) && Math.hypot(enemy.sprite.x - effect.sprite.x, enemy.sprite.y - effect.sprite.y) < effect.sprite.displayWidth / 2 + 25) {
            effect.hits.add(enemy); this.damage(enemy, effect.damage);
          }
        }
      } else if (effect.kind === 'bolt') effect.sprite.setCrop(0, 0, effect.sprite.width * Math.min(1, effect.age / .2), effect.sprite.height);
      if (effect.age >= effect.duration) { effect.sprite.destroy(); if (effect.portrait) effect.portrait.destroy(); }
    }
    this.effects = this.effects.filter((effect) => effect.age < effect.duration);
    this.enemies = this.enemies.filter((enemy) => !enemy.dead);
  }

  dropXp(x, y) {
    const roll = Math.random();
    const orb = roll < .7 ? { xp: 20, rate: 200, key: 'xp-yellow', size: 24 } : roll < .9 ? { xp: 60, rate: 400, key: 'xp-orange', size: 30 } : { xp: 200, rate: 1000, key: 'xp-red', size: 36 };
    const sprite = this.add.image(x, y, orb.key).setDisplaySize(orb.size * 4.8, orb.size * 4.8).setDepth(1);
    this.pickups.push({ ...orb, sprite });
  }

  spawnNaturalOrb() {
    const angle = Math.random() * Math.PI * 2;
    const dx = Math.cos(angle), dy = Math.sin(angle);
    const distance = Math.min((this.cameras.main.width / 4 + 110) / (Math.abs(dx) || .00001), 470 / (Math.abs(dy) || .00001));
    this.dropXp(this.player.x + dx * distance, this.player.y + dy * distance);
  }

  collectPickups() {
    for (const orb of this.pickups) {
      if (Math.hypot(orb.sprite.x - this.player.x, orb.sprite.y - this.player.y) < 30) {
        if (!this.maxed) { this.pendingXp += orb.xp; this.xpRate = Math.max(this.xpRate, orb.rate); }
        orb.sprite.destroy(); orb.collected = true;
      }
    }
    this.pickups = this.pickups.filter((orb) => !orb.collected);
  }

  updateExperience(dt) {
    if (this.maxed || this.pendingXp <= 0) return;
    const added = Math.min(this.pendingXp, this.xpRate * dt, this.required - this.experience);
    this.experience += added; this.pendingXp -= added;
    if (this.experience >= this.required - .000001) {
      const full = Object.values(this.levels).filter((level) => level > 0).length >= 4;
      const available = Object.keys(MEMES).some((id) => this.levels[id] < 6 && (!full || this.levels[id] > 0));
      if (!available) { this.maxed = true; this.experience = this.required; return; }
      this.level++; this.choosing = true;
      this.pointerOrigin = null; this.pointerVector = { x: 0, y: 0 };
      showChoices(this.level, this.levels, (id) => { this.experience = 0; this.required += 10; this.levels[id]++; renderSlots(this.levels); this.choosing = false; });
    }
    if (this.pendingXp <= .000001) { this.pendingXp = 0; this.xpRate = 200; }
  }

  makeChest() {
    const chest = this.add.container(this.player.x, this.player.y).setDepth(1);
    const body = this.add.rectangle(0, 2, 20, 14, 0x9a5c2a).setStrokeStyle(2, 0x4a2d1b);
    const lid = this.add.rectangle(0, -6, 20, 6, 0xd09a52).setStrokeStyle(2, 0x4a2d1b);
    chest.add([body, lid]);
    this.chests.push(chest);
  }
}

window.MemeGame.MemeBattle = MemeBattle;
})();
