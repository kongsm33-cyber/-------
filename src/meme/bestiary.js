(function () {
const entries = [
  { id: 'tralalero', name: '트랄랄레로 트랄랄라', file: 'tralalero-new-walk-01.png', time: '0:00' },
  { id: 'bombardiro', name: '봄바르딜로 크로코딜로', file: 'bombardiro-flying-01.png', time: '0:00' },
  { id: 'lirili', name: '릴릴리 라릴라', file: 'lirili-larila-walk-01.png', time: '0:30' },
  { id: 'brr', name: '브르 브르 파타핌', file: 'brr-brr-patapim-walk-01.png', time: '1:00' },
  { id: 'chimp', name: '침판지니 바나니니', file: 'chimpanzini-bananini-v2-walk-01.png', time: '3:00' },
  { id: 'cappuccino', name: '카푸치노 아사시노', file: 'cappuccino-assassino-walk-01.png', time: '4:00' },
  { id: 'vaca', name: '라 바카 사투르노 사투르니타', file: 'la-vaca-saturno-saturnita-v5-walk-01.png', time: '5:00' },
  { id: 'sahur', name: '퉁퉁퉁 사후르', file: 'tung-tung-sahur-v2-walk-01.png', time: '???', special: true },
];
const storageKey = 'meme-game-enemies-seen';
const recordKey = 'meme-game-best-survival';

function createBestiary(scene) {
  const button = document.getElementById('bestiary-open');
  const panel = document.getElementById('bestiary');
  const closeButton = document.getElementById('bestiary-close');
  const grid = document.getElementById('bestiary-grid');
  const record = document.getElementById('bestiary-record');
  let seen = new Set();
  let bestTime = null;
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || '[]');
    if (Array.isArray(saved)) seen = new Set(saved.filter((id) => entries.some((entry) => entry.id === id)));
  } catch (_) { /* 저장소를 사용할 수 없으면 현재 게임 동안 기록한다. */ }
  try {
    const saved = localStorage.getItem(recordKey);
    if (saved !== null && Number.isFinite(Number(saved)) && Number(saved) >= 0) bestTime = Number(saved);
  } catch (_) { /* 저장소가 없으면 현재 게임의 기록만 유지한다. */ }

  function render() {
    const seconds = Math.floor(bestTime || 0);
    record.textContent = bestTime === null ? '최고 기록  —' : `최고 기록  ${Math.floor(seconds / 60)}분 ${String(seconds % 60).padStart(2, '0')}초`;
    grid.innerHTML = entries.map((entry) => {
      const found = seen.has(entry.id);
      return `<article class="bestiary-card${found ? ' is-found' : ' is-locked'}"><div class="bestiary-portrait"><img src="assets/images/enemies/${entry.special ? 'special' : 'normal'}/${entry.file}" alt="">${found ? '<span class="bestiary-found-mark" aria-hidden="true">✓</span>' : '<span class="bestiary-question" aria-hidden="true">?</span>'}</div><div class="bestiary-card-info"><h3>${found ? entry.name : entry.special ? 'hidden' : '???'}</h3><p>${found ? '발견 완료' : entry.time}</p></div></article>`;
    }).join('');
  }
  function open() {
    if (scene.choosing || scene.gameOver || !panel.hidden) return;
    scene.pointerOrigin = null;
    scene.pointerVector = { x: 0, y: 0 };
    render(); panel.hidden = false; closeButton.focus();
  }
  function close() { if (panel.hidden) return; panel.hidden = true; button.focus(); }
  function onKey(event) { if (event.key === 'Escape' && !panel.hidden) { event.preventDefault(); close(); } }
  button.addEventListener('click', open);
  closeButton.addEventListener('click', close);
  document.addEventListener('keydown', onKey);
  return {
    isOpen: () => !panel.hidden,
    recordTime(seconds) {
      if (bestTime !== null && seconds <= bestTime) return;
      bestTime = seconds;
      try { localStorage.setItem(recordKey, String(bestTime)); } catch (_) { /* 현재 게임의 기록은 유지한다. */ }
    },
    discoverVisible(enemies, view) {
      let changed = false;
      for (const enemy of enemies) {
        if (enemy.dead || seen.has(enemy.kind)) continue;
        const sprite = enemy.sprite;
        const w = sprite.displayWidth / 2, h = sprite.displayHeight / 2;
        if (sprite.x + w >= view.x && sprite.x - w <= view.right && sprite.y + h >= view.y && sprite.y - h <= view.bottom) { seen.add(enemy.kind); changed = true; }
      }
      if (changed) { try { localStorage.setItem(storageKey, JSON.stringify([...seen])); } catch (_) { /* 현재 게임의 기록은 유지한다. */ } }
    },
    destroy() { button.removeEventListener('click', open); closeButton.removeEventListener('click', close); document.removeEventListener('keydown', onKey); panel.hidden = true; },
  };
}
window.MemeGame.createBestiary = createBestiary;
})();
