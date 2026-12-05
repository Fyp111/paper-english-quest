// scene.js — 纸境英语 English Village：立体书里的英语闯关世界
// 方法与数字来自 papercraft skill（xikhar/papercraft，MIT）。英语主题 pieces（字母牌、书本、铅笔、
// 黑板、学堂、quest 圆毯、学生 hero）全部为本项目自绘；自然物（树/灌木/石/栅栏）用上游参数化
// 构造器换色（plumbing），动物 critter 同理。
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, layeredCard, clusterLayout } from 'papercraft/lib/paperkit-3d.js';
import * as EX from 'papercraft/examples/countryside.js';
import { boxHouse } from 'papercraft/examples/built-ground.js';
import { createLife } from 'papercraft/lib/paper-life.js';
import { createHarness } from './harness.js';
import { initGame } from './game.js';

// ---- 1. palette：英语学堂世界（蜡笔蓝 + 暖红 + 铅笔黄，奶油纸底）——从 brief 派生，不用示例色 ----
const C = {
  ground: '#c2b98f', wash: '#9db072', washWarm: '#c7bd93', path: '#efe2c0',
  leafA: '#5f8f4a', leafB: '#7fae5c', pine: '#4a7040', bush: '#4f8a60',
  trunk: '#74452a', ink: '#33200f',
  wall: '#f3e6c8', roof: '#c05a3a', roofB: '#a84a30', window: '#ffc45a', door: '#4a7fa5',
  blockA: '#c05a3a', blockB: '#4a7fa5', blockC: '#e8b84b',
  bookR: '#b0502a', bookB: '#3f6a92', bookG: '#5f8f4a', pencil: '#e8b84b',
  board: '#3a5a48', stone: '#b7a386', wood: '#a8683a',
  shirt: '#e8dcc0', stripe: '#b0502a', trous: '#3c5a6a', cap: '#c05a3a', pack: '#3f6a92', skin: '#f1d9b8', hair: '#3a2a18',
};
const pathX = (z) => 2 + z * 0.55 + Math.sin(z * 0.18) * 2.2 + Math.sin(z * 0.29 + 1) * 1.6;
const HERO_AT = [pathX(3) + 0.2, 3];
const H = createHarness({ ground: C.ground, view: { pitch: 47, dist: 66, target: [1, 1.5, -8] },
  bounds: { x0: -62, x1: 62, z0: -58, z1: 36 }, play: true,
  walkArea: { x0: -20, x1: 24, z0: -28, z1: 8 }, camBox: { x0: -2, x1: 6, z0: -10, z1: -3 }, subject: HERO_AT });
const { walk, flags } = H;
let RES = 1;
const popup = (pts, paint, o = {}) => H.popup(pts, paint, { res: RES, ...o });

// ---- 2. printed ground：草地水彩 + 石板路（leading line）+ 3 张 quest 圆毯 ----
const QUESTS = [
  { level: 0, x: -9, z: -1, mat: C.blockA },
  { level: 1, x: 13, z: -13, mat: C.blockB },
  { level: 2, x: -11, z: -21, mat: C.blockC },
];
const inQuest = (x, z, k = 1) => QUESTS.some((q) => ((x - q.x) / (4.6 * k)) ** 2 + ((z - q.z) / (3.4 * k)) ** 2 < 1);
const questHandles = [];   // { level, x, z, handle } — buildWorld 填充，答对后弹起庆祝
const LIFE_CREATURES = [];
H.printGround(({ g, ppu, X, Z, rnd, washes, torn, band, ribbon, drifts }) => {
  washes([C.wash, C.wash, C.wash, C.washWarm, C.washWarm]);
  // 石板路：撕边纸条 + 中缝石纹
  torn(band(pathX, (z) => 1.3 + Math.sin(z * 0.5) * 0.12), C.path);
  ribbon(pathX, 0.7, P2.rgba('#fbf1d8', 0.45), undefined, undefined, 0.2);
  for (let k = 0, n = Math.round(18 * (H.bounds.z1 - H.bounds.z0)); k < n; k++) {
    const z = H.bounds.z0 + rnd() * (H.bounds.z1 - H.bounds.z0), x = pathX(z) + (rnd() - 0.5) * 2.0, r = (0.06 + rnd() * 0.08) * ppu;
    g.fillStyle = rnd() < 0.6 ? P2.rgba(P2.shade(C.path, -0.3), 0.5) : P2.rgba('#fff6e2', 0.7);
    g.beginPath(); g.ellipse(X(x), Z(z), r * 1.4, r, rnd() * 3, 0, 7); g.fill();
  }
  // quest 圆毯：torn 圆斑 + 虚线绣边 + 中心字母
  for (const q of QUESTS) {
    const pts = Array.from({ length: 36 }, (_, i) => { const a = i / 36 * Math.PI * 2, w = 1 + 0.05 * Math.sin(a * 4); return [q.x + Math.cos(a) * 4.2 * w, q.z + Math.sin(a) * 3.1 * w]; });
    torn(pts, P2.rgba(q.mat, 0.85));
    g.save(); g.translate(X(q.x), Z(q.z));
    g.strokeStyle = P2.rgba('#f8efdc', 0.85); g.lineWidth = 0.16 * ppu; g.setLineDash([0.7 * ppu, 0.5 * ppu]);
    g.beginPath(); g.ellipse(0, 0, 3.5 * ppu, 2.55 * ppu, 0, 0, 7); g.stroke(); g.setLineDash([]);
    g.fillStyle = P2.rgba('#f8efdc', 0.9); g.font = `bold ${2.2 * ppu}px Georgia, serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(['A', 'B', 'C'][q.level], 0, 0.1 * ppu);
    g.restore();
  }
  drifts((x, y) => {
    if (rnd() < 0.75) { g.strokeStyle = P2.rgba(rnd() < 0.5 ? '#5f7a42' : '#82965a', 0.7); g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 3, y - 5 - rnd() * 5); g.stroke(); }
    else { g.fillStyle = rnd() < 0.5 ? '#f3e6c8' : '#e8b84b'; for (let d = 0; d < 5; d++) { const t = d / 5 * 6.283; g.beginPath(); g.arc(x + Math.cos(t) * 2.2, y + Math.sin(t) * 2.2, 1.6, 0, 7); g.fill(); } }
  });
});

// ---- 3. pieces：自绘英语主题 + 参数化自然物 ----
let rnd = P2.rng(101);
const D = P2.draw2, between = (a, b) => a + rnd() * (b - a);
const tuft = (w, h, n) => P2.shape.mound(rnd, { w, h, lobes: n, depth: 0.42 });
const mound = (w, h, lobes = 7, depth = 0.18) => P2.shape.mound(rnd, { w, h, lobes, depth });
const dome = (w, h, n = 24) => { const p = [[-w / 2, 0], [w / 2, 0]]; for (let i = 1; i < n; i++) { const a = (i / n) * Math.PI; p.push([Math.cos(a) * w / 2, Math.sin(a) * h]); } return p; };

// 字母立牌：圆角方牌，正反面都印大字母（quest 通关时的弹起庆祝主角）
const letterBoard = (ch, col, s = 1.9) => [P2.fromDrawing((g) => { D.rect(g, -0.55, 0, 1.1, 1.15, 0.14); }, { w: 1.25, h: 1.3, name: `letter ${ch}` }).map(([x, y]) => [x * s, y * s]),
  (P) => { const { box, g } = P;
    P.gradient(P2.shade(col, 0.12), P2.shade(col, -0.14), 0.5); P.felt(0.4);
    P.draw(() => { g.fillStyle = '#f8efdc'; g.font = `bold ${box.h * 0.66}px Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(ch, box.x0 + box.w / 2, box.y0 + box.h * 0.52);
      g.strokeStyle = 'rgba(50,25,8,.5)'; g.lineWidth = Math.max(2, box.h * 0.012);
      g.strokeRect(box.x0 + box.w * 0.1, box.y0 + box.h * 0.1, box.w * 0.8, box.h * 0.8); });
    P.innerShade(P2.shade(col, -0.5), { alpha: 0.35, blurPx: 8 }); }];

// 书堆：三层错色书脊的 layered card
const bookStack = (x, z, { yaw = 0, scale = 1 } = {}) => {
  const cols = [C.bookR, C.bookB, C.bookG];
  const layers = cols.map((c, i) => ({
    pts: P2.roughen([[(-3.2 + i * 0.5), 0], [(3.2 - i * 0.4), 0], [(3.2 - i * 0.4), 1.1 - i * 0.16], [(-3.2 + i * 0.5), 1.1 - i * 0.16]], rnd),
    paint: (P) => { const { box, g } = P;
      P.gradient(P2.shade(c, 0.1), P2.shade(c, -0.16), 0.5); P.felt(0.4);
      P.draw(() => { g.fillStyle = P2.rgba('#f8efdc', 0.85); g.fillRect(box.x0 + box.w * 0.14, box.y0 + box.h * 0.18, box.w * 0.72, box.h * 0.1);
        g.fillStyle = P2.rgba(P2.shade(c, -0.45), 0.8); g.fillRect(box.x0 + box.w * 0.14, box.y0 + box.h * 0.72, box.w * 0.72, box.h * 0.08); });
      P.innerShade(P2.shade(c, -0.5), { alpha: 0.35, blurPx: 6 }); },
    z: i * 0.45,
  }));
  return popup(null, null, { node: layeredCard(layers, H.cardOpts(x, z, scale, null, RES)), height: 3.4 * scale, x, z, yaw, scale, solid: 2.4 });
};

// 大铅笔：立牌（杆 + 三角笔尖 + 橡皮头）
const bigPencil = () => [P2.fromDrawing((g) => {
  D.rect(g, -0.18, 0.24, 0.36, 1.3, 0.03); D.poly(g, [[-0.18, 0.26], [0.18, 0.26], [0, 0.02]]);
  D.rect(g, -0.18, 1.5, 0.36, 0.16, 0.04); D.rect(g, -0.06, 1.64, 0.12, 0.14, 0.05);
}, { w: 0.9, h: 1.85, name: 'pencil' }).map(([x, y]) => [x * 2.6, y * 2.6]),
  (P) => { const { box, g } = P;
    P.fill(C.pencil); P.felt(0.4);
    P.draw(() => { const { x0, y0, w, h } = box;
      g.fillStyle = '#c9a03a'; g.fillRect(x0 + w * 0.42, y0, w * 0.16, h * 0.66);
      g.fillStyle = '#e8d0a8'; g.fillRect(x0, y0 + h * 0.1, w, h * 0.07);
      g.fillStyle = '#4a3020'; g.beginPath(); g.moveTo(x0 + w * 0.32, y0 + h * 0.115); g.lineTo(x0 + w * 0.68, y0 + h * 0.115); g.lineTo(x0 + w * 0.5, y0 + h * 0.005); g.closePath(); g.fill();
      g.fillStyle = C.blockB; g.fillRect(x0 - 1, y0 + h * 0.68, w + 2, h * 0.1);
      g.fillStyle = '#d97a8a'; g.fillRect(x0 - 1, y0 + h * 0.8, w + 2, h * 0.2); });
    P.innerShade('#4a2c08', { alpha: 0.35, blurPx: 6 }); }];

// 小黑板架：cross 双面板，正面印粉笔 ABC
const blackBoard = () => [P2.roughen(dome(4.4, 3.0, 20), rnd), (P) => { const { box, g } = P;
  P.fill(C.wood); P.felt(0.5);
  P.draw(() => { const { x0, y0, w, h } = box;
    g.fillStyle = C.board; g.fillRect(x0 + w * 0.14, y0 + h * 0.1, w * 0.72, h * 0.62);
    g.strokeStyle = '#8a6230'; g.lineWidth = Math.max(2, h * 0.02); g.strokeRect(x0 + w * 0.14, y0 + h * 0.1, w * 0.72, h * 0.62);
    g.fillStyle = P2.rgba('#f3ecd8', 0.92); g.font = `bold ${h * 0.2}px Georgia, serif`; g.textAlign = 'center';
    g.fillText('A B C', x0 + w * 0.5, y0 + h * 0.34);
    g.font = `${h * 0.12}px Georgia, serif`;
    g.fillText('Hello!', x0 + w * 0.5, y0 + h * 0.52); });
  P.marks('tick', { color: P2.shade(C.wood, -0.4), alpha: 0.35, size: 0.05, angle: 0.6 });
  P.innerShade('#2a1808', { alpha: 0.4, blurPx: 8 }); }];

const K = {
  // 自然物：上游参数化构造器 + 本世界的配色
  tree: () => { const h = between(7, 9), w = h * between(0.76, 0.86); return [P2.roughen(EX.shape.tree(rnd, { w, h, lobes: 7 + Math.floor(rnd() * 3), canopy: 0.76, trunk: 0.26 }), rnd), EX.paintTree({ leaf: [C.leafA, C.leafB][Math.floor(rnd() * 2)], trunk: C.trunk, ink: C.ink }, { trunkTop: 0.24 })]; },
  pine: () => { const h = between(7.5, 10); return [P2.roughen(EX.shape.pine(rnd, { w: h * 0.6, h }), rnd), EX.paintPine({ leaf: C.pine, trunk: C.trunk, ink: C.ink })]; },
  shrub: () => { const w = between(4, 5); return [P2.roughen(mound(w, w * 0.62, 9, 0.12), rnd), EX.paintBush({ leaf: C.bush }, { bands: 2 })]; },
  tuft: () => [tuft(3.4, 2.4, 7), EX.paintBush({ leaf: '#82965a' }, { bands: 2, flowers: false, motifs: false })],
  flowers: () => [P2.roughen(mound(6, 2.0, 11, 0.25), rnd), EX.paintBush({ leaf: '#6f8f5a' }, { bands: 0, flowers: true, motifs: false })],
  rock: () => { const w = between(3.6, 5); return [P2.roughen(mound(w, w * 0.55, 4, 0.1), rnd), EX.paintRock({ stone: C.stone, ink: C.ink })]; },
  mushroom: () => [EX.props.mushroom(between(2.0, 2.5)), EX.paintMushroom()],
  fence: () => [EX.shape.fence({ w: 5.4, h: 2.0, pickets: 6 }), EX.paintWood({ wood: '#b07a48' }, { planks: 1 })],
  lamp: () => [P2.fromDrawing((g) => { D.rect(g, -0.07, 0, 0.14, 2.3); D.rect(g, -0.22, 2.2, 0.44, 0.5, 0.06); D.poly(g, [[-0.3, 2.68], [0, 2.95], [0.3, 2.68]]); D.rect(g, -0.25, 0, 0.5, 0.14); }, { w: 0.7, h: 3.0, name: 'lamp' }),
    (P) => { const { box, g } = P; P.fill('#4a3424'); P.draw(() => { g.fillStyle = '#ffd27a'; g.fillRect(box.x0 + box.w * 0.25, box.y0 + box.h * 0.75, box.w * 0.5, box.h * 0.12); }); P.innerShade('#1e120a', { alpha: 0.4, blurPx: 4 }); }],
  bench: () => [EX.props.bench(2.0), EX.paintWood({ wood: C.wood })],
  duck: () => EX.critter.duck(1.6),
  cat: () => EX.critter.cat(1.9, { coat: rnd() < 0.5 ? '#d98a3e' : '#8f8172' }),
  fox: () => EX.critter.fox(2.2),
  hen: () => EX.critter.hen(1.5),
  // 英语主题
  letterA: () => letterBoard('A', C.blockA),
  letterB: () => letterBoard('B', C.blockB),
  letterC: () => letterBoard('C', C.blockC),
};

// ---- hero：纸艺小学生（frontal 卡 + profile 卡分层，无穿模；stride 与模板同构）----
const heroDoll = () => {
  const g = new H.THREE.Group(), body = new H.THREE.Group(); g.add(body);
  const PROFILE = -Math.PI / 2, T = 0.05, GAP = 0.03, SIDE = 0.01;
  const ext = ([pts]) => pts.reduce((e, [x, y]) => ({ x0: Math.min(e.x0, x), x1: Math.max(e.x1, x), y0: Math.min(e.y0, y), y1: Math.max(e.y1, y) }), { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity });
  const behind = (piece, z0) => z0 - T / 2 - GAP - ext(piece).x1;
  const card = ([pts, paint], seed, { x = 0, y = 0, z = 0, ry = 0, parent = body, back = 'mirror', name = '', cut = null } = {}) => {
    const m = makeCard(pts, { paint, paper: H.paper, thickness: T, edgeWidth: 0.04, pxPerUnit: 64, seed, back, folds: [], geomPts: cut });
    m.position.set(x, y, z); m.rotation.y = ry; m.name = name; parent.add(m); return m;
  };
  const plain = (c) => (P) => { P.gradient(P2.shade(c, 0.08), P2.shade(c, -0.1), 0.5); P.felt(); P.innerShade(P2.shade(c, -0.5), { alpha: 0.25, blurPx: 8 }); };
  const { shirt, stripe, trous, cap, pack, skin, hair } = C;
  const Z = { cap: 0.16, face: 0.08, torso: 0, legs: -0.16 };
  // torso：条纹 T 恤正面 + 侧片
  const torsoFront = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(shirt); D.rect(gg, -0.36, 0, 0.72, 1.2, 0.2);
    gg.fillStyle = ink(stripe, 'print'); D.rect(gg, -0.36, 0.3, 0.72, 0.07); D.rect(gg, -0.36, 0.62, 0.72, 0.07);
    gg.fillStyle = ink('#4a7fa5', 'print'); D.rect(gg, -0.1, 1.1, 0.06, 0.1); D.rect(gg, 0.06, 1.1, 0.06, 0.1);
  }, { w: 0.82, h: 1.24, name: 'shirt' });
  card(torsoFront, 201, { y: 0.82, z: Z.torso, back: plain(P2.shade(shirt, -0.06)), name: 'shirt' });
  const torsoSide = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(P2.shade(shirt, -0.08)); D.rect(gg, -0.22, 0, 0.44, 1.18, 0.16);
    gg.fillStyle = ink(stripe, 'print'); D.rect(gg, -0.22, 0.3, 0.44, 0.07); D.rect(gg, -0.22, 0.62, 0.44, 0.07);
  }, { w: 0.52, h: 1.24, name: 'shirt side' });
  card(torsoSide, 202, { y: 0.84, z: behind(torsoSide, Z.torso), ry: PROFILE, name: 'shirt side' });
  // legs：裤 + 鞋，hip pivot
  const legFront = (i) => P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(trous); D.rect(gg, -0.1, 0.18, 0.2, 0.72, 0.05);
    gg.fillStyle = ink('#4a2a18'); D.rect(gg, -0.12, 0, 0.24, 0.22, 0.07);
  }, { w: 0.3, h: 0.95, name: `leg ${i}` });
  const legSide = (i) => P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(P2.shade(trous, -0.08)); D.rect(gg, -0.1, 0.18, 0.2, 0.72, 0.05);
    gg.fillStyle = ink('#4a2a18'); D.rect(gg, -0.1, 0, 0.3, 0.22, 0.08);
  }, { w: 0.44, h: 0.95, name: `leg ${i} side` });
  const hipX = ext(legFront(0)).x1 + T / 2 + SIDE;
  const legs = [-hipX, hipX].map((x, i) => {
    const hip = new H.THREE.Group(); hip.position.set(x, 0.92, Z.legs); body.add(hip);
    const side = legSide(i);
    card(legFront(i), 210 + i, { y: -0.92, parent: hip, name: `leg ${i}` });
    card(side, 220 + i, { y: -0.92, z: behind(side, 0), ry: PROFILE, parent: hip, name: `leg ${i} side` });
    return hip;
  });
  // head：脸 + 发侧
  const face = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(skin); D.ell(gg, 0, 0.38, 0.36, 0.38);
    gg.fillStyle = ink(hair, 'print'); D.rect(gg, -0.3, 0.52, 0.6, 0.12, 0.06);
    gg.fillStyle = ink('#2a1608', 'print'); D.ell(gg, -0.12, 0.35, 0.04, 0.05); D.ell(gg, 0.12, 0.35, 0.04, 0.05);
    gg.fillStyle = ink('#c9845a', 'print'); D.rect(gg, -0.07, 0.17, 0.14, 0.03, 0.015);
  }, { w: 0.8, h: 0.8, name: 'face' });
  card(face, 204, { y: 2.1, z: Z.face, back: plain(hair), name: 'face' });
  const headSide = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(P2.shade(skin, -0.04)); D.ell(gg, 0, 0.38, 0.34, 0.38);
    gg.fillStyle = ink(hair); D.ell(gg, -0.1, 0.46, 0.24, 0.3);
  }, { w: 0.72, h: 0.8, name: 'head side' });
  const shirtTop = 0.82 + ext(torsoFront).y1, capY = 2.42, headY = 2.1;
  const band = (pts, lo, hi) => pts.filter(([x, y]) => y >= lo && y <= hi);   // keep lo <= y <= hi (trim to collar/cap)
  card(headSide, 205, { y: headY, z: behind(headSide, Z.face), ry: PROFILE, name: 'head side',
    cut: band(headSide[0], shirtTop + GAP - headY, capY - GAP - headY) });
  // cap：红色棒球帽（frontal + profile），帽檐朝前
  const capPiece = (c) => P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(c); D.rect(gg, -0.32, 0, 0.64, 0.34, 0.15);
    gg.fillStyle = ink(P2.shade(c, -0.2)); D.rect(gg, -0.34, 0, 0.68, 0.09, 0.04);
    gg.fillStyle = ink('#f8efdc', 'print'); D.ell(gg, 0, 0.18, 0.06, 0.06);
  }, { w: 0.72, h: 0.55, name: 'cap' });
  card(capPiece(cap), 206, { y: capY, z: Z.cap, name: 'cap' });
  const capSide = capPiece(P2.shade(cap, -0.06));
  card(capSide, 207, { y: capY, z: behind(capSide, Z.face), ry: PROFILE, name: 'cap side' });
  // backpack：背在身后的书色书包
  const packPiece = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(pack); D.rect(gg, -0.3, 0.1, 0.6, 0.9, 0.12);
    gg.fillStyle = ink(P2.shade(pack, -0.3), 'print'); D.rect(gg, -0.3, 0.42, 0.6, 0.08);
    gg.fillStyle = ink('#e8b84b', 'print'); D.rect(gg, -0.12, 0.18, 0.24, 0.16, 0.04);
  }, { w: 0.72, h: 1.05, name: 'backpack' });
  card(packPiece, 208, { y: 0.95, z: -0.55, ry: Math.PI, name: 'backpack' });
  // arms：肩 pivot，右手举着一本小书
  const armArt = (i) => P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(shirt); D.rect(gg, -0.09, 0.14, 0.18, 0.6, 0.08);
    gg.fillStyle = ink(skin); D.ell(gg, 0, 0.08, 0.08, 0.08);
  }, { w: 0.28, h: 0.8, name: `arm ${i}` });
  const shoulderX = ext(torsoFront).x1 + ext(armArt(0)).x1 + SIDE;
  const arms = [-shoulderX, shoulderX].map((x, i) => {
    const sh = new H.THREE.Group(); sh.position.set(x, 1.9, Z.torso); body.add(sh);
    card(armArt(i), 230 + i, { y: -0.75, parent: sh, name: `arm ${i}` });
    return sh;
  });
  const book = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(C.bookB); D.rect(gg, -0.14, 0, 0.28, 0.38, 0.04);
    gg.fillStyle = ink('#f8efdc', 'print'); D.rect(gg, -0.09, 0.05, 0.18, 0.26, 0.02);
  }, { w: 0.34, h: 0.44, name: 'book' });
  card(book, 240, { y: -1.62, z: 0.1, parent: arms[1], name: 'book' });
  // stride：相位随步距，摆臂与摆腿反相
  const legLen = 0.92 * 1.25, stepLen = 1.2, R = stepLen / (2 * legLen);
  const leg = (ph, gait) => { const u = (ph / Math.PI) % 2, A = gait * R; if (u >= 1) return A * (3 - 2 * u); const e = u * u * (3 - 2 * u); return A * (2 * e - 1); };
  g.userData.stride = (walked, gait) => {
    const ph = walked / stepLen * Math.PI, l0 = leg(ph, gait), l1 = leg(ph + Math.PI, gait);
    legs[0].rotation.x = -l0; legs[1].rotation.x = -l1;
    arms[0].rotation.x = l0 * 0.7; arms[1].rotation.x = l1 * 0.5;
    body.position.y = Math.abs(Math.sin(ph)) * 0.05 * gait;
  };
  return g;
};

// ---- 4. ?test：材质测试卡 ----
if (flags.TEST) {
  { const doll = heroDoll(); H.setHero(popup(null, null, { node: doll, height: 3.1, x: 2, z: -4, sway: 0.2, scale: 1.25 }), { stride: doll.userData.stride }); }
  popup(...letterBoard('A', C.blockA), { x: -3, z: -8, sway: 0.4 });
  popup(...bigPencil(), { x: 1, z: -10, yaw: 0.2 });
  popup(...blackBoard(), { x: 5, z: -8, cross: true, yaw: -0.15 });
  bookStack(8, -6, {});
  popup(...K.tree(), { x: -7, z: -10, cross: true, sway: 0.8 });
  popup(...K.rock(), { x: -1, z: -1, yaw: -0.2 });
} else buildWorld();

// ---- 6. living world：落叶、鸟、蝶、生物 ----
if (!flags.TEST) {
  const life = createLife({ scene: H.scene, camera: H.camera, heroHeight: H.heroHeight, seed: 41, wind: [0.94, 0.34] });
  life.fallers({ count: 50, cut: 'leaf', colors: [C.leafA, C.leafB, '#d9a03a'], size: [0.2, 0.3], land: 9 });
  life.flock({ size: 4, height: 3.4, colors: ['#f6f1e6', '#e9e2d4'] });
  life.flyers({ count: 6, colors: ['#fff6e0', '#f6c64a', '#ef8a3c'], anchors: [], roam: 1.6 });
  life.cloudShadows({ count: 3 });
  for (const [h] of LIFE_CREATURES) life.critter(h.group, { behaviour: 'pet', hero: H.hero.group.position, walk: H.walk, roam: 1.2 });
  life.setNight({ night: 1, dusk: 0.5 }[flags.MOOD] ?? 0);
  life.reset(H.target);
  H.onStep((t, dt) => life.update(dt, H.target));
  H.onRestart(() => life.reset(H.target));
}

// ---- 5. the world：学堂、quest 摊位、人物、fill ----
function buildWorld() {
  // 学堂：box-fold 大房子 + 暖窗 + 旗杆
  const sx = pathX(-16) + 5.5, sz = -17;
  {
    const dims = { w: 6.2, d: 4.6, wallH: 4.0, roofH: 2.8, windows: 2 };
    const node = boxHouse({ ...dims, colors: { wall: C.wall, roof: C.roof, window: C.window, door: C.door, ink: C.ink }, paper: H.paper, seed: 77, print: H.cardOpts(sx, sz) });
    const h = popup(null, null, { node, height: dims.wallH + dims.roofH, x: sx, z: sz, yaw: -0.28, solid: 3.6 });
    H.glowing(h.group);
    H.lamp(sx + 3.2, 2.4, sz + 3.0, 1, 11);
  }
  // 旗杆（学堂前）：杆 + 三角旗
  popup(P2.fromDrawing((g) => { D.rect(g, -0.42, 0, 0.1, 2.6); D.poly(g, [[-0.32, 2.5], [0.42, 2.28], [-0.32, 2.06]]); }, { w: 1.0, h: 2.72, name: 'flag' }).map(([x, y]) => [x * 1.6, y * 1.6]),
    (P) => { const { box, g } = P; P.fill('#8a6a50'); P.draw(() => { g.fillStyle = C.blockB; g.fillRect(box.x0 + box.w * 0.12, box.y0 + box.h * 0.08, box.w * 0.85, box.h * 0.2); }); P.innerShade('#2a1808', { alpha: 0.3, blurPx: 5 }); },
    { x: sx + 2.8, z: sz + 3.4, yaw: 0.3, sway: 0.5 });
  // 三个 quest 站：圆毯上立字母牌（答对后重新弹起）+ 主题小景
  for (const q of QUESTS) {
    const key = ['letterA', 'letterB', 'letterC'][q.level];
    const handle = popup(...K[key](), { x: q.x, z: q.z, yaw: (rnd() - 0.5) * 0.3, scale: 1.6, sway: 0.3 });
    H.glowing(handle.group);
    questHandles.push({ level: q.level, x: q.x, z: q.z, handle });
    // 主题小景
    if (q.level === 0) { popup(...blackBoard(), { x: q.x - 3.4, z: q.z - 1.5, cross: true, yaw: 0.35, scale: 1.1 }); popup(...K.bench(), { x: q.x + 3.2, z: q.z + 1.2, yaw: -0.5 }); }
    if (q.level === 1) { LIFE_CREATURES.push([popup(...K.duck(), { x: q.x - 2.6, z: q.z + 1.6, yaw: 0.4 }), 0.4]); LIFE_CREATURES.push([popup(...K.cat(), { x: q.x + 2.8, z: q.z - 1.2, yaw: -0.3 }), 0.4]); popup(...K.fence(), { x: q.x + 4.6, z: q.z + 2.2, yaw: -0.9 }); }
    if (q.level === 2) { bookStack(q.x - 3.6, q.z - 0.8, { yaw: 0.3 }); popup(...bigPencil(), { x: q.x + 3.6, z: q.z + 1.4, yaw: -0.2 }); }
  }
  // 路边路灯 + 长椅 + 栅栏
  for (const [z, sd] of [[-4, -1], [-12, 1]]) { const x = pathX(z) + sd * 2.2; popup(...K.lamp(), { x, z, scale: 1.2 }); H.lamp(x, 3.4, z + 0.3, 0.6, 9); }
  popup(...K.bench(), { x: pathX(5) + 2.6, z: 5, yaw: -0.4 });
  for (const z of [-7.5, -2]) popup(...K.fence(), { x: pathX(z) + 3.4, z, yaw: -0.5 + (z > -4 ? 0.3 : 0) });
  // hero
  const doll = heroDoll(), hero = popup(null, null, { node: doll, height: 3.1, x: HERO_AT[0], z: HERO_AT[1], sway: 0.2, scale: 1.25 });
  H.setHero(hero, { stride: doll.userData.stride });

  // ---- fill：树林 / 组群 / 空地，噪声决定；覆盖 overview 与 walking ring ----
  rnd = P2.rng(202);
  const cellSeed = (gx, gz, salt) => (Math.imul(Math.round(gx * 10), 73856093) ^ Math.imul(Math.round(gz * 10), 19349663) ^ Math.imul(salt, 83492791)) >>> 0;
  const ph = [rnd() * 6.28, rnd() * 6.28, rnd() * 6.28, rnd() * 6.28];
  const lush = (x, z) => 0.5 + 0.24 * Math.sin(x * 0.12 + ph[0]) * Math.sin(z * 0.14 + ph[1]) + 0.16 * Math.sin(x * 0.21 + z * 0.15 + ph[2]) + 0.1 * Math.sin(x * 0.05 - z * 0.31 + ph[3]);
  const trees = [], placed = [];
  const keepOut = QUESTS.map((q) => [q.x, q.z, 7]).concat([[sx, sz, 8]]);
  const free = (x, z, m = 0) => {
    const pd = Math.abs(x - pathX(z));
    return pd > 1.8 + m && keepOut.every(([qx, qz, r]) => Math.hypot(x - qx, z - qz) > r + m);
  };
  const DRESS = ['bush', 'shrub', 'rock', 'tuft', 'flowers', 'mushroom', 'stump', 'hen', 'cat'];
  const CAP = { hen: 2, cat: 2 }, used = {};
  const bushStack = (x, z, { yaw = 0, scale = 1 } = {}) => {
    const w = between(5.5, 7.5), col = C.bush, inner = P2.mix(col, '#efdcae', 0.55);
    const node = layeredCard([
      { pts: P2.roughen(mound(w, w * 0.42, 6, 0.2), rnd), paint: EX.paintBush({ leaf: P2.shade(col, -0.1) }, { bands: 0, motifs: false, grass: false }) },
      { pts: P2.roughen(mound(w * 0.74, w * 0.3, 5, 0.14), rnd), paint: EX.paintBush({ leaf: inner, stem: P2.shade(col, -0.35) }, { bands: 0 }), z: 0.4 },
    ], H.cardOpts(x, z, scale, null, RES));
    popup(null, null, { node, height: w * 0.42, x, z, yaw, scale, sway: 0.6 });
  };
  const stump = () => [P2.fromDrawing((g) => { D.rect(g, -0.45, 0, 0.9, 0.9, 0.05); D.ell(g, 0, 0.9, 0.45, 0.14); }, { w: 1.6, h: 1.1, name: 'stump' }).map(([x, y]) => [x * 1.8, y * 1.8]), EX.paintWood({ wood: '#8a5634' }, { planks: 1 })];
  const kindsFor = (n) => { const out = []; n = Math.min(n, [...new Set(DRESS)].filter((k) => (used[k] || 0) < (CAP[k] ?? Infinity)).length); while (out.length < n) { const k = DRESS[Math.floor(rnd() * DRESS.length)]; if (!out.includes(k) && (used[k] || 0) < (CAP[k] ?? Infinity)) { out.push(k); used[k] = (used[k] || 0) + 1; } } return out; };
  const group = (x, z, kinds, size = 1, ok = free) => {
    const rank = (k) => (k === 'bush' ? 0 : k === 'shrub' ? 1 : 2);
    kinds = kinds.slice().sort((a, b) => rank(a) - rank(b));
    clusterLayout(x, z, { n: kinds.length, size: size * 5.5, seed: Math.round(x * 13 + z * 7) & 1023 }).forEach((c, i) => {
      if (!ok(c.x, c.z, 0.2)) return;
      if (kinds[i] === 'bush') { bushStack(c.x, c.z, { yaw: c.yaw, scale: c.scale * size }); return; }
      if (kinds[i] === 'stump') { popup(...stump(), { x: c.x, z: c.z, yaw: c.yaw, scale: c.scale * size }); return; }
      popup(...K[kinds[i]](), { x: c.x, z: c.z, yaw: c.yaw, scale: c.scale * size, sway: ['shrub', 'tuft', 'flowers'].includes(kinds[i]) ? 0.6 : 0 });
    });
  };
  const [hx0, hz0] = [HERO_AT[0], HERO_AT[1]];
  const corridor = (x, z) => z > hz0 - 1 && z < hz0 + 16 && Math.abs(x - hx0) < 7 + (z - hz0) * 0.35;
  const fillGroups = (see) => { for (let gz = -46; gz <= 16; gz += 3.1) for (let gx = -44; gx <= 44; gx += 3.1) {
    rnd = P2.rng(cellSeed(gx, gz, 19));
    const x = gx + (rnd() - 0.5) * 2.6, z = gz + (rnd() - 0.5) * 2.6, l = lush(x, z);
    if (!see(x, z, 0.12, 4) || l < 0.26 || placed.some(([px, pz]) => Math.hypot(x - px, z - pz) < 3.0)) continue;
    placed.push([x, z]);
    if (l > 0.55 && free(x, z, 1.6) && !corridor(x, z) && trees.every(([tx, tz]) => Math.hypot(x - tx, z - tz) > 4.8)) {
      trees.push([x, z]);
      if (rnd() < 0.3) popup(...K.pine(), { x, z, cross: true, sway: 0.5 });
      else popup(...K.tree(), { x, z, cross: true, sway: 0.8 });
    } else if (free(x, z, 1.0)) group(x, z, kindsFor(4 + Math.floor(rnd() * 4)), 1.15);
  } };
  fillGroups(H.inFrame);
  const fillSmall = (see, z0 = -30, x0 = 40) => { for (let gz = z0; gz <= 12; gz += 2.0) for (let gx = -x0; gx <= x0; gx += 2.0) {
    rnd = P2.rng(cellSeed(gx, gz, 69));
    const x = gx + (rnd() - 0.5) * 1.6, z = gz + (rnd() - 0.5) * 1.6, l = lush(x, z);
    if (!see(x, z, 0.05, 1) || l < 0.26 || !free(x, z, 0.4) || placed.some(([px, pz]) => Math.hypot(x - px, z - pz) < 1.8)) continue;
    placed.push([x, z]);
    const k = ['tuft', 'flowers', 'mushroom', 'tuft', 'rock'][Math.floor(rnd() * 5)];
    popup(...K[k](), { x, z, yaw: (rnd() - 0.5) * 0.7, scale: 0.65 + rnd() * 0.25, sway: k === 'tuft' || k === 'flowers' ? 0.6 : 0 });
  } };
  fillSmall(H.inFrame);
  // 底缘大件虚化件
  rnd = P2.rng(303);
  for (const [sxx, dz, s, kind] of [[-1.05, 5.2, 2.0, 'tree'], [-0.38, 6.7, 1.8, 'bush'], [1.05, 7.2, 2.1, 'tree'], [0.3, 8.2, 1.5, 'bush']]) {
    const p = H.groundAt(sxx, -1); if (!p) continue;
    if (kind === 'bush') bushStack(p.x, p.z + dz, { scale: s, yaw: (rnd() - 0.5) * 0.4 });
    else popup(...K.tree(), { x: p.x, z: p.z + dz, cross: true, scale: s, sway: 0.6 });
  }
  const ring = (x, z, m, y) => H.inReach(x, z, 0.02, y) && !H.inFrame(x, z, m, y);
  RES = 0.75; fillGroups(ring); fillSmall(ring, -36, 44); RES = 1;
}

H.start();

// 启动游戏 HUD（start 之后 hero 存在）
if (!flags.TEST) initGame(H, questHandles);
