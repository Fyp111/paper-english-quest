# WORKFLOW — 纸境英语 · 内容生产线工作流

本项目基于开源 Agent Skill [xikhar/papercraft](https://github.com/xikhar/papercraft)（MIT），
把「英语教学内容 → 立体书闯关世界」的整个生产过程流程化。任何人（或 AI 编程助手）
按本文件走，就能在不动渲染代码的情况下扩充关卡、换主题、出新世界。

## 架构分工（数据 / 模型 / 逻辑 / 表现 分离）

```
index.html        页面壳 + 纸艺 HUD 样式（表现）
harness.js        上游固定渲染管线（不动它）
papercraft/lib/   上游库：纸材质/铰链/光影/音效（不动它）
scene.js          世界：调色板、地面、pieces、hero、关卡摊位（表现+数据装配）
game.js           题库 LEVELS、答题逻辑、TTS、庆祝联动（逻辑+数据）
WORKFLOW.md       本文件：生产线说明
```

## 标准工作流（新增一个关卡 / 主题）

1. **写题** — 在 `game.js` 的 `LEVELS` 里加一个关卡对象：
   `{ id, name, zh, quests: [...] }`，每题三种题型：
   - `look`（`swatch` 色块 或 `dots` 点阵）看图选词
   - `listen`（TTS 读词）听音选词
   - `zh2en`（中文提示）选英文
   每关 4 题；答案 = `q.speak || q.word`，选项打乱由 game.js 自动处理。

2. **写 spec**（papercraft 方法第 3 步）——在 scene.js 顶部注释里记录：
   BRIEF / PALETTE（8-12 个 hex，从主题派生）/ LIGHT / LENS / GROUND / LAYOUT /
   MOTION / LIFE / TYPES / SOUND / BANNED / QA。

3. **加摊位** — `QUESTS` 数组加一项 `{ level, x, z, mat }`（圆毯位置与颜色），
   `buildWorld()` 里给新 level 配主题小景（黑板/书堆/动物/铅笔等，见现有三关）。

4. **设计 pieces**（只做本主题特有的东西）——新 piece 是「轮廓 + 分层印画」函数，
   返回 `[pts, paint]`：
   - 简单方牌/立牌：`P2.fromDrawing(...)` 描轮廓 + `P.draw` 画分层
   - 组合件：`layeredCard([...])` 多层卡
   - 自然物（树/灌木/石）直接用 `EX.*` 参数化构造器换色，不重造
   结构类型（十字插槽/盒折/平台）见上游 `references/structures.md`。

5. **质检**（必须跑，不通过不合入）：
   ```bash
   # 无头渲染 + 主角穿模检查 + 页面报错检查
   python3 skills/papercraft/scripts/capture.py . overview "walk=0,0;4,3"
   # 看帧：frames/overview.png 与 frames/walk.png，按 SKILL.md 第 8 节清单核对
   ```
   硬门槛：`hero: no card cuts into another`；无 page error；帧内无天空/地平线。

6. **验证玩法** — 本地起服务人工过一遍：
   ```bash
   python3 -m http.server 8000   # 打开 http://127.0.0.1:8000
   ```
   检查：TTS 朗读、答题计分、字母牌弹起庆祝、全通关的世界重演。

7. **发布** — commit + push（GitHub Pages 可直接开 index.html 服务）。

## 已踩过的坑（改代码前先读）

- `P2.fromDrawing(...)` 返回**纯点数组**，当 piece 用必须包成 `[pts, paint]`
  再传 `popup`（或 `popup(pts, paint, opts)` 不 spread）。直接 spread 会把
  每个点变成一个参数 → `.for is not iterable`。
- `makeCard` 的裁剪参数名是 `geomPts`（不是 `cut`）。
- profile 卡（`ry=-π/2`）厚度沿**世界 x**，背面卡（`ry=π`）厚度沿**世界 z**；
  排穿模时按这个方向错层，别挪错轴。
- 头部侧面卡必须用 `cut`（band 裁剪）裁掉与衣领/帽檐重叠的部分。
- `const` 声明必须在 `buildWorld()` 调用之前（函数声明提升，TDZ 会炸）。
- 单实例：`createLife` 只能建一个；`H.start()` 之后才能 `initGame`。
- capture.py 的 web root 要是含 `lib/` 的目录：本项目在项目根跑
  `capture.py .`；跑官方模板则是 `capture.py skills/papercraft/assets --page templates/popup-3d/index.html`。
- iOS/无 TTS 环境：`speechSynthesis` 已 try/catch 兜底，页面不崩。
