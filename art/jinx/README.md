# 金克丝三维资产

[Jinx.blend](Jinx.blend) 使用 Blender 4.5 LTS 制作，保存了 Cycles 灯光、相机、三张内嵌纹理、表情和服装等修形键以及四段动作。选中 Jinx rig，在动作编辑器中切换 idle、walk、attack、cast。双辫各有九节骨骼。前握柄在抬炮时展开，手腕、掌心和指节分开求解。

[Jinx.glb](Jinx.glb) 供通用三维工具导入。[Fishbones.glb](Fishbones.glb) 以主握柄为原点，炮口朝本地 +Z。身体和武器合计 99,819 个三角面，绑定 40 根骨骼。角色底色使用顶点色叠加三处云纹和金属涂装。法线和环境遮蔽、粗糙度、金属度分别保存在法线图与 ORM 图的对应通道。

## 项目接入

游戏仅对编号 53 加载专用路径。Three.js 合批网格使用同一套绑定姿态和 Blender 烘焙的稀疏顶点偏移。赏鉴使用三张 2048 × 2048 图集，棋盘使用底色和简化光照。没有 WebGL 的设备通过软件渲染顶点色。游戏从已烘焙数据启动，运行时无需安装 Blender。

## 从代码重建

在仓库根目录安装好的 Node.js 环境和 Blender 4.5 下运行以下命令。第一组生成材质与待修形几何。第二组在 Blender 中按阶段施加修形，重写游戏的修形数据，再输出角色和武器。编辑工程前请另存副本，脚本依据代码重建，无法自动合并保存在其他 .blend 工程中的手工编辑。

```sh
node scripts/jinx-maps.mjs
node scripts/jinx-paint.mjs
node scripts/jinx-export.mjs dist/jinx/blender/source --source
blender -b --factory-startup --python-exit-code 1 -P scripts/jinx-blender.py -- 7
node scripts/jinx-export.mjs
npm run build:web
```

基础拓扑、顶点顺序或顶点数量变化后需从带 `--source` 的命令开始重新烘焙。Blender 脚本根据源网格的 `_SOURCEID` 将形态键位移写入 `ui/jinx-corrections.js`，完整 GLB 会剔除这两个制作属性。重新生成的文件位于 `dist/jinx`，确认后再替换此目录下的资产。

## 复核视图

`scripts/jinx-blender.py` 接受阶段号 0 到 7，可追加 front、face、weapon 等指定视图。对最终源网格重渲早期阶段时，后续已经完成的基础网格细节仍会保留。原始过程图请以本次交付的审阅包为准。运行 `node scripts/jinx-views.mjs dist/jinx/game` 生成 WebGL 视图。运行 `node scripts/jinx-review.mjs 旧模型截图路径` 打包本地审阅页，按阶段并排显示修改前、原画和各次 Blender 出图。
