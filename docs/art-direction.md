# 云海弈境 · 美术生成记录

## v1.9.0 角色与动画

这一版改动金克丝以外的 62 名弈子。按[项目原画](../resource/S13_双城传说Ⅱ)调整人体尺寸、面部曲线、眼妆、发束、服装、机械关节、毛簇与武器。眼睛可见的角色随骨骼动作眨眼、转动视线。角色使用同一套 19 骨骨架，姿态、步态和持械分开控制。金克丝沿用自己的骨架、贴图和发辫系统。

| 场景 | 每人三角面范围 | 平均三角面 |
| --- | ---: | ---: |
| 赏鉴、动画 GLB | 21,026–64,912 | 51,504 |
| 棋盘、备战席 | 8,854–22,594 | 16,947 |

建模代码根据角色数据生成网格，Blender 在关节局部空间采样遮蔽。角色的底色、面部色彩和装饰写入顶点，赏鉴使用 2048 像素材质图集。游戏按需构造网格，缓存两档精度。GLB 从同一网格和绑定导出，导入 Blender 后添加摄影棚与灯光并保存可编辑工程。四段动作名称为 `idle`、`walk`、`attack`、`cast`。不同角色共享部分衣装版型和动作骨架，近看部分发束、硬甲仍有棱面，极端姿势可能发生穿插。

### 从源码重建

在仓库根目录使用 Node.js 20 以上版本，安装依赖后运行以下命令。完整流程需要 Blender 4.5 和 Chrome，默认从 PATH 查找 blender，可以用 CHROME_PATH 指定 Chrome。

```bash
bash scripts/atelier-batch.sh all
node scripts/atelier-check.mjs
node scripts/atelier-views.mjs dist/atelier/new
npm run build
npm run test:atelier
```

只改动作时可执行 `node scripts/atelier.mjs glb 4 20` 重新导出指定编号，再用 `blender -b -t 8 --python-exit-code 1 -P scripts/atelier-blender.py -- render 4 20` 更新两份工程和渲染。修改造型后需要先重新烘焙。导出编号从 0 开始，53 为金克丝。

对比册需要原先版本的正面和面部截图，位于对比册压缩包中的 `before` 子目录。复制该目录到 `dist/atelier/before` 后，运行 `node scripts/atelier-review.mjs` 生成离线对照页。旧版只展示正面和面部，新版包括 11 种游戏渲染和一张 Cycles 渲染。

## v1.7.0 造型和动作

以 [全身像和头像](../resource/S13_双城传说Ⅱ) 为参考，按角色制作关节局部坐标中的立体网格。63 名棋子每名有 6,512 至 24,784 个三角面，平均约 13,359 个。发束、武器和配饰均可旋转查看。面部用贴合脸部曲面的眼睑和虹膜，金克丝、爆爆和俄洛伊的发辫由三股发束交叠构成。衣装模块 `regalia.js` 生成披风、缝边和各角色的配饰，机甲与猛兽在 `chassis.js` 中增加机械关节、背架、管线与毛簇。

`rig.js` 使用 19 个关节。新增双脚踝、裙摆和发梢。走路时 `footwork.js` 以靴底和足爪的实际前后长度补偿旋转导致的高度变化，再从落脚点反算膝盖。持械动作以主手和副手的握点为约束，切换赏鉴动作时以四元数插值衔接。模型没有完整的布料碰撞模拟，挥砍和旋转到极端角度时可能有局部穿插。

赏鉴的 WebGL 渲染先从光源和相机各绘制一次深度，再计算投影与接触阴影。棋盘保留每个角色一次绘制。两种渲染路径都计算眨眼、披风波动和发梢权重，软件渲染使用简化光照。视频通过浏览器逐帧推进录制，采用准备好的后期对局存档，无音轨。录制帧率不能代表手机实际帧率。

## v1.6.0 角色与棋盘

用项目中的 S13 全身像确定 63 名弈子的体型、轮廓和配饰。身体与服装由 `anatomy.js`、`sculpt.js`、`cuts.js` 和 `chassis.js` 构建。面部、发型、头饰分别由 `heads.js` 和 `headpieces.js` 构建。`arsenal.js` 提供武器与背饰。角色使用共享的 15 关节骨架，长枪类角色根据握点反解肘部姿势，服饰与头发跟随关节。材质区分皮肤、金属、头发和发光部件。较大的动作仍可能出现衣物穿插。

`stride.js` 根据录像的格子和时间插值，短距离连续移动时平滑转弯，突进单独计算弧线。两只云兔由 `spirit.js` 建模，耳朵、尾巴与脚单独运动。回合伤害从录像读取，并在存档副本上按实际结算规则预览生命。

## S13 角色资源

v1.5.0 使用项目提供的 63 张头像和 63 张全身像，按棋子编号一一映射。PNG 保持原始尺寸与比例，构建资源采用 WebP。头像应用在商店、排行榜、战报、档案和图鉴，全身像可从图鉴放大观看。模型的衣料、内衬、发色和金属等配色参照全身像逐一设置。棋盘沿用立体网格和骨骼，头饰、服装轮廓和武器造型与插画有差异。

## 早期 3D 角色

v1.1.0 的 64 位弈子由代码构建。角色按身形、阵营配色、发型、服装剪裁、武器和背饰组合，共用 14 个关节的骨架和部分服装版型。每位弈子的独立网格包含 2,704 至 12,300 个三角面，平均约 9,830 个。游戏按棋子编号缓存网格，每个同名副本单独驱动关节。角色身体、五官和武器均可从背面查看，没有把角色原画投射到几何体上。

赏鉴界面的光源为冠饰、翅膀、武器投射动态阴影。施法时粒子从双手附近散开，经过模型背面的粒子会被遮住。棋盘以每名棋子一次绘制的方式控制开销，战斗中的技能范围和伤害提示按事件时间叠加。关闭 WebGL 后仍可通过软件深度缓冲渲染这些网格。

## 早期插画资源

背景和头像使用内置 ImageGen。以下按资源文件名列出生成提示词。头像按 4 × 4 等分用于游戏的图集。

## splash

Use case: stylized-concept. Create a spectacular original AAA Chinese fantasy videogame panoramic key art, widescreen cinematic 16:9, high-end hand painted illustration, painterly edges, intensely beautiful luminous mineral teal jade greens and warm apricot light, misty sunlit sky. No typography, no UI. Hero composition: from center-right a gigantic whimsical, noble, protective Eastern celestial dragon with a white flowing cloud-like mane, bright turquoise jade scales, curling golden antler horns, very expressive glowing teal eyes, fluttering whiskers, elegant long serpentine body looping in the upper right, leans toward a tiny lone red-cloaked black-haired wandering swordsman seen from behind perched on a rocky floating clifftop at 57 percent width, their gazes meet. Dragon face huge and vivid at 71 percent across, 40 percent down. An amber glowing small magical floating diamond between them. Monumental scale, moving golden leaves, little cranes, atmospheric clouds and waterfalls. A distant tall ancient tiered Chinese pagoda on a floating mountain near center, a lake of clouds, luminous ivory golden peach late-afternoon sun breaking through in center. Layered silhouettes of dark blue-green cliffs and windswept pine tree framing the far left, leftmost 39% relatively dark tranquil negative space for later title overlay, no major subjects on left side. Rich dark teal foreground edges, joyful high contrast, bold cinematic lighting, texture like finely detailed oil and gouache, sumptuous appealing art direction. No written language, no logo, no border, no calligraphy, no text.

## field

Use case: stylized-concept. Panoramic 16:9 gorgeous hand-painted fantasy strategy video game battle arena background. View from steeply overhead at a symmetrical empty very broad rectangular dark turquoise jade stone platform floating in a bright sea of clouds. Flat smooth worn jade surface occupies the middle 68 percent width and 78 percent height, aligned perfectly with the image frame. Very faint inlaid concentric bronze Chinese celestial circles and an abstract phoenix medallion at the center. Absolute absence of tiles and grid. Intricate gold and carved stone trim on the edges. Two sculptural small stone lanterns with gently glowing golden flames and two twisting windswept pine trees on rocks frame both left and right sides, tiny gold falling leaves. Show distant misty mountains and waterfalls, clouds blend from deep teal at bottom to pale aqua blue with peach sunlight at top. Eastern Chinese xianxia style, clean warm edge light, painterly, very high end game environment concept art. Center must be completely empty and uncluttered for playing, dark desaturated jade. No people, no lettering, no characters, no board game pieces, no UI.

## heroes0

Use case: game art sprite sheet. Square image 1:1. EXACT GRID of SIXTEEN distinct highly polished premium Chinese fantasy hero portraits. EXACTLY 4 columns AND 4 rows, sixteen equal SQUARE panels, seamless edge to edge NO margins, NO gaps, NO lines, NO frames. Each individual square is a separate, beautiful richly illustrated character close-up, head and shoulders, face fully centered in its own square. Original xianxia fantasy video game hero card art, vibrant saturated individual elemental magic backgrounds, expressive, dramatic, attractive diverse faces, dynamic wind-swept hair, strong rim light, delicate gold costume details, painterly stylized anime with realistic shading and luminous color, legible silhouettes. Row 1: teal young male swordsman, jade-green female flute player, flowing white-bearded tao sage, mysterious green swordswoman under a bamboo hat. Row 2: green-armored mature male general, elegant male green dragon spirit, red-feather woman archer, red short-haired young male martial artist. Row 3: scarlet dancer woman, red-haired male halberdier, red ornate female general, golden red phoenix goddess. Row 4: little blue fish creature with fins, ocean-blue long haired woman, seashell-armored burly man, aqua tide male sorcerer. Ensure a very exact four-by-four square grid. NO text, no typography, no logos, no symbols, no UI.

## heroes1

Use case: game art sprite sheet. Square image 1:1. EXACT GRID of SIXTEEN distinct highly polished premium Chinese fantasy hero portraits. EXACTLY 4 columns AND 4 rows, sixteen equal SQUARE panels, seamless edge to edge NO margins, NO gaps, NO lines, NO frames. Each individual square is a separate, beautiful richly illustrated character close-up, head and shoulders, face fully centered in its own square. Original xianxia fantasy video game hero card art, vibrant saturated individual elemental magic backgrounds, expressive, dramatic, attractive diverse faces, dynamic wind-swept hair, strong rim light, delicate gold costume details, painterly stylized anime with realistic shading and luminous color, legible silhouettes. Row 1: white-haired mermaid, regal blue Dragon King, golden armored young man, golden female official with fan. Row 2: stern male gold-armored captain, woman mage in golden crown, mighty burly hammer brute, magnificent emperor with gold mask. Row 3: cat-eared purple assassin woman, purple one-eyed assassin man, witch in violet half-mask, male purple spirit ghost. Row 4: black haired woman commander, dark purple demon king, ice-white fox girl, fur-clad man hunter. Ensure a very exact four-by-four square grid. NO text, no typography, no logos, no symbols, no UI.

## heroes2

Use case: game art sprite sheet. Square image 1:1. EXACT GRID of SIXTEEN distinct highly polished premium Chinese fantasy hero portraits. EXACTLY 4 columns AND 4 rows, sixteen equal SQUARE panels, seamless edge to edge NO margins, NO gaps, NO lines, NO frames. Each individual square is a separate, beautiful richly illustrated character close-up, head and shoulders, face fully centered in its own square. Original xianxia fantasy video game hero card art, vibrant saturated individual elemental magic backgrounds, expressive, dramatic, attractive diverse faces, dynamic wind-swept hair, strong rim light, delicate gold costume details, painterly stylized anime with realistic shading and luminous color, legible silhouettes. Row 1: snowy-haired swordswoman, white polar bear general, icy crowned man deity, graceful snow goddess. Row 2: antlered green deer girl, young male in vine armor, elderly herbalist, flower crowned woman. Row 3: a living oak tree creature, butterfly winged fairy, purple staff young martial man, short-haired lightning heroine. Row 4: blue-haired male monk, purple archer woman, thunder taoist man, male thunder god in purple gold mythic armor. Ensure a very exact four-by-four square grid. NO text, no typography, no logos, no symbols, no UI.

## heroes3

Use case: game art sprite sheet. Square image 1:1. EXACT GRID of SIXTEEN distinct highly polished premium Chinese fantasy hero portraits. EXACTLY 4 columns AND 4 rows, sixteen equal SQUARE panels, seamless edge to edge NO margins, NO gaps, NO lines, NO frames. Each individual square is a separate, beautiful richly illustrated character close-up, head and shoulders, face fully centered in its own square. Original xianxia fantasy video game hero card art, vibrant saturated individual elemental magic backgrounds, expressive, dramatic, attractive diverse faces, dynamic wind-swept hair, strong rim light, delicate gold costume details, painterly stylized anime with realistic shading and luminous color, legible silhouettes. Row 1: bronze goggles girl inventor, copper mechanical puppet, older man tinkerer, mechanical-eyed woman gunner. Row 2: clockwork brass goddess, mechanical dragon general, dark blue blindfolded young man, sky-blue girl with lantern. Row 3: white brow old astrologer, deep blue woman priestess, shining silver armored knight man, star crowned goddess. Row 4: crimson-gold lion king beast, moon white rabbit goddess, black and white yin-yang male god, rainbow feather crowned goddess. Ensure a very exact four-by-four square grid. NO text, no typography, no logos, no symbols, no UI.

## gear0

Use case: original Chinese xianxia fantasy RPG inventory icons. Square image. Exactly FOUR ROWS and FOUR COLUMNS four-by-four grid, 16 premium hand-painted square icons touching edge to edge. NO GAPS, MARGINS, BORDERS, OR ROUNDED CORNERS. Each tile showcases ONE fully separate magical item against its own dark contrasting background with glowing colorful light and vivid highlights. Distinct instantly legible silhouette and large scale filling 80% of each square, ornate Eastern fantasy treasure with gold details, dynamically angled, magical glows like an exquisite game icon. Row1: elegant silver and blue sword, jade green longbow, purple paper talisman, glowing blue teardrop. Row2: heavy steel breastplate, bronze belt, fiery red finger ring, jade pendant. Row3: heavy glowing orange greatsword, brilliant golden crossbow, purple energy sword, curved icy blue saber. Row4: massive golden vajra mace, tiger-head war axe, pink meteor sword, blade made from sunset. No humans, no letters, no labels or logos, no watermarks. Exactly sixteen equal square tiles.

## gear1

Use case: original Chinese xianxia fantasy RPG inventory icons. Square image. Exactly FOUR ROWS and FOUR COLUMNS four-by-four grid, 16 premium hand-painted square icons touching edge to edge. NO GAPS, MARGINS, BORDERS, OR ROUNDED CORNERS. Each tile showcases ONE fully separate magical item against its own dark contrasting background with glowing colorful light and vivid highlights. Distinct instantly legible silhouette and large scale filling 80% of each square, ornate Eastern fantasy treasure with gold details, dynamically angled, magical glows like an exquisite game icon. Row1: emerald windbow with feather, crescent silver bow with purple string, water-themed cobalt crossbow, electrified breastplate. Row2: rustic red hunters bow, boomerang arrow, golden harp, gold mystical seal. Row3: ancient purple spell book, ruby beast totem, teal lotus lantern, ring with dark purple star. Row4: turquoise water mirror, blue swirling magic pearl, blue glowing round shield, floating blue silk ribbon. No humans, no letters, no labels or logos, no watermarks. Exactly sixteen equal square tiles.

## gear2

Use case: original Chinese xianxia fantasy RPG inventory icons. Square image. Exactly FOUR ROWS and FOUR COLUMNS four-by-four grid, 16 premium hand-painted square icons touching edge to edge. NO GAPS, MARGINS, BORDERS, OR ROUNDED CORNERS. Each tile showcases ONE fully separate magical item against its own dark contrasting background with glowing colorful light and vivid highlights. Distinct instantly legible silhouette and large scale filling 80% of each square, ornate Eastern fantasy treasure with gold details, dynamically angled, magical glows like an exquisite game icon. Row1: white moon armband, green-glass healing potion, black turtle shell armor, titanic gold and stone shield. Row2: hammered bronze armor, teal dragon scale robe, jade life belt, purple gauze silk shawl. Row3: green healing vine, blazing ruby finger ring, rainbow gold bracelet, two jade fishes pendant. Row4: legendary wooden treasure chest spilling gold, golden star compass, mythical golden crown with emerald jewel, a celestial selection of three magic crystals. No humans, no letters, no labels or logos, no watermarks. Exactly sixteen equal square tiles.
