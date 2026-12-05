// touch.js — iPad/手机触屏操控：左下虚拟摇杆（合成键盘事件驱动 harness 的 keys 集合），右下 E 键
(() => {
  const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
  if (!isTouch) return;

  // 性能：iPad/手机 retina 屏 dpr 通常 2~3，全分辨率渲染纸艺场景太重 → 限到 1.5
  document.body.classList.add('touch');
  try {
    const capped = Math.min(devicePixelRatio || 1, 1.5);
    Object.defineProperty(window, 'devicePixelRatio', { value: capped, configurable: true });
  } catch { /* 某些环境只读，放弃降采样 */ }

  // 触屏设备禁掉页面滚动/双击缩放
  document.documentElement.style.overflow = 'hidden';
  document.body.style.overflow = 'hidden';
  document.body.style.touchAction = 'none';

  const ui = document.createElement('div');
  ui.id = 'touch-ui';
  ui.innerHTML = `
    <div id="tj-base"><div id="tj-knob"></div></div>
    <div id="tj-e">E</div>`;
  document.body.appendChild(ui);

  const style = document.createElement('style');
  style.textContent = `
    #touch-ui { position: fixed; inset: 0; pointer-events: none; z-index: 900; }
    #tj-base {
      position: absolute; left: 26px; bottom: 34px; width: 118px; height: 118px;
      border-radius: 50%; background: rgba(60, 48, 38, 0.28);
      border: 2px solid rgba(255, 248, 235, 0.55); pointer-events: auto;
      touch-action: none; -webkit-user-select: none; user-select: none;
    }
    #tj-knob {
      position: absolute; left: 50%; top: 50%; width: 52px; height: 52px;
      margin: -26px 0 0 -26px; border-radius: 50%;
      background: rgba(255, 248, 235, 0.85); box-shadow: 0 2px 8px rgba(40, 28, 16, 0.35);
      transition: transform 0.08s;
    }
    #tj-e {
      position: absolute; right: 30px; bottom: 44px; width: 74px; height: 74px;
      border-radius: 50%; background: rgba(255, 248, 235, 0.9);
      border: 2px solid rgba(60, 48, 38, 0.5); color: #3c3026;
      font: 700 26px/70px -apple-system, sans-serif; text-align: center;
      pointer-events: auto; touch-action: none; -webkit-user-select: none; user-select: none;
    }
    #tj-e:active { transform: scale(0.92); background: rgba(246, 198, 74, 0.95); }`;
  document.head.appendChild(style);

  // ---- 合成键盘事件 ----
  const keyEvent = (type, opts) => new KeyboardEvent(type, { bubbles: true, cancelable: true, ...opts });
  const press = (code) => dispatchEvent(keyEvent('keydown', { code, key: code === 'KeyE' ? 'e' : code.slice(3).toLowerCase() }));
  const release = (code) => dispatchEvent(keyEvent('keyup', { code }));

  // ---- E 键 ----
  const eBtn = document.getElementById('tj-e');
  eBtn.addEventListener('touchstart', (e) => { e.preventDefault(); press('KeyE'); }, { passive: false });
  eBtn.addEventListener('touchend', (e) => { e.preventDefault(); release('KeyE'); }, { passive: false });

  // ---- 摇杆 ----
  const base = document.getElementById('tj-base'), knob = document.getElementById('tj-knob');
  const R = 59, DEAD = 0.28;              // 摇杆半径 / 死区比例
  let touchId = null;
  const held = new Set();                  // 当前按住的键
  const dirKeys = (dx, dy) => {            // 8 方向映射
    const out = new Set();
    if (Math.hypot(dx, dy) / R < DEAD) return out;
    if (dy < -R * DEAD * 0.6) out.add('KeyW');
    if (dy > R * DEAD * 0.6) out.add('KeyS');
    if (dx < -R * DEAD * 0.6) out.add('KeyA');
    if (dx > R * DEAD * 0.6) out.add('KeyD');
    return out;
  };
  const applyKeys = (want) => {
    for (const k of held) if (!want.has(k)) { release(k); held.delete(k); }
    for (const k of want) if (!held.has(k)) { press(k); held.add(k); }
  };
  base.addEventListener('touchstart', (e) => {
    e.preventDefault();
    if (touchId !== null) return;
    touchId = e.changedTouches[0].identifier;
  }, { passive: false });
  base.addEventListener('touchmove', (e) => {
    e.preventDefault();
    for (const t of e.changedTouches) {
      if (t.identifier !== touchId) continue;
      const r = base.getBoundingClientRect();
      let dx = t.clientX - (r.left + r.width / 2), dy = t.clientY - (r.top + r.height / 2);
      const len = Math.hypot(dx, dy);
      if (len > R) { dx *= R / len; dy *= R / len; }
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      applyKeys(dirKeys(dx, dy));
    }
  }, { passive: false });
  const endTouch = (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier !== touchId) continue;
      touchId = null;
      knob.style.transform = '';
      applyKeys(new Set());
    }
  };
  base.addEventListener('touchend', endTouch);
  base.addEventListener('touchcancel', endTouch);
})();
