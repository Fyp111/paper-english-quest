// game.js — 纸境英语：题库、TTS 朗读、答题 HUD、庆祝联动
// scene.js 建好世界后调用 initGame(H, quests)；quests = [{ id, name, zh, x, z, handle }, ...]
import { Vector3 } from 'three';

const LEVELS = [
  {
    id: 'colors', name: 'Colors', zh: '颜色村',
    quests: [
      { type: 'look', swatch: '#c0392b', word: 'red', zh: '红色', options: ['red', 'blue', 'green', 'yellow'] },
      { type: 'look', swatch: '#e8b84b', word: 'yellow', zh: '黄色', options: ['yellow', 'red', 'white', 'brown'] },
      { type: 'listen', word: 'blue', zh: '蓝色', options: ['blue', 'black', 'green', 'purple'] },
      { type: 'listen', word: 'green', zh: '绿色', options: ['green', 'grey', 'red', 'orange'] },
    ],
  },
  {
    id: 'animals', name: 'Animals', zh: '动物场',
    quests: [
      { type: 'listen', word: 'duck', zh: '鸭子', options: ['duck', 'cat', 'fox', 'hen'] },
      { type: 'zh2en', word: '猫', speak: 'cat', options: ['cat', 'cow', 'dog', 'pig'] },
      { type: 'listen', word: 'fox', zh: '狐狸', options: ['fox', 'box', 'frog', 'fish'] },
      { type: 'zh2en', word: '母鸡', speak: 'hen', options: ['hen', 'horse', 'bear', 'bird'] },
    ],
  },
  {
    id: 'numbers', name: 'Numbers', zh: '数字阶',
    quests: [
      { type: 'look', dots: 2, word: 'two', zh: '二', options: ['two', 'three', 'five', 'ten'] },
      { type: 'listen', word: 'four', zh: '四', options: ['four', 'five', 'nine', 'one'] },
      { type: 'look', dots: 5, word: 'five', zh: '五', options: ['five', 'four', 'six', 'two'] },
      { type: 'listen', word: 'six', zh: '六', options: ['six', 'seven', 'eight', 'three'] },
    ],
  },
];

const speak = (text, rate = 0.85) => {
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US'; u.rate = rate; u.pitch = 1.05;
    const v = speechSynthesis.getVoices().find((v) => v.lang.startsWith('en'));
    if (v) u.voice = v;
    speechSynthesis.speak(u);
  } catch { /* 无 TTS 环境时静默 */ }
};

export function initGame(H, questHandles) {
  const $ = (id) => document.getElementById(id);
  const hud = { prompt: $('prompt'), promptLevel: $('prompt-level'), stars: $('stars'), levelName: $('level-name'),
    quiz: $('quiz'), quizTitle: $('quiz-title'), quizWord: $('quiz-word'), quizZh: $('quiz-zh'),
    quizOpts: $('quiz-opts'), quizIcon: $('quiz-icon'), feedback: $('feedback'), done: $('done'), again: $('again'),
    speakBtn: $('quiz-speak') };

  const TOTAL = LEVELS.reduce((n, L) => n + L.quests.length, 0);
  const state = { stars: 0, levelIdx: LEVELS.map(() => 0), doneLevel: LEVELS.map(() => false), quest: null, busy: false };

  const fmtStars = () => `${state.stars >= TOTAL ? '★' : '☆'} ${state.stars} / ${TOTAL}`;

  // ---- 图标绘制（纸风蜡笔色块 / 点阵）----
  const drawIcon = (q) => {
    const ctx = hud.quizIcon.getContext('2d');
    ctx.clearRect(0, 0, 140, 110);
    if (q.swatch) {
      ctx.fillStyle = q.swatch;
      ctx.beginPath();
      // 手撕纸边圆斑：一圈微扰的圆
      for (let i = 0; i <= 40; i++) {
        const a = (i / 40) * Math.PI * 2, r = 38 + Math.sin(a * 5 + 1) * 3 + Math.sin(a * 9) * 2;
        const x = 70 + Math.cos(a) * r, y = 55 + Math.sin(a) * r;
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(60,30,10,.5)'; ctx.lineWidth = 2; ctx.stroke();
    } else if (q.dots) {
      ctx.fillStyle = '#4a7fa5';
      const n = q.dots, cols = Math.min(n, 3), rows = Math.ceil(n / cols);
      for (let i = 0; i < n; i++) {
        const x = 70 + ((i % cols) - (cols - 1) / 2) * 36, y = 55 + (Math.floor(i / cols) - (rows - 1) / 2) * 34;
        ctx.beginPath(); ctx.arc(x, y, 13, 0, 7); ctx.fill();
        ctx.strokeStyle = 'rgba(30,40,70,.4)'; ctx.lineWidth = 1.5; ctx.stroke();
      }
    }
  };

  const openQuiz = (quest) => {
    state.quest = quest;
    const L = LEVELS[quest.level], q = L.quests[state.levelIdx[quest.level]];
    hud.quizTitle.textContent = `LEVEL ${quest.level + 1} · ${L.name.toUpperCase()}`;
    hud.quizWord.textContent = q.type === 'zh2en' ? '' : (q.type === 'listen' ? '🔊 ? ? ?' : '');
    hud.quizZh.textContent = q.type === 'zh2en' ? `「${q.word}」的英文是？` : q.zh;
    drawIcon(q);
    hud.quiz.classList.add('show');
    hud.prompt.classList.remove('show');
    // 选项打乱
    const opts = [...q.options].sort(() => Math.random() - 0.5);
    hud.quizOpts.innerHTML = '';
    opts.forEach((w) => {
      const b = document.createElement('button');
      b.className = 'opt'; b.textContent = w;
      b.onclick = () => answer(b, w, q, quest);
      hud.quizOpts.appendChild(b);
    });
    setTimeout(() => speak(q.speak || q.word), 350);
  };

  const closeQuiz = () => { hud.quiz.classList.remove('show'); state.quest = null; state.busy = false; };

  const answer = (btn, word, q, quest) => {
    if (state.busy) return;
    if (word === (q.speak || q.word)) {
      state.busy = true;
      btn.classList.add('right');
      hud.quizWord.textContent = (q.speak || q.word).toUpperCase();
      speak(q.speak || q.word);
      state.stars++; state.levelIdx[quest.level]++;
      hud.stars.textContent = fmtStars();
      flash('⭐ +1 · ' + (q.speak || q.word));
      // 庆祝：quest 附近的字母块重新弹起（带纸音效）
      if (quest.handle) { H.fold(quest.handle, false, 0); H.fold(quest.handle, true, 0.25); }
      setTimeout(() => {
        if (state.levelIdx[quest.level] >= LEVELS[quest.level].quests.length && !state.doneLevel[quest.level]) {
          state.doneLevel[quest.level] = true;
          const next = [0, 1, 2].find((i) => !state.doneLevel[i]);
          hud.levelName.textContent = next !== undefined
            ? `${LEVELS[quest.level].zh} ✓ 通关！下一个：${['①', '②', '③'][next]} ${LEVELS[next].zh}`
            : `${LEVELS[quest.level].zh} ✓ 通关！`;
        }
        if (state.stars >= TOTAL) finish();
        else closeQuiz();
      }, 1400);
    } else {
      btn.classList.add('wrong');
      speak('try again');
      setTimeout(() => btn.classList.remove('wrong'), 700);
    }
  };

  const finish = () => {
    hud.quiz.classList.remove('show');
    hud.done.classList.add('show');
    // 大庆祝：整个世界按平面顺序重新弹起一遍
    H.setOpen(false);
    setTimeout(() => H.setOpen(true), 900);
    state.quest = null; state.busy = false;
  };

  const flash = (msg) => {
    hud.feedback.textContent = msg;
    hud.feedback.classList.add('show');
    clearTimeout(flash.t);
    flash.t = setTimeout(() => hud.feedback.classList.remove('show'), 1200);
  };

  hud.speakBtn.onclick = () => { const q = LEVELS[state.quest?.level || 0]; if (state.quest) { const L = LEVELS[state.quest.level]; speak(L.quests[state.levelIdx[state.quest.level]].speak || L.quests[state.levelIdx[state.quest.level]].word); } };
  hud.prompt.onclick = () => state.quest && openQuiz(state.quest);
  hud.again.onclick = () => {
    state.stars = 0; state.levelIdx = LEVELS.map(() => 0); state.doneLevel = LEVELS.map(() => false);
    hud.stars.textContent = fmtStars(); hud.levelName.textContent = 'English Village';
    hud.done.classList.remove('show');
  };

  // ---- 键盘：E 进答题 ----
  addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() === 'e' && state.quest && !hud.quiz.classList.contains('show') && !hud.done.classList.contains('show')) openQuiz(state.quest);
  });

  // ---- 每步检查 hero 与 quest 点的距离 ----
  H.onStep(() => {
    if (state.quest || hud.done.classList.contains('show')) { hud.prompt.classList.remove('show'); return; }
    const [hx, hz] = [H.hero?.group?.position.x, H.hero?.group?.position.z];
    let near = null;
    for (const q of questHandles) if (Math.hypot(hx - q.x, hz - q.z) < 4.2) { near = q; break; }
    state.quest = near;
    if (near && !state.doneLevel[near.level]) {
      hud.promptLevel.textContent = `${LEVELS[near.level].zh} (${state.levelIdx[near.level] + 1}/${LEVELS[near.level].quests.length})`;
      hud.prompt.innerHTML = `${document.body.classList.contains('touch') ? '👆 点这里' : '按 <b>E</b>'} · 进入 ${LEVELS[near.level].zh} (${state.levelIdx[near.level] + 1}/${LEVELS[near.level].quests.length})`;
      hud.prompt.classList.add('show');
    } else hud.prompt.classList.remove('show');
  });

  hud.stars.textContent = fmtStars();
  // 语音列表就绪（Chrome 需要触发一次）
  speechSynthesis?.getVoices();

  // ---- 开场说明卡：翻开书才进入 ----
  const isTouch = document.body.classList.contains('touch');
  document.getElementById('hint').textContent = isTouch
    ? '左下摇杆走动 · 走到发光圆毯前点提示开始答题 · 单指拖动转视角'
    : '方向键 / WASD 走动 · 走到发光的题卡前按 E 开始答题 · 拖动转视角';
  const intro = document.getElementById('intro');
  document.getElementById('intro-start').onclick = () => intro.classList.add('hide');

  // ---- 关卡悬浮名牌：把世界坐标投影到屏幕，跟随圆毯 ----
  const tagsBox = document.getElementById('tags');
  const tagEls = questHandles.map((q, i) => {
    const el = document.createElement('div');
    el.className = 'quest-tag paper-card';
    el.onclick = () => state.quest === q && openQuiz(q);
    el.innerHTML = `${['①', '②', '③'][i]} ${LEVELS[q.level].zh}<span class="d"></span>`;
    tagsBox.appendChild(el);
    return el;
  });
  const tagPos = new Vector3(), tagAnchor = questHandles.map(() => new Vector3());
  const updateTags = () => {
    const hidden = hud.quiz.classList.contains('show') || hud.done.classList.contains('show') || !intro.classList.contains('hide');
    questHandles.forEach((q, i) => {
      const el = tagEls[i];
      if (hidden) { el.classList.remove('show'); return; }
      tagPos.set(q.x, 3.4, q.z).project(H.camera);
      const behind = tagPos.z > 1;
      const dist = Math.hypot(H.hero?.group?.position.x - q.x, H.hero?.group?.position.z - q.z);
      if (behind || dist > 26) { el.classList.remove('show'); return; }
      el.style.left = ((tagPos.x * 0.5 + 0.5) * 100) + '%';
      el.style.top = ((-tagPos.y * 0.5 + 0.5) * 100 - 2) + '%';
      el.classList.add('show');
      el.classList.toggle('done', !!state.doneLevel[q.level]);
      el.querySelector('.d').textContent = state.doneLevel[q.level] ? '✓ 通关' : `${Math.round(dist)}步`;
    });
  };
  H.onStep(updateTags);

  return state;
}
