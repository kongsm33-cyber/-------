(function () {
function updateKkang(scene, dt) {
  if (!scene.levels.kkang) return;
  const trait = scene.traits.kkang;
  const s = window.MemeGame.stats('kkang', scene.levels.kkang, trait);
  const speed = trait === 'antigravity' ? 2 - Math.cos(scene.elapsed * Math.PI / 4) : trait === 'will_o_wisp' ? 1.33 : trait === 'fusion' ? .5 : 1;
  scene.kkangAngle += Math.PI / 2 * 1.3 * speed * dt;
  while (scene.kkangOrbits.length < s.count) {
    const i = scene.kkangOrbits.length;
    const sprite = scene.add.image(0, 0, `kkang-0${i % 3 + 1}`).setDepth(3);
    scene.kkangOrbits.push({ sprite, touching: new Set(), hitTimes: new Map() });
  }
  while (scene.kkangOrbits.length > s.count) scene.kkangOrbits.pop().sprite.destroy();
  const live = new Set(scene.enemies.filter((enemy) => !enemy.dead));
  for (let i = 0; i < s.count; i++) {
    const orbit = scene.kkangOrbits[i];
    const split = trait === 'will_o_wisp';
    const perRing = split ? s.count / 2 : s.count;
    const ring = split && i >= perRing ? 1 : 0;
    const angle = (ring ? -scene.kkangAngle : scene.kkangAngle) + Math.PI * 2 * (i % perRing) / perRing;
    const radius = split && ring ? 160 : 110;
    const size = 48 * s.size;
    orbit.sprite.setDisplaySize(size, size).setPosition(scene.player.x + Math.cos(angle) * radius, scene.player.y + Math.sin(angle) * radius).setRotation(scene.elapsed * Math.PI / 3);
    for (const enemy of orbit.touching) if (!live.has(enemy)) orbit.touching.delete(enemy);
    for (const enemy of orbit.hitTimes.keys()) if (!live.has(enemy)) orbit.hitTimes.delete(enemy);
    for (const enemy of scene.enemies) {
      if (enemy.dead) continue;
      const touching = Math.hypot(enemy.sprite.x - orbit.sprite.x, enemy.sprite.y - orbit.sprite.y) < size / 2 + 25;
      if (!touching) { orbit.touching.delete(enemy); orbit.hitTimes.delete(enemy); continue; }
      if (trait === 'fusion') {
        if (scene.elapsed < (orbit.hitTimes.get(enemy) || 0)) continue;
        orbit.hitTimes.set(enemy, scene.elapsed + .3);
      } else {
        if (orbit.touching.has(enemy)) continue;
        orbit.touching.add(enemy);
      }
      scene.damage(enemy, s.damage);
    }
  }
}
window.MemeGame.updateKkang = updateKkang;
})();
