# 云海弈境 · 灵霄初启

一款可以离线游玩的国风自走棋。64 位弈子以立体模型登场。你和七名电脑弈师共用一套卡池，从第一轮野怪战开始组队，争夺最后的胜利。

**[下载单文件游戏 Yunhai.html](https://github.com/wjy244781-lab/jcc/releases/latest/download/Yunhai.html)**　·　[版本发布页](https://github.com/wjy244781-lab/jcc/releases/latest)　·　[模拟报告](docs/simulation.md)

下载后用桌面 Chrome 或 Edge 打开，无需安装、账号或网络。初次游玩，点击“标准对局”可切换至“初入云海”。音乐从首次操作时开始播放，右上角可静音。

![主画面](docs/screens/lobby.webp)

## 3D 赏鉴

大厅下方点击「3D 赏鉴」，或从弈子图鉴、备战期的棋子详情进入。左右拖动旋转，上下拖动调整俯视角，滚轮或加减按钮调整远近。点击头像或按左右方向键切换弈子，可查看待机、行走、普攻和施法动作。返回后原对局进度不变。

![丹曦的实时 3D 模型](docs/screens/showcase.webp)

[施法动作](docs/screens/casting.webp) · [手机赏鉴](docs/screens/showcase-mobile.webp) · [横屏选秀](docs/screens/draft.webp)

## 第一局

1. 在商店招募棋子，拖动到己方半场，或者先点棋子再点目标格。三枚同名同星棋子自动升星。选中上阵棋子可查看技能、装备和售价。
2. 近战放在前排，远程放在后排。点顶部“布阵建议”可预览现有棋子的组合。点对手头像可以侦察对方阵容。
3. 点装备再点棋子穿戴。散件可以两两合成，图鉴提供完整合成表。出售棋子会回收装备，单独卸下每件需 2 金币。
4. 备战不限时。点“开始战斗”自动补齐可上阵的空位并开战。可以暂停、加速、重看或跳过回放。战报展示双方输出、承伤和治疗量。
5. 从第二阶段起，第 4 轮有选秀，第 7 轮对战野怪。2-1、3-2、4-2 选择强化，4-6 让一名棋子觉醒。点击回合号查看本局历程。生命归零后会模拟剩余对局并列出八人最终阵容和名次。

![实机备战画面](docs/screens/formation.webp)

| 桌面操作 | 作用 |
| --- | --- |
| D / F | 刷新商店 / 购买经验 |
| E | 出售指针悬停的棋子 |
| 空格 | 开战、暂停或继续 |
| 右键 | 查看商店或场上棋子的图鉴 |
| Esc | 关闭窗口、取消选中、打开设置 |

## 游戏内容

- 64 名原创棋子，费用从 1 到 6，21 种羁绊。图鉴可切换星级、按费用与羁绊筛选。
- 8 件散件，36 件成装，36 项强化，18 项觉醒，8 种开局奇遇。
- 10 套推荐阵容，带布阵图、核心装备和运营说明。也可以自选最多 10 名目标，商店会标出目标和可升星棋子。
- 7 种人机策略，3 档难度。对战使用 7 列、8 行六边形棋盘，有移动寻路、目标选择、护盾、控制、暴击、治疗和加时。
- 弈师档案、成就、最近 30 场战绩、6 款不同配色的棋盘。模拟充值只写入本地虚拟余额，不发起支付，外观不影响战斗。

![战斗回放](docs/screens/fight.webp)

[棋子图鉴](docs/screens/heroes.webp) · [装备合成](docs/screens/items.webp) · [手机竖屏](docs/screens/mobile.webp)

## 存档与范围

- 每次有效操作后在当前浏览器的 localStorage 自动存档。返回大厅可继续最近一局。战斗中离开会从本轮回放开头继续，结算只计算一次。
- 浏览器隐私模式、清除网站数据、更换浏览器或移动离线文件都可能导致原存档不可用。更新离线包时建议先结束当前对局，使用相同浏览器和文件路径。网页与离线文件的存档互不共享。
- 当前版本为单机浏览器游戏。棋盘、备战席、选秀、觉醒、侦察和布阵预览实时绘制 3D 模型，商店卡牌、战报及图鉴列表保留插画头像。没有真人匹配、云端账号、跨端同步或真实支付。手机系统的文件预览器可能不执行脚本，建议通过网页访问。兼容性测试使用桌面 Chrome 和模拟触屏视口，未覆盖真机或其他浏览器内核。
- 优先使用 WebGL 2。设备无法创建 WebGL 2 上下文时，会自动使用软件渲染同一套模型。软件渲染会简化光照、阴影和赏鉴粒子效果，较慢的设备可在设置中关闭「环境动效与战斗特效」。

## 本地运行和验证

源码开发使用 Node.js 20 或更高版本。浏览器运行时零外部请求。直接打开源码目录里的 index.html 可能受到本地模块限制，离线游玩请使用构建出的单文件。

```bash
npm ci
npm start
# 访问 http://127.0.0.1:4183
```

```bash
npm test
node scripts/simulate.mjs 120
npm run build
npm run test:browser
# 在 Linux 或 macOS 强制关闭 WebGL，再跑一局
WEBGL=0 npm run test:browser
```

浏览器测试会打开 dist/Yunhai.html，需要本机安装 Chrome 或 Chromium。可通过 CHROME_PATH 指定浏览器路径，设置 SCREENSHOTS 目录保存测试截图。运行 npm run build 可重新生成内嵌美术、字体、音乐和代码的离线文件。

| 目录 | 内容 |
| --- | --- |
| game/content.js | 棋子属性、技能、羁绊及装备数据 |
| game/combat.js | 固定步长战斗和回放事件 |
| game/match.js、game/ai.js | 回合、经济、卡池和人机决策 |
| ui/ | 大厅、战场、回放、图鉴、操作和本地档案 |
| ui/heads.js、ui/sculpt.js、ui/arsenal.js | 五官与发饰、服装与身形、武器与背饰 |
| ui/figures.js、ui/rig.js、ui/stage.js | 网格合批、骨骼姿态、3D 场景与相机 |
| ui/studio.js、ui/raster.js | 赏鉴阴影与粒子、软件光栅化 |
| tests/ | 规则测试、模型验证、存档检查和 Chrome 端到端测试 |

## 资料与素材

[玩法调研与设计取舍](docs/research.md)记录了参考资料和本作的独立设计。3D 棋子由代码建模，使用 [Three.js](https://threejs.org/) 渲染，随附 [MIT 许可](assets/Three-LICENSE.txt)。背景及图集使用内置 ImageGen 生成，见[美术提示词记录](docs/art-direction.md)。音乐由 Sound 生成，界面和战斗提示音由 Web Audio 播放。标题使用 [Ma Shan Zheng](https://github.com/google/fonts/tree/main/ofl/mashanzheng) 字体子集，随附 [SIL Open Font License](assets/MaShanZheng-OFL.txt)。
