# 纸境英语 · Paper English Quest

翻开一本立体书，走进一个会动的纸片英语村庄：彩色圆毯是关卡摊位，
走上圆毯自动开始答题，答对纸片世界为你弹起庆祝。

基于开源 Agent Skill [xikhar/papercraft](https://github.com/xikhar/papercraft)（MIT）。
所有画面**纯代码生成**（three.js），无图片素材、无外部服务；发音用浏览器自带 TTS。

## 玩法

- 方向键 / WASD 走动（移动端虚拟摇杆），拖动转视角
- 走上发光圆毯**自动弹出答题**（无需按键），每关连答 4 题不出界面
- 题型：看色块/点阵选词 · 听发音选词 · 中文选英文（TTS 朗读）
- 答对收星、字母立牌纸声弹起；关卡通关有庆祝卡指引下一站，星星集齐全村翻页重演
- 当前内置 5 关（Colors / Animals / Numbers / Food / Body），**关卡可随时扩展**

## 课程编辑器（动态扩展关卡）

浏览器打开 **`editor.html`** 即可可视化增删关卡和题目：

- **🎮 应用到本机**：存入 localStorage，同设备打开游戏立即生效（备课/试玩）
- **⬇️ 导出 levels.json**：替换仓库文件并 push，全设备上线（动态运营）
- 游戏读数据优先级：本机编辑版 > `levels.json` > 内置兜底；场景圆毯/字母牌随关卡数自动生成（上限 8 关）

## 运行

```bash
python3 -m http.server 8000
# 浏览器打开 http://127.0.0.1:8000 （Chrome / Edge；iPad Safari 已适配触屏）
```

无构建步骤、无依赖安装。质检渲染（可选，需要 Python + Playwright + Chrome）：

```bash
python3 skills/papercraft/scripts/capture.py . overview "walk=0,0;4,3"
```

## 目录

```
index.html            页面壳 + HUD + 关卡数据动态加载器
scene.js              纸艺世界（自绘：学堂/字母牌/黑板/铅笔/书堆/学生主角）
game.src.js           游戏源码（答题逻辑/TTS/庆祝联动）→ 构建为 game.js
levels.json           ★ 关卡数据（单一事实源，加关不改代码）
editor.html           ★ 课程编辑器
harness.js            上游固定渲染管线（保持原样）
papercraft/           上游库与示例（保持原样）
WORKFLOW.md           内容生产线工作流：如何扩关卡、换主题、质检门槛、踩坑清单
```

## 工作流化

想改成自己的教学内容（别的语言、数学、成语故事）？两条路：

- **快速路径**：`editor.html` 编辑 → 导出 `levels.json` → push。2 分钟，不动代码。
- **深度路径**（换主题/新世界）：按 `WORKFLOW.md` 走写题 → 写 spec → 加摊位 →
  设计 pieces → 质检 → 验证 → 发布。渲染代码一行不用动。
