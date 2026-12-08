const canvas = document.querySelector('#preview');
const context = canvas.getContext('2d');
const player = { x: canvas.width / 2, y: canvas.height / 2 };

function loadImage(path) {
  const image = new Image();
  image.src = path;
  return image;
}

const ghost = loadImage('assets/images/player/player-ghost-idle-01.png');
const bolt = loadImage('assets/images/attacks/jjirijjiri-bolt-01.png');
const outline = loadImage('assets/images/attacks/jjirijjiri-outline-01.png');

// 미리보기용 간격과 표시 시간으로, 게임 능력치는 아직 정하지 않았다.
const interval = 1300;
const duration = 550;
const revealDuration = 200;
let lastShot = -interval;
let angle = 0;
let clearOutline;

function makeClearOutline() {
  const width = 140;
  const height = width * outline.naturalHeight / outline.naturalWidth;
  const sprite = document.createElement('canvas');
  sprite.width = width + 4;
  sprite.height = Math.ceil(height) + 4;
  const spriteContext = sprite.getContext('2d');

  // 얇은 선도 균일하게 보이도록 투명도를 쌓고 주변 픽셀까지 채운다.
  for (const dx of [-0.5, 0, 0.5]) {
    for (const dy of [-0.5, 0, 0.5]) {
      for (let i = 0; i < 5; i++) {
        spriteContext.drawImage(outline, 2 + dx, 2 + dy, width, height);
      }
    }
  }
  return sprite;
}

function distanceToEdge(angle) {
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  const horizontal = dx > 0 ? (canvas.width - player.x) / dx : dx < 0 ? -player.x / dx : Infinity;
  const vertical = dy > 0 ? (canvas.height - player.y) / dy : dy < 0 ? -player.y / dy : Infinity;
  return Math.min(horizontal, vertical);
}

function draw(time) {
  context.clearRect(0, 0, canvas.width, canvas.height);
  if (time - lastShot >= interval) {
    angle = Math.random() * Math.PI * 2;
    lastShot = time;
  }

  if (time - lastShot < duration) {
    // 이미지 끝의 투명 여백까지 화면 밖으로 보내 번개가 경계에 닿게 한다.
    const boltLength = distanceToEdge(angle) / 0.96;
    const progress = Math.min(1, (time - lastShot) / revealDuration);
    if (bolt.complete && bolt.naturalWidth && progress > 0) {
      const height = 85;
      context.save();
      context.translate(player.x, player.y);
      context.rotate(angle);
      context.drawImage(bolt, 0, 0, bolt.naturalWidth * progress, bolt.naturalHeight,
        0, -height / 2, boltLength * progress, height);
      context.restore();
    }

    if (outline.complete && outline.naturalWidth) {
      if (!clearOutline) clearOutline = makeClearOutline();
      const width = clearOutline.width;
      const height = clearOutline.height;
      const dx = Math.cos(angle);
      const dy = Math.sin(angle);
      const nx = -dy;
      const ny = dx;
      // 번개 이미지의 투명 여백을 제외한 빛의 폭에 작은 간격을 둔다.
      const clearance = 13 + 2 + (Math.abs(nx) * width + Math.abs(ny) * height) / 2;
      const side = dx * nx > 0 ? -1 : 1;
      const x = player.x + dx * 72 + nx * clearance * side;
      const y = player.y + dy * 72 + ny * clearance * side;
      context.drawImage(clearOutline, x - width / 2, y - height / 2);
    }
  }

  if (ghost.complete && ghost.naturalWidth) {
    context.drawImage(ghost, 100, 530, 670, 680, player.x - 45, player.y - 46, 90, 92);
  }

  requestAnimationFrame(draw);
}

requestAnimationFrame(draw);
