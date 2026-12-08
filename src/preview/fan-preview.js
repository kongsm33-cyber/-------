const canvas = document.querySelector('#preview');
const context = canvas.getContext('2d');
const player = { x: 360, y: 300, width: 126 };
const swingAngle = 2 * Math.PI / 3;
const enemies = [
  { x: 475, y: 266 },
  { x: 174, y: 345 },
  { x: 408, y: 100 },
];

function loadImage(path) {
  const image = new Image();
  image.src = path;
  return image;
}

const ghostImage = loadImage('assets/images/player/player-ghost-idle-01.png');
const enemyImage = loadImage('assets/images/enemies/normal/tralalero-walk-01.png');
const fanImages = [
  loadImage('assets/images/attacks/fan-swing-01.png'),
  loadImage('assets/images/attacks/fan-swing-02.png'),
];

function nearestEnemy() {
  return enemies.reduce((nearest, enemy) => {
    const distance = Math.hypot(enemy.x - player.x, enemy.y - player.y);
    return !nearest || distance < nearest.distance ? { enemy, distance } : nearest;
  }, null).enemy;
}

function draw(time) {
  context.clearRect(0, 0, canvas.width, canvas.height);
  const target = nearestEnemy();
  const angle = Math.atan2(target.y - player.y, target.x - player.x);
  const phase = (time % 1400) / 1400;
  const attacking = phase < 0.42;

  if (attacking) {
    context.beginPath();
    context.moveTo(player.x, player.y);
    context.arc(player.x, player.y, player.width, angle - Math.PI / 3, angle + Math.PI / 3);
    context.closePath();
    context.fillStyle = 'rgba(93, 148, 214, 0.13)';
    context.fill();
  }

  if (ghostImage.complete && ghostImage.naturalWidth) {
    context.drawImage(ghostImage, 100, 530, 670, 680, player.x - 67, player.y - 68, 134, 136);
  }

  if (attacking) {
    const progress = phase / 0.42;
    const fan = fanImages[progress < 0.5 ? 0 : 1];
    if (fan.complete && fan.naturalWidth) {
      const offset = player.width * 0.18;
      const scale = player.width / 590;
      context.save();
      context.translate(player.x + Math.cos(angle) * offset, player.y + Math.sin(angle) * offset);
      context.rotate(angle + Math.PI / 2 + (progress - 0.5) * swingAngle);
      context.globalAlpha = 0.9;
      context.drawImage(fan, -740 * scale, -740 * scale, fan.naturalWidth * scale, fan.naturalHeight * scale);
      context.restore();
    }
  }

  for (const enemy of enemies) {
    if (enemy === target) {
      context.beginPath();
      context.arc(enemy.x, enemy.y, 42, 0, Math.PI * 2);
      context.strokeStyle = '#e29560';
      context.lineWidth = 2;
      context.stroke();
    }
    if (enemyImage.complete && enemyImage.naturalWidth) {
      context.save();
      context.translate(enemy.x, enemy.y);
      if (enemy.x > player.x) context.scale(-1, 1);
      context.drawImage(enemyImage, -43, -43, 86, 86);
      context.restore();
    }
  }

  requestAnimationFrame(draw);
}

let dragging = null;
canvas.addEventListener('pointerdown', (event) => {
  const rect = canvas.getBoundingClientRect();
  const x = (event.clientX - rect.left) * canvas.width / rect.width;
  const y = (event.clientY - rect.top) * canvas.height / rect.height;
  dragging = enemies.find((enemy) => Math.hypot(enemy.x - x, enemy.y - y) < 48) || null;
  if (dragging) canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener('pointermove', (event) => {
  if (!dragging) return;
  const rect = canvas.getBoundingClientRect();
  dragging.x = Math.max(0, Math.min(canvas.width, (event.clientX - rect.left) * canvas.width / rect.width));
  dragging.y = Math.max(0, Math.min(canvas.height, (event.clientY - rect.top) * canvas.height / rect.height));
});
canvas.addEventListener('pointerup', () => { dragging = null; });
canvas.addEventListener('pointercancel', () => { dragging = null; });

requestAnimationFrame(draw);
