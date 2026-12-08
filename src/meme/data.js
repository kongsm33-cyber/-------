(function () {
const MEMES = {
  sweet: { name: '호박고구마', image: 'assets/images/attacks/hobak-goguma-projectile-01.png', intro: '진행 방향으로 호박고구마를 연속 발사해요.' },
  shock: { name: '찌리찌리', image: 'assets/images/attacks/jjirijjiri-outline-01.png', intro: '무작위 방향으로 번개를 내보내요.' },
  tropicana: { name: '트로피카나', image: 'assets/images/attacks/tropicana-projectile-02.png', intro: '초록색 음료 방울을 발사해요.' },
};

// 최초 수치와 일부 타이밍은 참고 자료 및 미리보기 기반의 임시값이다.
function stats(id, level) {
  if (!level) return null;
  if (id === 'sweet') return { damage: 500 * (1 + (level >= 3 ? .5 : 0) + (level >= 6 ? .5 : 0)), count: 15 + (level >= 2 ? 6 : 0) + (level >= 5 ? 6 : 0), size: level >= 4 ? 1.2 : 1, cooldown: 4 };
  if (id === 'shock') return { damage: 500 * (1 + .2 * (level - 1)), count: 2 + level - 1, cooldown: 2 };
  return { damage: 800 * (1 + .2 * (level - 1)), count: 5 + 2 * (level - 1), cooldown: 3.3 };
}

function upgradeText(id, next) {
  if (next === 1) return MEMES[id].intro;
  if (id === 'sweet') return ({ 2: '발사 개수 +6', 3: '피해량 +50%', 4: '크기 +20%', 5: '발사 개수 +6', 6: '피해량 +50%' })[next];
  return '피해량 +20%, 개수 +' + (id === 'shock' ? '1' : '2');
}

function enemyPool(seconds) {
  if (seconds < 30) return ['tralalero', 'bombardiro'];
  if (seconds < 60) return ['tralalero', 'bombardiro', 'lirili'];
  if (seconds < 180) return ['tralalero', 'bombardiro', 'lirili', 'brr'];
  if (seconds < 240) return ['bombardiro', 'lirili', 'brr', 'chimp'];
  if (seconds < 300) return ['lirili', 'brr', 'chimp', 'cappuccino'];
  return ['brr', 'chimp', 'cappuccino', 'vaca'];
}

function enemyHealth(levels) {
  return (1000 + Object.entries(levels).reduce((total, [id, level]) => {
    const s = stats(id, level);
    if (!s) return total;
    const duration = id === 'sweet' ? s.cooldown + (s.count - 1) * .1 : s.cooldown;
    return total + s.damage * (s.count || 1) / duration;
  }, 0)) * .6;
}

window.MemeGame = { MEMES, stats, upgradeText, enemyPool, enemyHealth };
})();
