(function () {
const MEMES = {
  sweet: { name: '호박고구마', image: 'assets/images/attacks/hobak-goguma-projectile-01.png', sound: 'assets/sound/선택지 효과음/호박고구마.mp3', intro: '진행 방향으로 호박고구마를 연속 발사해요.' },
  shock: { name: '찌리찌리', image: 'assets/images/attacks/jjirijjiri-outline-01.png', sound: 'assets/sound/선택지 효과음/찌리찌리.mp3', intro: '무작위 방향으로 번개를 내보내요.' },
  tropicana: { name: '트로피카나', image: 'assets/images/attacks/tropicana-projectile-02.png', sound: 'assets/sound/선택지 효과음/트로피카나.m4a', intro: '초록색 음료 방울을 발사해요.' },
  take_l: { name: 'L을 가져가', image: 'assets/images/attacks/l-lightning-outline-03.png', sound: 'assets/sound/선택지 효과음/L을 가져가.mp3', intro: '가까운 적에게 푸른 번개를 내려쳐요.' },
  kkang: { name: '깡', image: 'assets/images/attacks/kkang-orbit-01.png', sound: 'assets/sound/선택지 효과음/깡.m4a', intro: '주변을 회전하며 닿는 적을 공격해요.' },
  hangang: { name: '꽁꽁 얼어붙은 한강', image: 'assets/images/attacks/frozen-hangang-03.png', sound: 'assets/sound/선택지 효과음/꽁꽁 얼어붙은 한강.m4a', intro: '얼어붙은 한강이 주변 적에게 계속 피해를 줘요.' },
};
const TRAITS = {
  hangang: [
    { id: 'flood', name: '범람', description: '피해량 80%, 범위 30% 증가.' },
    { id: 'cold', name: '차가운 한강', description: '4번 피해를 줄 때마다 적을 기절시켜요. 피해 간격 10% 감소.' },
    { id: 'walking_cat', name: '고양이가 걸어다닙니다', description: '한강이 주기적으로 확장하며 한 번 피해를 줘요. 피해량 5배, 간격 3배.' },
  ],
  kkang: [
    { id: 'antigravity', name: '헌드레드 달러 빌', description: '회전 속도가 점점 최대 3배까지 빨라졌다가 원래대로 돌아가요.' },
    { id: 'will_o_wisp', name: '화려한 조명', description: '두 궤도로 나뉘어 반대 방향으로 돌아요. 개수 2배, 회전 속도 33% 증가, 크기 33% 감소.' },
    { id: 'fusion', name: '빅 깡', description: '하나로 합쳐져 0.3초마다 피해를 줘요. 기존 개수만큼 피해량과 크기가 증가하고 회전 속도는 50% 감소해요.' },
  ],
  take_l: [
    { id: 'thunderstorm', name: '크림 치즈 허니', description: '번개가 내려친 곳에 1~3회 추가로 내려쳐요. 쿨타임 25% 감소.' },
    { id: 'lightning_burst', name: '크리스 크로스', description: '무작위 지점에 번개가 떨어지고 폭발이 확장하며 3회 피해를 줘요. 피해량 80% 증가.' },
    { id: 'judgment', name: 'LIGHTNING', description: '번개가 하나로 합쳐져 피해량 5배, 개수당 범위 20% 증가. 주변에는 절반의 피해를 주고 쿨타임은 2배가 돼요.' },
  ],
  sweet: [
    { id: 'flame_strike', name: '호구마', description: '발사할수록 피해량 최대 4배, 크기 최대 1.5배. 개수 25% 증가.' },
    { id: 'pyromaniac', name: '마트 다녀오셨나봐요', description: '발사할 때마다 같은 피해의 작은 고구마 2개를 추가로 만들고 쿨타임 20% 감소.' },
    { id: 'cerberus', name: '호박고구마 호박고구마 호박고구마!!', description: '앞과 양옆에 발사. 피해량 30% 증가, 개수 33% 감소.' },
  ],
  shock: [
    { id: 'chain', name: '던질까 말까', description: '적에게 닿으면 1~3회 연쇄하고 피해량 50% 증가.' },
    { id: 'high_voltage', name: '오뚜기 발사', description: '번개가 사라질 때 폭발하며 크기 증가율이 피해량으로 전환.' },
    { id: 'superconductivity', name: '번개 따라', description: '주변 적에게 순차 발사. 피해량 3배, 크기 2배.' },
  ],
  tropicana: [
    { id: 'charged', name: '탄산수', description: '방울이 돌아오며 다시 공격. 개수와 속도 35% 증가.' },
    { id: 'spark', name: '스파클링', description: '0.3초마다 피해. 지속시간 2.5배, 크기 25% 증가, 피해량 25% 감소.' },
    { id: 'flare', name: '사과 톡톡톡', description: '사방으로 동시에 발사 후 2배 위력으로 폭발. 피해량 30% 증가.' },
  ],
};

// 최초 수치와 일부 타이밍은 참고 자료 및 미리보기 기반의 임시값이다.
function stats(id, level, trait) {
  if (!level) return null;
  level = Math.min(level, 6);
  let s;
  if (id === 'sweet') {
    s = { damage: 500 * (1 + (level >= 3 ? .5 : 0) + (level >= 6 ? .5 : 0)), count: 15 + (level >= 2 ? 6 : 0) + (level >= 5 ? 6 : 0), size: level >= 4 ? 1.2 : 1, cooldown: 4, dpsFactor: 1 };
    if (trait === 'flame_strike') { s.count = Math.round(s.count * 1.25); s.dpsFactor = 2.5; }
    if (trait === 'pyromaniac') { s.cooldown *= .8; s.dpsFactor = 3; }
    if (trait === 'cerberus') { s.count = Math.round(s.count * .67); s.damage *= 1.3; s.dpsFactor = 3; }
  } else if (id === 'shock') {
    s = { damage: 500 * (1 + .2 * (level - 1)), count: 2 + level - 1, cooldown: 2, dpsFactor: 1 };
    if (trait === 'chain') { s.damage *= 1.5; s.dpsFactor = 3; }
    if (trait === 'high_voltage') s.dpsFactor = 2;
    if (trait === 'superconductivity') s.damage *= 3;
  } else if (id === 'hangang') {
    s = { damage: 100 * (1 + (level >= 3 ? .5 : 0) + (level >= 6 ? .5 : 0)), count: 1, size: 1 + (level >= 2 ? .15 : 0) + (level >= 4 ? .15 : 0) + (level >= 5 ? .2 : 0), cooldown: .25, dpsFactor: 1 };
    if (trait === 'flood') { s.damage *= 1.8; s.size *= 1.3; }
    if (trait === 'cold') s.cooldown *= .9;
    if (trait === 'walking_cat') { s.damage *= 5; s.cooldown *= 3; }
  } else if (id === 'kkang') {
    s = { damage: 500 * (1 + .2 * (level - 1)), count: level + 1, size: 1, cooldown: 4 / 1.3, dpsFactor: 1 };
    if (trait === 'antigravity') s.dpsFactor = 2;
    if (trait === 'will_o_wisp') { s.count *= 2; s.size *= .67; s.dpsFactor = 1.33; }
    if (trait === 'fusion') { s.damage *= s.count; s.size *= s.count; s.count = 1; s.cooldown = .3; }
  } else if (id === 'take_l') {
    s = { damage: 1500 * (1 + .2 * (level - 1)), count: level, cooldown: 2, dpsFactor: 1 };
    if (trait === 'thunderstorm') { s.cooldown *= .75; s.dpsFactor = 3; }
    if (trait === 'lightning_burst') { s.damage *= 1.8; s.dpsFactor = 3; }
    if (trait === 'judgment') { s.damage *= 5; s.size = 1 + .2 * s.count; s.count = 1; s.cooldown *= 2; }
  } else {
    s = { damage: 800 * (1 + .2 * (level - 1)), count: 5 + 2 * (level - 1), cooldown: 3.3, dpsFactor: 1 };
    if (trait === 'charged') { s.count = Math.round(s.count * 1.35); s.dpsFactor = 2; }
    if (trait === 'spark') { s.damage *= .75; s.dpsFactor = 15; }
    if (trait === 'flare') { s.damage *= 1.3; s.dpsFactor = 3; }
  }
  return s;
}

function upgradeText(id, next) {
  if (next === 1) return MEMES[id].intro;
  if (next === 7) return '특성 습득';
  if (id === 'sweet') return ({ 2: '발사 개수 +6', 3: '피해량 +50%', 4: '크기 +20%', 5: '발사 개수 +6', 6: '피해량 +50%' })[next];
  if (id === 'hangang') return ({ 2: '크기 +15%', 3: '피해량 +50%', 4: '크기 +15%', 5: '크기 +20%', 6: '피해량 +50%' })[next];
  return '피해량 +20%, 개수 +' + (id === 'shock' || id === 'kkang' || id === 'take_l' ? '1' : '2');
}

function enemyPool(seconds) {
  if (seconds < 30) return ['tralalero', 'bombardiro'];
  if (seconds < 60) return ['tralalero', 'bombardiro', 'lirili'];
  if (seconds < 180) return ['tralalero', 'bombardiro', 'lirili', 'brr'];
  if (seconds < 240) return ['bombardiro', 'lirili', 'brr', 'chimp'];
  if (seconds < 300) return ['lirili', 'brr', 'chimp', 'cappuccino'];
  return ['brr', 'chimp', 'cappuccino', 'vaca'];
}

function enemyHealth(levels, traits = {}, elapsed = 0) {
  const weights = { sweet: .5, tropicana: .3, shock: 1, take_l: .5, kkang: .5, hangang: .5 };
  return (600 + Object.entries(levels).reduce((total, [id, level]) => {
    const s = stats(id, level, traits[id]);
    if (!s) return total;
    const duration = id === 'sweet' ? s.cooldown + (s.count - 1) * .1 : s.cooldown;
    return total + s.damage * (s.count || 1) * s.dpsFactor / duration * weights[id];
  }, 0)) * (1 + .001 * elapsed);
}

window.MemeGame = { MEMES, TRAITS, stats, upgradeText, enemyPool, enemyHealth };
})();
