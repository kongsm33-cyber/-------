(function () {
const { MEMES, TRAITS, upgradeText } = window.MemeGame;

const $ = (id) => document.getElementById(id);
const overlay = $('overlay');

function renderSlots(levels) {
  const selected = Object.entries(levels).filter(([, level]) => level > 0);
  $('meme-count').textContent = `${selected.length} / 4`;
  $('meme-slots').innerHTML = selected.map(([id, level]) =>
    `<div class="slot"><img src="${MEMES[id].image}" alt=""><div>${MEMES[id].name}<span>LV ${level}</span></div></div>`
  ).join('') + Array.from({ length: 4 - selected.length }, () => '<div class="slot empty-slot">빈 슬롯</div>').join('');
}

function updateHud(state) {
  $('experience-fill').style.width = `${Math.min(100, state.experience / state.required * 100)}%`;
  $('level').textContent = `LV ${state.level}`;
  const seconds = Math.floor(state.elapsed);
  $('clock').textContent = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
  $('wave-fill').style.width = `${(state.elapsed % 30) / 30 * 100}%`;
  $('wave-fill').classList.toggle('red', Math.floor(state.elapsed / 30) % 2 === 1);
  const active = state.elapsed >= 60 && state.elapsed % 60 < 30;
  const warning = !active && state.elapsed % 60 >= 57;
  const approaching = !active && state.elapsed % 60 >= 50;
  const group = document.querySelector('.wave-group');
  group.classList.toggle('is-approaching', approaching);
  group.classList.toggle('is-warning', warning);
  group.classList.toggle('is-active', active);
  $('wave-icon').textContent = active ? '☠' : '😴';
  $('wave-icon').setAttribute('aria-label', active ? '빅웨이브 진행 중' : warning ? '빅웨이브 곧 시작' : '웨이브 대기 중');
}

let waveNoticeTimer;
function showWaveNotice(active) {
  const notice = $('wave-notice');
  const flash = $('flash');
  clearTimeout(waveNoticeTimer);
  notice.className = 'wave-notice';
  void notice.offsetWidth;
  notice.querySelector('.wave-notice__text').textContent = active ? '빅웨이브' : '웨이브 돌파';
  notice.querySelector('.wave-notice__label').textContent = active ? 'WAVE APPROACHING' : 'WAVE CLEARED';
  notice.classList.add(active ? 'wave-notice--start' : 'wave-notice--clear');
  if (active) {
    flash.classList.add('active');
    setTimeout(() => flash.classList.remove('active'), 100);
  }
  waveNoticeTimer = setTimeout(() => { notice.className = 'wave-notice'; }, 1600);
}

function showChoices(level, levels, onChoose) {
  const full = Object.values(levels).filter((value) => value > 0).length >= 4;
  const ids = Object.keys(MEMES).filter((id) => levels[id] < 7 && (!full || levels[id] > 0));
  if (!ids.length) return false;
  overlay.hidden = false;
  overlay.innerHTML = `<p class="overlay-level">현재 레벨 : ${level}</p><h1>밈 선택</h1><div class="choices"></div>`;
  const list = overlay.querySelector('.choices');
  const timers = [];
  ids.sort(() => Math.random() - .5).slice(0, 4).forEach((id, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'choice';
    button.disabled = true;
    button.innerHTML = '<div class="choice-body"><div class="choice-title">밈을 고르는 중...</div></div>';
    list.append(button);
    const spin = setInterval(() => {
      const candidate = MEMES[ids[Math.floor(Math.random() * ids.length)]];
      button.innerHTML = `<img src="${candidate.image}" alt=""><div class="choice-body"><div class="choice-title">${candidate.name}</div><p>밈을 고르는 중...</p></div>`;
    }, 60);
    timers.push(spin);
    const reveal = setTimeout(() => {
      clearInterval(spin);
      if (overlay.hidden) return;
      const next = levels[id] + 1;
      button.innerHTML = `<img src="${MEMES[id].image}" alt=""><div class="choice-body"><div class="choice-title">${MEMES[id].name}<span>LV ${next}</span></div><p>${upgradeText(id, next)}</p></div>`;
      button.disabled = false;
      button.addEventListener('click', () => { timers.forEach(clearTimeout); timers.forEach(clearInterval); overlay.hidden = true; onChoose(id); }, { once: true });
    }, 500 + index * 200);
    timers.push(reveal);
  });
  return true;
}

function showTraits(id, onChoose) {
  overlay.hidden = false;
  overlay.innerHTML = `<p class="overlay-level">${MEMES[id].name} LV 7</p><h1>특성 선택</h1><div class="choices"></div>`;
  const list = overlay.querySelector('.choices');
  for (const trait of TRAITS[id]) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'choice';
    button.innerHTML = `<img src="${MEMES[id].image}" alt=""><div class="choice-body"><div class="choice-title">${trait.name}</div><p>${trait.description}</p></div>`;
    button.addEventListener('click', () => { overlay.hidden = true; onChoose(trait.id); }, { once: true });
    list.append(button);
  }
}

function showGameOver(seconds) {
  overlay.hidden = false;
  overlay.innerHTML = `<div class="result"><h1>다시 도전!</h1><p>${Math.floor(seconds / 60)}분 ${Math.floor(seconds % 60)}초 생존했어요.</p><button type="button">다시 시작</button></div>`;
  overlay.querySelector('button').addEventListener('click', () => location.reload());
}

Object.assign(window.MemeGame, { renderSlots, updateHud, showWaveNotice, showChoices, showTraits, showGameOver });
})();
