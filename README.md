# 云海弈境 · S13 双城传说Ⅱ

一款可以离线游玩的国风自走棋。63 位弈子以立体模型登场。你和七名电脑弈师共用一套卡池，从第一轮野怪战开始组队，争夺最后的胜利。

**[安卓安装包](https://github.com/wjy244781-lab/jcc/releases/latest/download/Yunhai.apk)**　·　**[离线网页](https://github.com/wjy244781-lab/jcc/releases/latest/download/Yunhai.html)**　·　[版本发布页](https://github.com/wjy244781-lab/jcc/releases/latest)　·　[模拟报告](docs/simulation.md)

[S13 规则说明与核对方法](docs/season-13.md) · [羁绊图鉴](docs/screens/traits.webp) · [锻炉与赛恩](docs/screens/forge.webp)

## 开始游戏

- 安卓手机上打开下载的 `Yunhai.apk`，按系统提示安装后点「云海弈境」。支持横竖屏，推荐横屏。游戏包含全部资源，无需网页服务器。详见[安卓构建与安装](docs/android.md)。
- 电脑上用 Chrome 或 Edge 打开下载的 `Yunhai.html` 即可离线游玩。直接打开仓库中的 `index.html` 可能无法加载模块。
- 从源码启动时在项目根目录执行 `npm ci` 安装依赖，再执行 `npm start`。浏览器打开 [http://127.0.0.1:4183/](http://127.0.0.1:4183/)。关闭服务请在该终端按 Ctrl+C。切换本地端口可运行 `PORT=4184 npm start`。

三种入口各自保存进度。初次游玩，点击「标准对局」可切换至「初入云海」。音乐从首次操作时开始播放，设置中可静音。

![主画面](docs/screens/lobby.webp)

## 人物画册和玩法手册

大厅打开「弈子图鉴」，默认显示 63 张新头像。点「全身图」批量切换，搜索本名、别名、技能或羁绊，用费用和羁绊筛选。点右侧的全身像即可放大，用左右箭头或横向滑动翻页。赏鉴页顶部可在头像、全身像和 3D 模型间切换。

![六费全身图](docs/screens/figures.webp)

图鉴的「玩法」页收录 [jincc.txt](resource/jincc.txt) 全部 8 章，可按章节阅读或检索。强化页可以按白银、黄金、棱彩和历史记录筛选。

在「弈子图鉴 → 装备」或对局中「装备栏」的书本按钮打开装备百科。上方五个分类可以直接跳到对应位置，滚动时保留选中的装备。点散件可查看十种搭配，点成装能反查材料和光明版。搜索旁的方格按钮打开合成表。全局搜索支持装备名、散件、效果、英雄、羁绊、强化与异常突变。图标取自提供的截图，名称和效果按 S13 资料显示。其他赛季的汲取剑、虚空之杖等名称可以搜到对应合成位置的 S13 装备。

本次装备图集包括 36 件光明装备、21 件神器、基克的先驱及 9 件道具。47 个图标直接使用提供的截图，17 件光明装备沿用本赛季普通成装的图案并加上截图中的金框，3 件道具换色区分。其余 13 件神器保留已有图标。导入命令和四张源图的先后顺序见 [import-relics.mjs](scripts/import-relics.mjs)。

[纹章实机截图](docs/screens/emblems.webp) · [梅尔的全身像](docs/screens/illustration.webp) · [玩法手册](docs/screens/manual.webp)

装备与羁绊图标共用[提供的 S13 纹章图鉴](assets/s13-emblems.png)。金铲铲和金锅锅各能合成 8 枚，另有 6 枚不可合成，包括[炼金男爵纹章](docs/screens/chem-baron.webp)。可通过纹章自选或随机纹章奖励获得。

上阵六位炼金男爵，再给另一名棋子装备纹章即可激活[七炼金](docs/screens/baron-board.webp)。每次玩家对战获得 30 微光，三连败起每次获得 100。每累计 100 微光可进[黑市](docs/screens/baron-market.webp)选装备，也可跳过并保留微光，让每位炼金男爵增加 220 最大生命值。

棋盘左上方的[炼金计量瓶](docs/screens/shimmer.webp)显示羁绊人数、当前微光、已累积的生命加成和距下一次黑市所需的微光。切换到装备或强化页也能看到。

有至少 800 微光时，领取任意一件[黑市装备](docs/screens/cashout.webp)可额外获得 10000 金币，仍只花费 100 微光。跳过黑市不发这笔金币。

攒到 600 微光后可从黑市第三项领取[高维传家宝](docs/screens/heirloom.webp)。携带者在场时，每 4 秒传送一名随机三星五费棋子。援军会使用自己的技能，战斗结束后离场。

玩家[商店](docs/screens/payout.webp)从左到右按费用升序显示，同费棋子保留抽取顺序。购买后空位保留到刷新，棋盘与备战席的站位由你安排。

## 3D 赏鉴

v1.7.0 参照项目内的 63 张全身像细化了人物、机甲和猛兽。选金克丝，点左侧眼睛图标切换面部特写，拖动可查看眼神、发丝和侧脸。切回全身，拖到侧后方能看到三股编辫和弹药腰带，点击「普攻」看她从单手侧扛切换到双手托炮。选盖伦可查看双手举剑，选沃里克可查看鬃毛、化学管路和足爪。角色采用风格化低多边形造型，极近距离能看到发束和衣褶的棱面。

[观看 23 秒实机演示](https://github.com/wjy244781-lab/jcc/releases/download/v1.7.0/Yunhai-1.7.mp4) · [查看建模与动作说明](docs/art-direction.md)

![金克丝的 3D 模型](docs/screens/showcase.webp)

金克丝的[可编辑 Blender 工程](art/jinx/Jinx.blend)已打包贴图，动作编辑器中可切换 `idle`、`walk`、`attack`、`cast`。也可直接下载[带动画的角色 GLB](art/jinx/Jinx.glb)和[独立鲨鱼炮 GLB](art/jinx/Fishbones.glb)。[制作和重新烘焙说明](art/jinx/README.md)包含网格、贴图与游戏接入方式。

大厅下方点击「3D 赏鉴」，或从弈子图鉴、备战期的棋子详情进入。左右拖动旋转，上下拖动调整俯视角，滚轮或加减按钮调整远近。点击头像或按左右方向键切换弈子，可查看待机、行走、普攻和施法动作。返回后原对局进度不变。

### 看施法特效

在「全部费用」里选择「6 费」，点击「施法」，再用底部左右箭头切换维克托、梅尔和沃里克。保留施法模式就能连续看三人的招式。切回「全部费用」也可以看金克丝的三段武器轮换、塞薇卡的四种结果，以及双形战士的前后排技能。

![梅尔的魔法导管](docs/screens/casting.webp)

从一费到六费，法阵半径、光轨层数、粒子数量和持续时间逐级增加。实战中地面法阵铺在棋子下方，弹道跟随记录的目标，贴身光翼随棋子移动。多人同时施法时会减少部分粒子，血条和数字保持在特效上层。若要关闭对局中的动态特效，在设置中取消勾选「环境动效与战斗特效」。

[维克托的混乱风暴](docs/screens/viktor.webp) · [沃里克的鲜血追猎](docs/screens/warwick.webp) · [实战施法](docs/screens/cast-mobile.webp) · [手机赏鉴](docs/screens/showcase-mobile.webp) · [横屏选秀](docs/screens/draft.webp)

## 第一局

1. 在商店招募棋子，拖动到己方半场，或者先点棋子再点目标格。三枚同名同星棋子自动升星。选中上阵棋子可查看技能、装备和售价。
2. 近战放在前排，远程放在后排。点顶部“布阵建议”可预览现有棋子的组合。点对手头像可以侦察对方阵容。
3. 玩家开局有 200 金币和 1 个永久金制拆卸器。先点装备，再点己方棋子即可穿戴。点棋子后可以单件卸下，也可以选「全部拆卸」。操作免费，次数不限。出售棋子时装备会回到背包。
4. 备战不限时。点“开始战斗”自动补齐可上阵的空位并开战。战斗可以暂停、加速或跳过。结算后自动进入下一轮，遇到强化、选秀或突变时等待选择。点顶部战报查看双方输出、承伤和治疗量，同一页面内可以重看上一轮。
5. 从第二阶段起，第 4 轮有选秀，第 7 轮对战野怪。2-1、3-2、4-2 选择强化，4-6 为一名棋子选择异常突变。点击回合号查看本局历程。生命归零后会模拟剩余对局并列出八人最终阵容和名次。

### 棋盘操作

浮岛采用固定视角的地形底图，棋子、小小英雄和战斗特效实时绘制。选中或拖动棋子时显示六边格。战斗中商店收起，仍可看到石板备战席上的棋子。

- 左侧可切换羁绊、装备、海克斯强化。装备栏按种类叠放，点两次同一组散件可确认合成。右键点装备查看详情，或点书本按钮打开百科。右上角箭头可收起商店。
- 备战、战斗中和战斗暂停时均可换装。鼠标可拖动装备，触屏可以点装备后点棋子。战斗时打开装备栏，下方会出现固定头像，方便选择正在移动或已阵亡的棋子。阵亡棋子不会因换装复活。
- 换装影响之后的战斗。已造成的伤害保持不变，最大生命值变化时保留生命比例。开战时触发的召唤、护盾和位移等效果不会补发。重看战斗时不能改装备。
- 右侧头像圆环显示剩余生命，自己为金色。点顶部双剑按钮切换排名与战斗统计，再选输出、承伤或治疗。伤害条的橙、蓝、白分别表示物理、魔法与真实伤害。竖屏时点右侧按钮展开统计。
- 右键点击棋盘，蓝色小小英雄「云团」会跟随落点移动。触屏下先取消棋子或装备选择，再点空地。移动不会占格或改变战斗目标。橙色「霞团」仅在弈师对战出现。
- 选中或拖动棋子查看开场射程，双形战士会随前后排位置调整。随机装备可能使实际射程变化。选装备时，金色标签表示即将合成。头顶图标随棋子的实时装备更新。
- 强化图标显示在海克斯柱上方。悬停查看简述，点击查看详情。点己方宝石盒打开强化栏，点对方宝石盒侦察。竖屏时两根柱子都在左边，对方在上。
- 回合结束时，存活棋子向落败方发出弹道，生命条显示结算预览。玩家和人机战败固定扣 4 点，平局双方各扣 4 点，野怪战同样适用。回血与濒死保护另行结算。跳过和重看不会重复扣血。在设置中关闭「环境动效与战斗特效」可以跳过这段动画。

![棋盘、分段血条和海克斯柱，测试存档](docs/screens/live-board.webp)

[战斗换装](docs/screens/live-refit.webp) · [强化选择](docs/screens/hex-choice.webp) · [光明装备](docs/screens/radiant.webp) · [奥恩神器](docs/screens/artifact.webp)

![后期阵容预览，测试存档](docs/screens/formation.webp)

[扣血画面](docs/screens/life.webp) · [手机横屏](docs/screens/landscape.webp) · [海克斯强化](docs/screens/augment.webp)

| 桌面操作 | 作用 |
| --- | --- |
| D / F | 刷新商店 / 购买经验 |
| E | 出售指针悬停的棋子 |
| 空格 | 开战、暂停或继续 |
| 棋盘右键 | 指挥小小英雄移动 |
| 商店、备战席或装备栏右键 | 打开对应图鉴 |
| Esc | 关闭窗口、取消选中、打开设置 |

## 游戏内容

- 按用户提供的国服标准模式 13.8 资料接入 63 名棋子，费用从 1 到 6，37 种羁绊。图鉴可切换星级、按费用与羁绊筛选。
- 205 条装备及道具记录，55 种合成配方覆盖 36 件普通成装、16 枚可合成纹章和 3 件冠冕。另有光明装备、神器、辅助装和黑市奖励等。
- 306 条赛季末强化记录中，303 条参加标准模式候选，1 条停用、2 条限狂暴模式，另有 9 条早期记录供查阅。65 项异常突变，15 种开场奇遇。
- 12 套推荐阵容，带布阵图、核心装备和运营说明。也可以自选最多 10 名目标，商店会标出目标和可升星棋子。
- 7 种人机策略，3 档难度。对战使用 7 列、8 行六边形棋盘，有移动寻路、目标选择、护盾、控制、暴击、治疗和加时。
- 弈师档案、成就、最近 30 场战绩、6 款不同配色的棋盘。模拟充值只写入本地虚拟余额，不发起支付，外观不影响战斗。

![战斗回放](docs/screens/fight.webp)

[棋子图鉴](docs/screens/heroes.webp) · [装备合成](docs/screens/items.webp) · [手机竖屏](docs/screens/mobile.webp)

## 存档与范围

- v1.8.2 可继续 v1.5.0 至 v1.8.1 的对局。旧存档补发金制拆卸器，保留原有金币。如果存档停在旧版战斗中，从下一轮起可以实战换装。更早版本的装备和强化编号不同，未完成的对局需用原版本续玩。弈师档案、目标阵容、模拟余额、外观及成绩继续保留。

- 每次有效操作后在当前浏览器的 localStorage 自动存档。返回大厅可继续最近一局。新版战斗中返回大厅后，可从最近的存档时刻继续。结算只计算一次。重载页面后仍保留上一轮的战报，完整动画仅在页面内保留一轮。
- 浏览器隐私模式、清除网站数据、更换浏览器或移动离线文件都可能导致原存档不可用。更新离线包时建议先结束当前对局，使用相同浏览器和文件路径。网页与离线文件的存档互不共享。
- 当前版本为安卓及网页单机游戏。棋盘、备战席、选秀、异常突变、侦察和布阵预览实时绘制 3D 模型，商店卡牌、战报及图鉴列表保留插画头像。没有真人匹配、云端账号、跨端同步或真实支付。安卓文件预览器可能不执行脚本，推荐使用 APK。本版已在桌面 Chrome、模拟触屏视口和软件渲染下验证，安卓包已完成签名、对齐和资源检查。尚未覆盖安卓真机或其他浏览器内核。
- 优先使用 WebGL 2。设备无法创建 WebGL 2 上下文时，会自动使用软件渲染同一套模型。软件渲染会简化光照、阴影和赏鉴粒子效果，较慢的设备可在设置中关闭「环境动效与战斗特效」。

## 安卓打包

[查看完整环境、签名和验证说明](docs/android.md)。在已安装 Node.js 20+、JDK 17 或 21、curl、zip 和 unzip 的 Linux x64 开发机上，首次构建可运行以下命令。

```bash
npm ci
npm run android:setup
npm run apk
npm run test:apk
```

后续修改游戏后运行 `npm run apk` 即可同时生成 `dist/Yunhai.apk` 和 `dist/Yunhai.html`。再次安装同包名应用时，要使用同一签名。请保管好本机签名目录，切勿提交到 Git。

![v1.2.0 的 Android 16 模拟器横屏对局](docs/screens/android.webp)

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
npm run build:web
npm run test:resources
npm run test:equipment
npm run test:board
npm run test:island
npm run test:browser
npm run test:effects
# 在 Linux 或 macOS 强制关闭 WebGL，再跑一局
WEBGL=0 npm run test:browser
WEBGL=0 npm run test:effects
```

运行 `npm run build:web` 可生成静态网站。将 `dist/web/index.html` 和命令最后输出的同名版本目录一起放在网站根目录。先上传资源目录再切换首页，版本目录可长期缓存，首页需重新验证。

浏览器测试会打开 dist/Yunhai.html，需要本机安装 Chrome 或 Chromium。可通过 CHROME_PATH 指定浏览器路径，设置 SCREENSHOTS 目录保存测试截图。运行 npm run build 可重新生成内嵌美术、字体、音乐和代码的离线文件。

| 目录 | 内容 |
| --- | --- |
| game/content.js、game/season-data.js、game/season-items.js | 赛季资料、升星与装备数据 |
| game/spells.js、game/traits.js、game/season.js | 棋子技能、羁绊、跨回合成长与赛季奖励 |
| game/combat.js | 固定步长战斗和回放事件 |
| game/augment-effects.js、game/augments.js、game/mutations.js | 符文战斗和跨回合奖励、异常突变 |
| game/gear.js、game/gear-effects.js | 道具、合成、装备被动 |
| game/match.js、game/ai.js | 回合、经济、卡池和人机决策 |
| ui/ | 大厅、战场、回放、图鉴、操作和本地档案 |
| ui/heads.js、ui/sculpt.js、ui/arsenal.js | 五官与发饰、服装与身形、武器与背饰 |
| ui/companions.js、ui/spirit.js、ui/life-fx.js | 小小英雄、移动、回合伤害与血量预览 |
| ui/spire.js、ui/nameplate.js、ui/stride.js | 海克斯强化、头顶装备与行走轨迹 |
| ui/figures.js、ui/rig.js、ui/stage.js | 网格合批、骨骼姿态、3D 场景与相机 |
| ui/studio.js、ui/raster.js | 赏鉴阴影与粒子、软件光栅化 |
| tests/ | 规则测试、模型验证、存档检查和 Chrome 端到端测试 |

## 重建资源

运行 `npm run resources` 可重新导入本地 PNG、玩法手册及装备表并核对技能与羁绊说明。首次转换图片需要 FFmpeg 和 libwebp。已生成的网页资源在仓库中，普通启动或构建无需重新转换。人物数值和复杂规则由代码实现，修改原文后需同步检查对应逻辑。

## 资料与素材

[玩法调研与设计取舍](docs/research.md)记录了参考资料和本作的独立设计。3D 棋子由代码建模，使用 [Three.js](https://threejs.org/) 渲染，随附 [MIT 许可](assets/Three-LICENSE.txt)。本版头像与全身图来自项目的 [resource](resource) 目录，按费用、编号和姓名绑定。游戏背景和早期图集的制作记录见[美术说明](docs/art-direction.md)。音乐由 Sound 生成，界面和战斗提示音由 Web Audio 播放。标题使用 [Ma Shan Zheng](https://github.com/google/fonts/tree/main/ofl/mashanzheng) 字体子集，随附 [SIL Open Font License](assets/MaShanZheng-OFL.txt)。
