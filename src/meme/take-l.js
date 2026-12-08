(function () {
function strike(scene, event) {
  const { x, y, damage, radius, outer, portrait, visualScale = 1 } = event;
  if (portrait) {
    const top = Math.min(y - 100, scene.cameras.main.worldView.y);
    const bolt = scene.add.image(x, top, 'bolt').setOrigin(0, .5).setDisplaySize(y - top, 38 * visualScale).setRotation(Math.PI / 2).setTint(0x499cff).setDepth(5);
    const person = scene.add.image(x, y, 'take-l').setDisplaySize(104 * visualScale, 104 * visualScale).setDepth(6);
    scene.effects.push({ kind: 'take-l-bolt', sprite: bolt, portrait: person, age: 0, duration: .25 });
  }
  const flash = scene.add.graphics().setPosition(x, y).setDepth(4);
  flash.lineStyle(3, 0x52b8ff, .9).strokeCircle(0, 0, radius);
  scene.effects.push({ kind: 'blast', sprite: flash, age: 0, duration: .2 });
  for (const enemy of scene.enemies) {
    if (enemy.dead) continue;
    const distance = Math.hypot(enemy.sprite.x - x, enemy.sprite.y - y);
    if (distance <= radius) scene.damage(enemy, damage);
    else if (outer && distance <= outer) scene.damage(enemy, damage * .5);
  }
}

function updateTakeL(scene) {
  if (scene.levels.take_l && scene.elapsed >= scene.cooldowns.take_l) {
    const targets = scene.enemies.filter((enemy) => !enemy.dead && Math.hypot(enemy.sprite.x - scene.player.x, enemy.sprite.y - scene.player.y) <= 360).sort((a, b) => Math.hypot(a.sprite.x - scene.player.x, a.sprite.y - scene.player.y) - Math.hypot(b.sprite.x - scene.player.x, b.sprite.y - scene.player.y));
    if (targets.length) {
      const trait = scene.traits.take_l;
      const s = window.MemeGame.stats('take_l', scene.levels.take_l, trait);
      scene.cooldowns.take_l = scene.elapsed + s.cooldown;
      for (let i = 0; i < s.count && i < targets.length; i++) {
        const target = targets[i].sprite;
        const angle = Math.random() * Math.PI * 2, distance = Math.random() * 220;
        const x = trait === 'lightning_burst' ? scene.player.x + Math.cos(angle) * distance : target.x;
        const y = trait === 'lightning_burst' ? scene.player.y + Math.sin(angle) * distance : target.y;
        const radius = trait === 'judgment' ? 30 * s.size : 30;
        scene.takeLStrikes.push({ at: scene.elapsed + (trait === 'lightning_burst' ? i * .12 : 0), x, y, damage: s.damage, radius, outer: trait === 'judgment' ? radius * 1.5 : 0, portrait: true, visualScale: trait === 'judgment' ? s.size : 1 });
        if (trait === 'thunderstorm') {
          const extra = 1 + Math.floor(Math.random() * 3);
          for (let n = 1; n <= extra; n++) scene.takeLStrikes.push({ at: scene.elapsed + n * .18, x, y, damage: s.damage, radius, portrait: true });
        }
        if (trait === 'lightning_burst') for (let n = 1; n <= 2; n++) scene.takeLStrikes.push({ at: scene.elapsed + i * .12 + n * .15, x, y, damage: s.damage, radius: radius * (1 + n * .5), portrait: false });
      }
    }
  }
  const remaining = [];
  for (const event of scene.takeLStrikes) {
    if (event.at <= scene.elapsed) strike(scene, event);
    else remaining.push(event);
  }
  scene.takeLStrikes = remaining;
}
window.MemeGame.updateTakeL = updateTakeL;
})();
