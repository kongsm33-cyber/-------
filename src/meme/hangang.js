(function () {
function updateHangang(scene) {
  if (!scene.levels.hangang) return;
  const trait = scene.traits.hangang;
  const s = window.MemeGame.stats('hangang', scene.levels.hangang, trait);
  if (!scene.hangang) {
    scene.hangang = { sprite: scene.add.image(scene.player.x, scene.player.y, 'hangang').setDepth(0).setAlpha(.7), hits: new Map(), hitCounts: new Map(), pulseHits: new Set(), pulseStart: scene.elapsed, trait };
  }
  const zone = scene.hangang;
  if (zone.trait !== trait) { zone.trait = trait; zone.hits.clear(); zone.pulseHits.clear(); zone.pulseStart = scene.elapsed; }
  const alive = new Set(scene.enemies.filter((enemy) => !enemy.dead));
  for (const map of [zone.hits, zone.hitCounts]) for (const enemy of map.keys()) if (!alive.has(enemy)) map.delete(enemy);
  for (const enemy of zone.pulseHits) if (!alive.has(enemy)) zone.pulseHits.delete(enemy);
  let scale = 1;
  if (trait === 'walking_cat') {
    if (scene.elapsed - zone.pulseStart >= s.cooldown) { zone.pulseStart = scene.elapsed; zone.pulseHits.clear(); }
    scale = Math.min(1, (scene.elapsed - zone.pulseStart) / s.cooldown);
  }
  const radius = 120 * s.size * scale;
  zone.sprite.setPosition(scene.player.x, scene.player.y).setDisplaySize(radius * 2.8, radius * 2);
  zone.sprite.setVisible(radius > 0);
  for (const enemy of scene.enemies) {
    if (enemy.dead || Math.hypot(enemy.sprite.x - scene.player.x, enemy.sprite.y - scene.player.y) > radius) continue;
    if (trait === 'walking_cat') {
      if (zone.pulseHits.has(enemy)) continue;
      zone.pulseHits.add(enemy);
    } else {
      if (scene.elapsed < (zone.hits.get(enemy) || 0)) continue;
      zone.hits.set(enemy, scene.elapsed + s.cooldown);
    }
    scene.damage(enemy, s.damage);
    if (trait === 'cold' && !enemy.dead) {
      const count = (zone.hitCounts.get(enemy) || 0) + 1;
      zone.hitCounts.set(enemy, count);
      if (count % 4 === 0) { enemy.hangangStunUntil = Math.max(enemy.hangangStunUntil || 0, scene.elapsed + 1); enemy.knockback = null; }
    }
  }
}
window.MemeGame.updateHangang = updateHangang;
})();
