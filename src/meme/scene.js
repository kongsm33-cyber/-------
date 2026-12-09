(function () {
if (!window.Phaser) return;
const { MEMES, stats, enemyPool, enemyHealth, renderSlots, updateHud, showWaveNotice, showChoices, showTraits, showGameOver } = window.MemeGame;

const ENEMIES = {
  tralalero: 'tralalero-new-walk', bombardiro: 'bombardiro-flying', lirili: 'lirili-larila-walk',
  brr: 'brr-brr-patapim-walk', chimp: 'chimpanzini-bananini-v2-walk',
  cappuccino: 'cappuccino-assassino-walk', vaca: 'la-vaca-saturno-saturnita-v5-walk',
  sahur: 'tung-tung-sahur-v2-walk',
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
      const folder = key === 'sahur' ? 'special' : 'normal';
      this.load.image(`${key}-01`, `${BASE}enemies/${folder}/${file}-01.png`);
      if (key !== 'bombardiro') this.load.image(`${key}-02`, `${BASE}enemies/${folder}/${file}-02.png`);
    }
    for (const n of ['01', '02']) {
      this.load.image(`fan-${n}`, `${BASE}attacks/fan-swing-${n}.png`);
      this.load.image(`sweet-${n}`, `${BASE}attacks/hobak-goguma-projectile-${n}.png`);
    }
    this.load.image('bolt', `${BASE}attacks/jjirijjiri-bolt-01.png`);
    this.load.image('outline', `${BASE}attacks/jjirijjiri-outline-01.png`);
    this.load.image('tropicana', `${BASE}attacks/tropicana-projectile-02.png`);
    this.load.image('take-l', `${BASE}attacks/l-lightning-outline-03.png`);
    this.load.image('hangang', `${BASE}attacks/frozen-hangang-03.png`);
    for (const n of ['01', '02', '03']) this.load.image(`kkang-${n}`, `${BASE}attacks/kkang-orbit-${n}.png`);
    for (const color of ['yellow', 'orange', 'red']) this.load.image(`xp-${color}`, `${BASE}effects/xp-orb-${color}-02.png`);
  }

  create() {
    this.gameAudio = window.MemeGame.createGameAudio(MEMES);
    this.bestiary = window.MemeGame.createBestiary(this);
    this.events.once('shutdown', () => this.bestiary.destroy());
    this.events.once('shutdown', () => this.gameAudio.destroy());
    for (const kind of Object.keys(ENEMIES)) {
      for (const frame of kind === 'bombardiro' ? ['01'] : ['01', '02']) {
        const key = `${kind}-${frame}`;
        const source = this.textures.get(key).getSourceImage();
        const scale = Math.min(1, 256 / source.width);
        const width = Math.max(1, Math.round(source.width * scale));
        const height = Math.max(1, Math.round(source.height * scale));
        const texture = this.textures.createCanvas(`${key}-hit`, width, height);
        const context = texture.getContext();
        context.drawImage(source, 0, 0, width, height);
        context.globalCompositeOperation = 'source-atop';
        context.fillStyle = 'rgba(0, 0, 0, 0.5)';
        context.fillRect(0, 0, width, height);
        texture.refresh();
      }
    }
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
    this.traits = {};
    this.health = 100;
    this.invulnerable = 0;
    this.enemies = [];
    this.pickups = [];
    this.projectiles = [];
    this.effects = [];
    this.kkangOrbits = [];
    this.kkangAngle = 0;
    this.hangang = null;
    this.impactCount = 0;
    this.playHitSound = window.MemeGame.createHitSound();
    this.cooldowns = { fan: 0, sweet: 0, shock: 0, tropicana: 0, take_l: 0 };
    this.takeLStrikes = [];
    this.sweetBurst = null;
    this.tropicanaBurst = null;
    this.shockBurst = null;
    this.spawnTimer = 0;
    this.orbSpawnTimer = 0;
    this.wasWave = false;
    this.nextSahur = 0;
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
    this.input.on('pointerdown', (pointer) => { if (!this.choosing && !this.bestiary.isOpen()) this.pointerOrigin = { x: pointer.x, y: pointer.y }; });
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
    if (this.choosing || this.gameOver || this.bestiary.isOpen()) return;
    const dt = Math.min(delta / 1000, .05);
    this.elapsed += dt;
    this.invulnerable = Math.max(0, this.invulnerable - dt);
    this.movePlayer(dt);
    this.cameras.main.centerOn(this.player.x, this.player.y);
    this.drawGround();
    const wave = this.elapsed >= 60 && this.elapsed % 60 < 30;
    if (wave && !this.wasWave) {
      showWaveNotice(true);
      this.gameAudio.playWave();
      this.cameras.main.shake(120, .0012);
      if (this.elapsed >= 120) this.nextSahur = this.elapsed;
    } else if (!wave && this.wasWave) showWaveNotice(false);
    if (wave && this.elapsed >= 120) {
      while (this.elapsed >= this.nextSahur) { this.spawnSahur(); this.nextSahur += 5; }
    }
    this.wasWave = wave;
    this.spawnTimer += dt;
    const interval = wave ? .125 : .25;
    while (this.spawnTimer >= interval) { this.spawnTimer -= interval; this.spawnEnemy(); }
    this.orbSpawnTimer += dt;
    while (this.orbSpawnTimer >= 1) { this.orbSpawnTimer -= 1; this.spawnNaturalOrb(); }
    this.updateEnemies(dt);
    this.bestiary.discoverVisible(this.enemies, this.cameras.main.worldView);
    this.drawHealthBar();
    if (this.gameOver) { updateHud(this); return; }
    this.attack();
    window.MemeGame.updateTakeL(this);
    window.MemeGame.updateKkang(this, dt);
    window.MemeGame.updateHangang(this);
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
    this.enemies.push({ kind, sprite, health: enemyHealth(this.levels, this.traits, this.elapsed), dead: false });
  }

  spawnSahur() {
    const angle = Math.random() * Math.PI * 2;
    const dx = Math.cos(angle), dy = Math.sin(angle);
    const distance = Math.min((this.cameras.main.width / 4) / (Math.abs(dx) || .00001), 360 / (Math.abs(dy) || .00001)) + 52;
    const sprite = this.add.image(this.player.x + dx * distance, this.player.y + dy * distance, 'sahur-01').setDepth(2);
    sprite.setDisplaySize(68.4, 68.4 * sprite.height / sprite.width);
    this.enemies.push({ kind: 'sahur', sprite, health: 20, dead: false, directionX: -dx, directionY: -dy, spawnedAt: this.elapsed });
  }

  updateEnemies(dt) {
    const frame = Math.floor(this.elapsed) % 2 ? '02' : '01';
    for (const enemy of this.enemies) {
      const sprite = enemy.sprite;
      const dx = this.player.x - sprite.x, dy = this.player.y - sprite.y;
      const distance = Math.hypot(dx, dy) || 1;
      if (this.elapsed < (enemy.hangangStunUntil || 0)) {
        sprite.setTint(0x91d9ff);
      } else if (enemy.knockback) {
        sprite.clearTint();
        const push = enemy.knockback;
        push.age = Math.min(push.duration, push.age + dt);
        const progress = 1 - Math.pow(1 - push.age / push.duration, 2);
        sprite.x = push.startX + (push.targetX - push.startX) * progress;
        sprite.y = push.startY + (push.targetY - push.startY) * progress;
        if (push.age >= push.duration) enemy.knockback = null;
      } else if (this.elapsed >= (enemy.staggerUntil || 0)) {
        sprite.clearTint();
        if (enemy.kind === 'sahur') {
          sprite.x += enemy.directionX * 150 * dt; sprite.y += enemy.directionY * 150 * dt;
        } else { sprite.x += dx / distance * 42 * dt; sprite.y += dy / distance * 42 * dt; }
      } else sprite.clearTint();
      const hitProgress = Math.max(0, (enemy.hitUntil || 0) - this.elapsed) / .12;
      const textureFrame = enemy.kind === 'bombardiro' ? '01' : frame;
      sprite.setTexture(`${enemy.kind}-${textureFrame}${hitProgress > 0 ? '-hit' : ''}`);
      sprite.setDisplaySize(68.4 * (1 + .14 * hitProgress), 68.4 * sprite.height / sprite.width * (1 - .14 * hitProgress)).setFlipX(enemy.kind === 'sahur' ? enemy.directionX < 0 : dx < 0);
      if (Math.hypot(this.player.x - sprite.x, this.player.y - sprite.y) < 33 && this.invulnerable <= 0) {
        this.health -= 20 + .1 * Math.min(this.elapsed, 300);
        this.invulnerable = 1;
        if (this.health <= 0) { this.gameOver = true; this.bestiary.recordTime(this.elapsed); showGameOver(this.elapsed); return; }
      }
      if (enemy.kind === 'sahur' && this.elapsed - enemy.spawnedAt > 15 && (sprite.x < this.cameras.main.worldView.x - 100 || sprite.x > this.cameras.main.worldView.right + 100 || sprite.y < this.cameras.main.worldView.y - 100 || sprite.y > this.cameras.main.worldView.bottom + 100)) { enemy.dead = true; sprite.destroy(); }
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
    this.playHitSound();
    enemy.health -= enemy.kind === 'sahur' ? 1 : amount;
    const defeated = enemy.health <= 0;
    enemy.hitUntil = this.elapsed + .12;
    if (!defeated && this.elapsed >= (enemy.nextStagger || 0)) {
      enemy.staggerUntil = this.elapsed + .07;
      enemy.nextStagger = this.elapsed + .25;
    }
    if (defeated || this.elapsed >= (enemy.nextImpact || 0)) {
      enemy.nextImpact = this.elapsed + .09;
      this.showImpact(enemy.sprite.x, enemy.sprite.y, defeated);
    }
    if (enemy.health <= 0) {
      enemy.dead = true;
      if (Math.random() < .3) this.dropXp(enemy.sprite.x, enemy.sprite.y);
      enemy.sprite.destroy();
    }
  }

  showImpact(x, y, defeated) {
    if (this.impactCount >= 32) return;
    const spark = this.add.graphics().setPosition(x, y).setDepth(5);
    spark.lineStyle(defeated ? 2.5 : 2, defeated ? 0xffe7a1 : 0xffffff, .95);
    const inner = defeated ? 11 : 10, outer = defeated ? 25 : 19;
    for (let i = 0; i < 4; i++) {
      const angle = Math.PI / 4 + i * Math.PI / 2;
      spark.lineBetween(Math.cos(angle) * inner, Math.sin(angle) * inner, Math.cos(angle) * outer, Math.sin(angle) * outer);
    }
    if (defeated) spark.strokeCircle(0, 0, 14);
    this.effects.push({ kind: 'impact', sprite: spark, age: 0, duration: defeated ? .22 : .15 });
    this.impactCount++;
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
      const count = stats('sweet', this.levels.sweet, this.traits.sweet).count;
      this.sweetBurst = { remaining: count, total: count, index: 0, next: this.elapsed, trait: this.traits.sweet };
    }
    if (this.sweetBurst) {
      const burst = this.sweetBurst;
      while (burst.remaining && this.elapsed >= burst.next) {
        const offsets = [0, -Math.PI / 18, Math.PI / 18];
        const angle = this.lastDirection + offsets[burst.index % 3];
        const progress = burst.index / Math.max(1, burst.total - 1);
        if (burst.trait === 'pyromaniac') {
          this.makeSweet(angle - Math.PI * 35 / 180, burst.index, burst.trait, progress, true, true);
          this.makeSweet(angle + Math.PI * 35 / 180, burst.index, burst.trait, progress, true, true);
        }
        if (burst.trait === 'cerberus') {
          this.makeSweet(angle - Math.PI / 9, burst.index, burst.trait, progress, false, true);
          this.makeSweet(angle + Math.PI / 9, burst.index, burst.trait, progress, false, true);
        }
        this.makeSweet(angle, burst.index, burst.trait, progress);
        burst.index++; burst.remaining--; burst.next += .1;
      }
      if (!burst.remaining) { this.sweetBurst = null; this.cooldowns.sweet = this.elapsed + stats('sweet', this.levels.sweet, burst.trait).cooldown; }
    }
    if (this.levels.tropicana && !this.tropicanaBurst && this.elapsed >= this.cooldowns.tropicana) {
      const s = stats('tropicana', this.levels.tropicana, this.traits.tropicana);
      this.cooldowns.tropicana = this.elapsed + s.cooldown;
      if (this.traits.tropicana === 'flare') {
        for (let i = 0; i < s.count; i++) this.makeProjectile('tropicana', Math.random() * Math.PI * 2, i, 'flare');
      } else this.tropicanaBurst = { remaining: s.count, index: 0, next: this.elapsed, trait: this.traits.tropicana };
    }
    if (this.tropicanaBurst) {
      const burst = this.tropicanaBurst;
      while (burst.remaining && this.elapsed >= burst.next) {
        const target = this.nearestEnemy();
        const angle = burst.index === 0 && target ? Math.atan2(target.enemy.sprite.y - this.player.y, target.enemy.sprite.x - this.player.x) : Math.random() * Math.PI * 2;
        this.makeProjectile('tropicana', angle, burst.index, burst.trait);
        burst.index++; burst.remaining--; burst.next += .075;
      }
      if (!burst.remaining) this.tropicanaBurst = null;
    }
    if (this.levels.shock && !this.shockBurst && this.elapsed >= this.cooldowns.shock) {
      const s = stats('shock', this.levels.shock, this.traits.shock);
      this.cooldowns.shock = this.elapsed + s.cooldown;
      if (this.traits.shock === 'superconductivity') this.shockBurst = { remaining: s.count, next: this.elapsed, damage: s.damage, index: 0 };
      else for (let i = 0; i < s.count; i++) this.lightning(Math.random() * Math.PI * 2, s.damage, { trait: this.traits.shock });
    }
    if (this.shockBurst) {
      const burst = this.shockBurst;
      while (burst.remaining && this.elapsed >= burst.next) {
        const targets = this.enemies.filter((enemy) => !enemy.dead).sort((a, b) => Math.hypot(a.sprite.x - this.player.x, a.sprite.y - this.player.y) - Math.hypot(b.sprite.x - this.player.x, b.sprite.y - this.player.y));
        const target = targets.length ? targets[burst.index % targets.length] : null;
        const angle = target ? Math.atan2(target.sprite.y - this.player.y, target.sprite.x - this.player.x) : Math.random() * Math.PI * 2;
        this.lightning(angle, burst.damage, { trait: 'superconductivity' });
        burst.index++; burst.remaining--; burst.next += .1;
      }
      if (!burst.remaining) this.shockBurst = null;
    }
    this.enemies = this.enemies.filter((enemy) => !enemy.dead);
  }

  makeProjectile(kind, angle, index, trait) {
    const s = stats(kind, this.levels[kind], trait);
    const sweet = kind === 'sweet';
    const key = sweet ? `sweet-${index % 2 ? '02' : '01'}` : 'tropicana';
    const size = sweet ? 37 * s.size : (20 + Math.random() * 18) * (trait === 'spark' ? 1.25 : 1);
    const sprite = this.add.image(this.player.x, this.player.y, key, 'drop').setDepth(3);
    sprite.setDisplaySize(size, size * sprite.height / sprite.width);
    if (sweet) sprite.setRotation(angle);
    this.projectiles.push({ sprite, kind, angle, trait, age: 0, duration: sweet ? 1.35 : 1.8 * (trait === 'spark' ? 2.5 : 1), speed: (sweet ? 235 : 200 + Math.random() * 80) * (trait === 'charged' ? 1.35 : 1), damage: s.damage, hits: new Set(), hitTimes: new Map(), returning: false, done: false });
  }

  makeSweet(angle, index, trait, progress = 0, extra = false, side = false) {
    const s = stats('sweet', this.levels.sweet, trait);
    const growth = trait === 'flame_strike' ? 1 + .5 * progress : 1;
    const width = 117.6 * s.size * growth * (trait === 'cerberus' ? 1.2 : 1) * (extra ? .5 : 1);
    const height = 120 * s.size * growth * (trait === 'cerberus' ? .67 : 1) * (extra ? .5 : 1);
    const sprite = this.add.image(this.player.x, this.player.y, `sweet-${index % 2 ? '02' : '01'}`, 'drop').setDisplaySize(width, height).setRotation(angle + Math.PI / 6).setDepth(side ? 2.9 : 3);
    const offset = extra ? 117.6 * s.size * (.2 + Math.random() * .3) : width / 2;
    this.effects.push({ kind: 'sweet', sprite, angle, offset, age: 0, duration: .2, damage: s.damage * (trait === 'flame_strike' ? 1 + 3 * progress : 1), hits: new Set() });
  }

  updateProjectiles(dt) {
    for (const projectile of this.projectiles) {
      projectile.age += dt;
      if (projectile.returning) {
        const dx = this.player.x - projectile.sprite.x, dy = this.player.y - projectile.sprite.y;
        const distance = Math.hypot(dx, dy);
        const step = Math.min(distance, projectile.speed * dt);
        if (distance > 0) { projectile.sprite.x += dx / distance * step; projectile.sprite.y += dy / distance * step; }
        if (distance <= step) projectile.done = true;
      } else {
        const factor = projectile.kind === 'tropicana' ? Math.max(0, 1 - projectile.age / projectile.duration) : 1;
        projectile.sprite.x += Math.cos(projectile.angle) * projectile.speed * factor * dt;
        projectile.sprite.y += Math.sin(projectile.angle) * projectile.speed * factor * dt;
      }
      for (const enemy of this.enemies) {
        if (enemy.dead) continue;
        if (projectile.trait === 'spark' ? projectile.age < (projectile.hitTimes.get(enemy) || 0) : projectile.hits.has(enemy)) continue;
        if (Math.hypot(enemy.sprite.x - projectile.sprite.x, enemy.sprite.y - projectile.sprite.y) < 28 + projectile.sprite.displayWidth / 3) {
          projectile.hits.add(enemy);
          if (projectile.trait === 'spark') projectile.hitTimes.set(enemy, projectile.age + .3);
          this.damage(enemy, projectile.damage);
        }
      }
      if (!projectile.returning && projectile.age >= projectile.duration) {
        if (projectile.trait === 'charged') { projectile.returning = true; projectile.hits.clear(); }
        else {
          if (projectile.trait === 'flare') this.explosion(projectile.sprite.x, projectile.sprite.y, projectile.damage * 2, 55, 0xaee65a);
          projectile.done = true;
        }
      }
      if (projectile.done) projectile.sprite.destroy();
    }
    this.projectiles = this.projectiles.filter((item) => !item.done);
    this.enemies = this.enemies.filter((enemy) => !enemy.dead);
  }

  lightning(angle, damage, options = {}) {
    const dx = Math.cos(angle), dy = Math.sin(angle);
    const origin = options.origin || this.player;
    // 끝의 투명 여백과 발사 후 카메라 이동을 고려해 화면 밖까지 연장한다.
    const length = options.length || Math.min((this.cameras.main.width / 4) / (Math.abs(dx) || .00001), 360 / (Math.abs(dy) || .00001)) / .7;
    const thickness = options.trait === 'superconductivity' ? 110 : 55;
    const bolt = this.add.image(origin.x, origin.y, 'bolt').setOrigin(0, .5).setDisplaySize(length, thickness).setRotation(angle).setDepth(3);
    bolt.setCrop(0, 0, 1, bolt.height);
    const nx = -dy, ny = dx;
    const side = dx * nx > 0 ? -1 : 1;
    const portraitWidth = 76 * 1.3 * 1.3, portraitHeight = 42 * 1.3 * 1.3;
    const clearance = thickness / 2 - 16.5 + (Math.abs(nx) * portraitWidth + Math.abs(ny) * portraitHeight) / 2;
    const portrait = options.origin ? null : this.add.image(origin.x + dx * 45 + nx * clearance * side, origin.y + dy * 45 + ny * clearance * side, 'outline-bright').setDisplaySize(portraitWidth, portraitHeight).setDepth(5);
    const blast = options.trait === 'high_voltage' ? { x: origin.x + dx * length * .6, y: origin.y + dy * length * .6, damage } : null;
    this.effects.push({ kind: 'bolt', sprite: bolt, portrait, blast, age: 0, duration: .4 });
    let first = null;
    for (const enemy of this.enemies) {
      if (enemy.dead || enemy === options.sourceEnemy) continue;
      const x = enemy.sprite.x - origin.x, y = enemy.sprite.y - origin.y;
      const along = x * dx + y * dy, across = Math.abs(x * -dy + y * dx);
      if (along >= 0 && along <= length && across <= thickness / 2 - 1.5) {
        if (!first || along < first.along) first = { enemy, along, x: enemy.sprite.x, y: enemy.sprite.y };
        this.damage(enemy, damage);
      }
    }
    const chains = options.chains === undefined ? (options.trait === 'chain' ? 1 + Math.floor(Math.random() * 3) : 0) : options.chains;
    if (chains > 0 && first) this.lightning(Math.random() * Math.PI * 2, damage, { trait: 'chain', origin: { x: first.x, y: first.y }, sourceEnemy: first.enemy, length: length * .45, chains: chains - 1 });
  }

  explosion(x, y, damage, radius, color) {
    const burst = this.add.graphics().setPosition(x, y).setDepth(3);
    burst.lineStyle(3, color, .9).strokeCircle(0, 0, radius * .8);
    this.effects.push({ kind: 'blast', sprite: burst, age: 0, duration: .25 });
    for (const enemy of this.enemies) {
      if (!enemy.dead && Math.hypot(enemy.sprite.x - x, enemy.sprite.y - y) <= radius) this.damage(enemy, damage);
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
            effect.hits.add(enemy);
            this.damage(enemy, 500);
            if (!enemy.dead) {
              const distance = Math.hypot(dx, dy);
              const direction = distance ? Math.atan2(dy, dx) : swingAngle;
              const pushDistance = Math.max(0, 105 - distance);
              enemy.knockback = { startX: enemy.sprite.x, startY: enemy.sprite.y, targetX: enemy.sprite.x + Math.cos(direction) * pushDistance, targetY: enemy.sprite.y + Math.sin(direction) * pushDistance, age: 0, duration: .2 };
            }
          }
        }
        if (effect.age > .12) effect.sprite.setTexture('fan-02', 'fan').setOrigin(.5, .5).setDisplaySize(119.6, 91);
      } else if (effect.kind === 'sweet') {
        const offset = effect.offset;
        effect.sprite.x = this.player.x + Math.cos(effect.angle) * offset;
        effect.sprite.y = this.player.y + Math.sin(effect.angle) * offset;
        for (const enemy of this.enemies) {
          if (!enemy.dead && !effect.hits.has(enemy) && Math.hypot(enemy.sprite.x - effect.sprite.x, enemy.sprite.y - effect.sprite.y) < effect.sprite.displayWidth / 2 + 25) {
            effect.hits.add(enemy); this.damage(enemy, effect.damage);
          }
        }
      } else if (effect.kind === 'bolt') {
        effect.sprite.setCrop(0, 0, effect.sprite.width * Math.min(1, effect.age / .2), effect.sprite.height);
        if (effect.blast && effect.age >= effect.duration) this.explosion(effect.blast.x, effect.blast.y, effect.blast.damage, 75, 0xffffff);
      } else if (effect.kind === 'impact' || effect.kind === 'blast') {
        const progress = Math.min(1, effect.age / effect.duration);
        effect.sprite.setScale(1 + progress * .45).setAlpha(1 - progress);
      }
      if (effect.age >= effect.duration) { effect.sprite.destroy(); if (effect.portrait) effect.portrait.destroy(); if (effect.kind === 'impact') this.impactCount--; }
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
      const available = Object.keys(MEMES).some((id) => this.levels[id] < 7 && (!full || this.levels[id] > 0));
      if (!available) { this.maxed = true; this.experience = this.required; return; }
      this.level++; this.choosing = true;
      this.pointerOrigin = null; this.pointerVector = { x: 0, y: 0 };
      showChoices(this.level, this.levels, (id) => {
        this.gameAudio.playChoice(id);
        this.experience = 0; this.required += 10; this.levels[id]++; renderSlots(this.levels);
        if (this.levels[id] === 7) showTraits(id, (trait) => { this.traits[id] = trait; this.choosing = false; });
        else this.choosing = false;
      });
    }
    if (this.pendingXp <= .000001) { this.pendingXp = 0; this.xpRate = 200; }
  }

}

window.MemeGame.MemeBattle = MemeBattle;
})();
