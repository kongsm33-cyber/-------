const canvas = document.querySelector('#preview');
const context = canvas.getContext('2d');
const player = { x: canvas.width / 2, y: canvas.height / 2 };

function loadImage(path) {
  const image = new Image();
  image.src = path;
  return image;
}

const ghost = loadImage('assets/images/player/player-ghost-idle-01.png');
const droplet = loadImage('assets/images/attacks/tropicana-projectile-02.png');
const enemyImage = loadImage('assets/images/enemies/normal/tralalero-walk-01.png');
const enemies = [
  { x: 285, y: 205 },
  { x: 85, y: 405 },
  { x: 330, y: 455 },
];

// 발사 간격과 이동 속도, 크기 범위는 미리보기용이다.
const interval = 2600;
const lifetime = 1.8;
let lastBurst = -Infinity;
let droplets = [];

function nearestEnemy() {
  return enemies.reduce((nearest, enemy) =>
    Math.hypot(enemy.x - player.x, enemy.y - player.y) <
    Math.hypot(nearest.x - player.x, nearest.y - player.y) ? enemy : nearest);
}

function fire(time) {
  const target = nearestEnemy();
  droplets = Array.from({ length: 5 }, (_, index) => ({
    angle: index === 0 ? Math.atan2(target.y - player.y, target.x - player.x) : Math.random() * Math.PI * 2,
    size: 25 + Math.random() * 22,
    speed: 200 + Math.random() * 80,
    start: time + index * 75,
  }));
}

function draw(time) {
  context.clearRect(0, 0, canvas.width, canvas.height);
  if (time - lastBurst >= interval) {
    lastBurst = time;
    fire(time);
  }

  const target = nearestEnemy();
  for (const enemy of enemies) {
    if (enemy === target) {
      context.beginPath();
      context.arc(enemy.x, enemy.y, 33, 0, Math.PI * 2);
      context.strokeStyle = '#f6e7a6';
      context.lineWidth = 2;
      context.stroke();
    }
    if (enemyImage.complete && enemyImage.naturalWidth) {
      context.save();
      context.translate(enemy.x, enemy.y);
      if (enemy.x > player.x) context.scale(-1, 1);
      context.drawImage(enemyImage, -32, -32, 64, 64);
      context.restore();
    }
  }

  if (droplet.complete && droplet.naturalWidth) {
    for (const drop of droplets) {
      const age = (time - drop.start) / 1000;
      if (age < 0 || age >= lifetime) continue;

      // 처음 속도에서 0까지 일정하게 줄어드는 이동 거리다.
      const distance = drop.speed * (age - age * age / (2 * lifetime));
      const x = player.x + Math.cos(drop.angle) * distance;
      const y = player.y + Math.sin(drop.angle) * distance;
      context.save();
      context.globalAlpha = Math.min(1, (lifetime - age) / 0.25);
      context.drawImage(droplet, 430, 180, 680, 680,
        x - drop.size / 2, y - drop.size / 2, drop.size, drop.size);
      context.restore();
    }
  }

  if (ghost.complete && ghost.naturalWidth) {
    context.drawImage(ghost, 100, 530, 670, 680, player.x - 45, player.y - 46, 90, 92);
  }

  requestAnimationFrame(draw);
}

let dragging = null;
canvas.addEventListener('pointerdown', (event) => {
  const rect = canvas.getBoundingClientRect();
  const x = (event.clientX - rect.left) * canvas.width / rect.width;
  const y = (event.clientY - rect.top) * canvas.height / rect.height;
  dragging = enemies.find((enemy) => Math.hypot(enemy.x - x, enemy.y - y) < 36) || null;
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
