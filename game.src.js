// game.js — 纸境英语：题库、TTS 朗读、答题 HUD、庆祝联动
// 流程策划（v0.4）：
//   走进发光圆毯范围 → 自动弹出答题（无需按 E；✕ 退出后走出范围才可重进）
//   关卡内连答：答对不出界面，直接下一题；答错原地重试
//   四题全对 → 关卡通关庆祝卡 → 「继续探索」关闭，顶栏指引下一关
//   三关全清 → 全村弹起庆祝 + 最终结算卡
import { Vector3 } from 'three';

// 关卡数据不再硬编码：由 index.html 动态加载（localStorage 编辑版 > levels.json > 内置兜底）
// 数据结构见 levels.json；编辑器入口 editor.html
const LEVELS = window.PEQ_LEVELS || [];

const NUM = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧'];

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

const norm = (s) => String(s ?? '').trim().toLowerCase();

const ENTER_R = 4.2;          // 进入答题半径
const QUIZ_GAP = 1300;        // 答对到下一题的间隔（庆祝弹起时间）

export function initGame(H, questHandles) {
  const $ = (id) => document.getElementById(id);
  const hud = { stars: $('stars'), levelName: $('level-name'),
    quiz: $('quiz'), quizTitle: $('quiz-title'), quizWord: $('quiz-word'), quizZh: $('quiz-zh'),
    quizOpts: $('quiz-opts'), quizIcon: $('quiz-icon'), quizProg: $('quiz-progress'), feedback: $('feedback'),
    quizClose: $('quiz-close'),
    done: $('done'), again: $('again'), speakBtn: $('quiz-speak'),
    clear: $('clear'), clearTitle: $('clear-title'), clearMsg: $('clear-msg'), clearBtn: $('clear-btn') };

  const TOTAL = LEVELS.reduce((n, L) => n + L.quests.length, 0);
  const state = { stars: 0, levelIdx: LEVELS.map(() => 0), doneLevel: LEVELS.map(() => false),
    level: null,                           // 当前连答的关卡序号（答题界面打开期间固定）
    busy: false,
    cooldown: LEVELS.map(() => false),     // 关卡：✕ 退出后须走出半径才可重进
  };

  const fmtStars = () => `${state.stars >= TOTAL ? '★' : '☆'} ${state.stars} / ${TOTAL}`;
  const ALL = LEVELS.map((_, i) => i);
  const goalText = () => {
    const next = ALL.find((i) => !state.doneLevel[i]);
    return next === undefined ? '全部通关 🎉' : `${NUM[next]} ${LEVELS[next].zh}`;
  };

  // ---- 图标绘制（纸风蜡笔色块 / 点阵）----
  const drawIcon = (q) => {
    const ctx = hud.quizIcon.getContext('2d');
    ctx.clearRect(0, 0, 140, 110);
    if (q.swatch) {
      ctx.fillStyle = q.swatch;
      ctx.beginPath();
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

  const curQ = () => LEVELS[state.level].quests[state.levelIdx[state.level]];

  // ---- 载入当前题（连答模式：界面保持打开）----
  const loadQuestion = () => {
    const L = LEVELS[state.level], q = curQ();
    hud.quizTitle.textContent = `LEVEL ${state.level + 1} · ${L.name.toUpperCase()}`;
    hud.quizProg.textContent = `第 ${state.levelIdx[state.level] + 1} / ${L.quests.length} 题`;
    hud.quizWord.textContent = q.type === 'listen' ? '🔊 ? ? ?' : '';
    hud.quizZh.textContent = q.type === 'zh2en' ? `「${q.word}」的英文是？` : q.zh;
    drawIcon(q);
    const opts = [...(q.options || [])].map((s) => String(s).trim()).filter(Boolean).sort(() => Math.random() - 0.5);
    hud.quizOpts.innerHTML = '';
    opts.forEach((w) => {
      const b = document.createElement('button');
      b.className = 'opt'; b.textContent = w;
      b.onclick = () => answer(b, w, q);
      hud.quizOpts.appendChild(b);
    });
    setTimeout(() => speak(q.speak || q.word), 350);
  };

  // ---- 自动开题：走进圆毯范围即弹出 ----
  const openQuiz = (level) => {
    state.level = level;
    loadQuestion();
    hud.quiz.classList.add('show');
  };

  // 手动退出答题：不出范围不可重进（防误触反复弹）
  const closeQuiz = () => {
    if (state.level !== null) state.cooldown[state.level] = true;
    hud.quiz.classList.remove('show');
    state.level = null; state.busy = false;
  };
  hud.quizClose.onclick = closeQuiz;

  const answer = (btn, word, q) => {
    if (state.busy) return;
    const level = state.level, handle = questHandles[level]?.handle;
    if (word === (q.speak || q.word) || norm(word) === norm(q.speak || q.word)) {
      state.busy = true;
      btn.classList.add('right');
      hud.quizWord.textContent = (q.speak || q.word).toUpperCase();
      speak(q.speak || q.word);
      state.stars++; state.levelIdx[level]++;
      hud.stars.textContent = fmtStars();
      flash('⭐ +1 · ' + (q.speak || q.word));
      // 庆祝：字母块重新弹起（带纸音效）
      if (handle) { H.fold(handle, false, 0); H.fold(handle, true, 0.25); }
      const levelDone = state.levelIdx[level] >= LEVELS[level].quests.length;
      setTimeout(() => {
        state.busy = false;
        if (levelDone) levelClear(level);
        else loadQuestion();           // 连答：不出界面直接下一题
      }, QUIZ_GAP);
    } else {
      btn.classList.add('wrong');
      speak('try again');
      setTimeout(() => btn.classList.remove('wrong'), 700);
    }
  };

  // ---- 单关通关：庆祝卡 + 下一步指引 ----
  const levelClear = (level) => {
    state.doneLevel[level] = true;
    hud.quiz.classList.remove('show');
    state.level = null; state.busy = false;
    state.cooldown[level] = true;
    const next = ALL.find((i) => !state.doneLevel[i]);
    hud.clearTitle.textContent = `🎉 ${LEVELS[level].zh} 通关！`;
    hud.clearMsg.innerHTML = next === undefined
      ? `${LEVELS.length} 关全部通关，<b>${TOTAL}</b> 颗星星收齐了！`
      : `收获 <b>${LEVELS[level].quests.length}</b> 颗星星！下一站：${NUM[next]} <b>${LEVELS[next].zh}</b>`;
    hud.clearBtn.textContent = next === undefined ? '🎉 全村庆祝！' : '继续探索 ▸';
    hud.clear.classList.add('show');
    hud.levelName.textContent = `下一个目标：${goalText()}`;
    if (next === undefined) setTimeout(finish, 1000);
    else speak(`Great job! Next: ${LEVELS[next].name}`);
  };

  hud.clearBtn.onclick = () => hud.clear.classList.remove('show');

  const finish = () => {
    hud.clear.classList.remove('show');
    hud.done.classList.add('show');
    // 大庆祝：整个世界按平面顺序重新弹起一遍
    H.setOpen(false);
    setTimeout(() => H.setOpen(true), 900);
    state.level = null; state.busy = false;
  };

  const flash = (msg) => {
    hud.feedback.textContent = msg;
    hud.feedback.classList.add('show');
    clearTimeout(flash.t);
    flash.t = setTimeout(() => hud.feedback.classList.remove('show'), 1200);
  };

  hud.speakBtn.onclick = () => { if (state.level !== null) speak(curQ().speak || curQ().word); };
  hud.again.onclick = () => {
    state.stars = 0; state.levelIdx = LEVELS.map(() => 0); state.doneLevel = LEVELS.map(() => false);
    state.cooldown = LEVELS.map(() => false);
    hud.stars.textContent = fmtStars(); hud.levelName.textContent = '目标：' + goalText();
    hud.done.classList.remove('show');
  };

  // 键盘 E 仍可手动开题（站在毯上），但不再必须
  addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() !== 'e' || state.level !== null || hud.quiz.classList.contains('show')
      || hud.done.classList.contains('show') || hud.clear.classList.contains('show')) return;
    const [hx, hz] = [H.hero?.group?.position.x, H.hero?.group?.position.z];
    for (const q of questHandles)
      if (Math.hypot(hx - q.x, hz - q.z) < ENTER_R && !state.doneLevel[q.level] && !state.cooldown[q.level]) { openQuiz(q.level); break; }
  });

  // ---- 每步：自动开题 / 冷却解除 ----
  H.onStep(() => {
    const overlay = hud.quiz.classList.contains('show') || hud.done.classList.contains('show') || hud.clear.classList.contains('show');
    const [hx, hz] = [H.hero?.group?.position.x, H.hero?.group?.position.z];
    let near = null;
    for (const q of questHandles) if (Math.hypot(hx - q.x, hz - q.z) < ENTER_R) { near = q; break; }
    questHandles.forEach((q) => {
      if (state.cooldown[q.level] && Math.hypot(hx - q.x, hz - q.z) >= ENTER_R + 0.5) state.cooldown[q.level] = false;
    });
    if (!overlay && near && !state.doneLevel[near.level] && !state.cooldown[near.level]) openQuiz(near.level);
  });

  // ---- 关卡悬浮名牌：世界坐标投影到屏幕，跟随圆毯 ----
  const tagsBox = document.getElementById('tags');
  const tagEls = questHandles.map((q, i) => {
    const el = document.createElement('div');
    el.className = 'quest-tag paper-card';
    el.innerHTML = `${NUM[i]} ${LEVELS[q.level].zh}<span class="d"></span>`;
    tagsBox.appendChild(el);
    return el;
  });
  const tagPos = new Vector3();
  H.onStep(() => {
    const hidden = hud.quiz.classList.contains('show') || hud.done.classList.contains('show') || hud.clear.classList.contains('show');
    questHandles.forEach((q, i) => {
      const el = tagEls[i];
      if (hidden) { el.classList.remove('show'); return; }
      tagPos.set(q.x, 3.4, q.z).project(H.camera);
      const dist = Math.hypot(H.hero?.group?.position.x - q.x, H.hero?.group?.position.z - q.z);
      if (tagPos.z > 1 || dist > 26) { el.classList.remove('show'); return; }
      el.style.left = ((tagPos.x * 0.5 + 0.5) * 100) + '%';
      el.style.top = ((-tagPos.y * 0.5 + 0.5) * 100 - 2) + '%';
      el.classList.add('show');
      el.classList.toggle('done', !!state.doneLevel[q.level]);
      el.querySelector('.d').textContent = state.doneLevel[q.level] ? '✓ 通关' : `${Math.round(dist)}步`;
    });
  });

  // ---- 开场说明卡：翻开书才进入 ----
  const intro = document.getElementById('intro');
  document.getElementById('intro-start').onclick = () => intro.classList.add('hide');
  document.getElementById('loader')?.remove();
  const hintEl = document.getElementById('hint');
  if (hintEl) hintEl.textContent = document.body.classList.contains('touch')
    ? '左下摇杆走动 · 走上发光圆毯自动答题 · 单指拖动转视角'
    : '方向键 / WASD 走动 · 走上发光圆毯自动答题 · 拖动转视角';

  hud.stars.textContent = fmtStars();
  hud.levelName.textContent = '目标：① 颜色村';
  // 语音列表就绪（Chrome 需要触发一次）
  speechSynthesis?.getVoices();

  // 世界与游戏就绪 → 解锁开场卡的「翻开这本书」
  window.PEQ_WORLD_READY = true;
  document.dispatchEvent(new Event('peqready'));
  return state;
}
