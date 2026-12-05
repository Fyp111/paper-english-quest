# 纸境英语 · Paper English Quest

翻开一本立体书，走进一个会动的纸片英语村庄：三张彩色圆毯是三个关卡摊位，
走近发光的字母牌答题，答对纸片世界为你弹起庆祝。

基于开源 Agent Skill [xikhar/papercraft](https://github.com/xikhar/papercraft)（MIT）。
所有画面**纯代码生成**（three.js），无图片素材、无外部服务；发音用浏览器自带 TTS。

## 玩法

- 方向键 / WASD 走动，拖动转视角
- 走到 A / B / C 三个发光圆毯，按 **E**（或点击提示条）开始答题
- **Colors 颜色村** → **Animals 动物场** → **Numbers 数字阶**，每关 4 题
- 题型：看色块/点阵选词 · 听发音选词 · 中文选英文（发音由浏览器 TTS 朗读）
- 答对收一颗星，字母立牌带纸声重新弹起；12 颗星集齐，整个村庄翻页重演

## 运行

```bash
python3 -m http.server 8000
# 浏览器打开 http://127.0.0.1:8000 （Chrome / Edge，桌面端）
```

无构建步骤、无依赖安装。质检渲染（可选，需要 Python + Playwright + Chrome）：

```bash
python3 skills/papercraft/scripts/capture.py . overview "walk=0,0;4,3"
```

## 目录

```
index.html            页面壳 + 纸艺 HUD
scene.js              纸艺世界（自绘：学堂/字母牌/黑板/铅笔/书堆/学生主角）
game.js               题库 + 答题逻辑 + TTS + 庆祝联动
harness.js            上游固定渲染管线（保持原样）
papercraft/           上游库与示例（保持原样）
WORKFLOW.md           内容生产线工作流：如何扩关卡、换主题、质检门槛、踩坑清单
```

## 工作流化

想改成自己的教学内容（别的语言、数学、成语故事）？按 `WORKFLOW.md` 的
7 步走：写题 → 写 spec → 加摊位 → 设计 pieces → 质检 → 验证 → 发布。
渲染代码一行不用动。

## License

MIT（继承上游 xikhar/papercraft 的 MIT 协议）
