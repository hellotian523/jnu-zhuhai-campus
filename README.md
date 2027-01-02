# 暨南大学珠海校区 · 校园漫游

从前山路西门出发，沿求知路看日月湖，穿过教学实验区，走到学生生活区和体育场馆。独立制作的校园外观模拟，供浏览与对照，校内通行、开放时间与实际找路请以校方信息为准。

![隔湖望向教学实验楼和图书馆](preview/v16/views/waterfront.jpg)

## 离线打开

下载仓库里的 **[index.html](index.html)** 文件并用支持 WebGL 2 的 Chrome 或 Edge 打开。可以直接双击，无需安装依赖或启动服务器。GitHub 文件预览只展示源码，请先下载原文件。移动端需要浏览器允许本地 HTML 执行脚本，系统文件预览器可能只展示空页。访问外部证据链接才需要联网。

| 操作 | 桌面 | 触屏 |
|---|---|---|---|
| 步行、加速、转头 | WASD、Shift、按住鼠标拖动 | 左下摇杆、推到底加速、拖动画面 |
| 查看地点和出处 | 单击建筑、标签或按 / 搜索 | 轻点建筑、标签或搜索框 |
| 沿路步行 | 选择「带我去」，按移动键接管 | 选择「带我去」，推摇杆接管 |
| 全校游览 | 在搜索框选「全校游览」，从西门自动步行八站 | 同左，可推摇杆接管 |
| 环湖漫步 | 搜索「环湖」，从北岸经日月桥走一圈约 607 米 | 同左 |
| 图书馆一层导览 | 搜索「一层导览」，打开图书馆卡片，点击「一层导览 · 从馆前出发」 | 同左，可用摇杆接管 |
| 直接抵达 | 选择「直达」 | 同左 |
| 飞行、升降、俯瞰 | F、E / Q、O | 右上模式按钮及升降按钮 |
| 拉近拉远 | 滚轮 | 双指 |
| 地图、昼夜、标签、隐藏界面 | M、T、L、H | 轻点地图或工具栏图标 |
| 操作说明、回到西门 | ?、Home | 问号按钮、搜索西门后直达 |

## 还原范围

小地图显示附近路名，展开后可点击地点文字或圆点查看信息。1–9 对应学生公寓楼号。P 为 OpenStreetMap 停车点位，实际开放状态和地下通道未核实。[逐栋核对](evidence/audit-residences.md)记录公寓、食堂、体育馆的图像依据与未知项。规划路线时可直接移动或点停止取消。

西门进校上坡、篮球场和操场存在高差来自用户实地确认。坡长、坡度、哪一侧更高和高差数值均为模拟估计，详见[实地核对](evidence/audit-v11.md)。

[北向正射对照](evidence/orthographic.md)记录校方总图与实机俯视图之间的路轴、湖岸和建筑位置差异。

43 个可搜索地点。30 条楼宇、分区和长廊记录，另有西门与 12 个室外地点，其中包括北门、钟楼、日月湖和操场。教学实验楼分翼、科技园塔座分开记录，不能直接当作独立楼栋数。图书馆开放部分一层，教学楼可步入门廊，食堂中间楼梯可走上二层平台。门窗节奏、部分高度、植被位置与道路宽度按证据估算，未知房间未布置。

[校区北向底图](evidence/map.png) · [地点和来源登记](evidence/README.md) · [轮廓与字段](evidence/catalog.json) · [实景索引](evidence/photos.md) · [未知项和冲突](evidence/unknowns.md) · [实走报告](preview/v16/README.md) · [交接记录](HANDOFF.md)

![西门出发](preview/v16/views/home.jpg)

| [Blender 西门](modeling/gate.blend) | [Blender 行政楼](modeling/admin.blend) | [Blender 食堂门厅](modeling/dining.blend) | [Blender 图书馆工位](modeling/library-bay.blend) |
|---|---|---|
| ![校名与拱圈](preview/v16/views/gateCrown.jpg) | ![行政楼立面](preview/v16/views/admin.jpg) | ![食堂实体金字与楼梯](preview/v16/views/diningPhoto.jpg) | ![图书馆电子阅览室工位](preview/v16/views/library.jpg) |

## 构建与验证

采用 Three.js 的 WebGL 2 渲染、实例化植被和灯具、远近细节切换。[Blender 工程与复检说明](modeling/README.md)记录西门、行政楼、食堂门厅和图书馆电子阅览室工位的建模方法。其余构件和地表由 Three.js 程序生成。esbuild 将压缩后的 GLB、三维引擎、界面和证据数据打包到单个 HTML，避开本地文件加载模块与跨域请求问题。建筑、碰撞、路线和小地图共用米制坐标。正常游玩和网页构建均无需安装 Blender。

开发时使用 Node.js 24、npm 和本机 Chrome。在仓库根目录执行以下命令。

```powershell
npm ci
npm run build -- candidate-local.html
npm run check
node tests/world.js --all-pairs
node tests/walk.js candidate-local.html .work/walk
node tests/views.js candidate-local.html .work/views
node tests/interiors.js candidate-local.html .work/interiors
node tests/ui.js candidate-local.html .work/ui
node tests/performance.js candidate-local.html .work/performance
node tests/performance.js candidate-local.html .work/cpu4x --cpu4x
node tests/planning.js candidate-local.html .work/performance/planning.json index.html
```

构建默认输出 index.html。为保护已有文件，内容不同时拒绝覆盖，请用新文件名验证。重建已有相同成品会校验 SHA-256。浏览器检查使用本地 file URL 和 #verify，仅在该模式下提供脚本控制。

全地点检查额外覆盖 1806 个不同起终点的有向组合。规划测试最后一个参数可指定旧版 HTML 做对照，报告拒绝覆盖。正式验收请使用独立的 `.work/v数字/` 目录。运行 `node tools/promote.js v14m` 这样的命令会校验对应的 candidate-v14m.html 和 .work/v14 下各份报告，已存在的预览目录会阻止重复提升。

变更地点或来源后运行 `node tools/catalog.js --write`，再用 `npm run check` 检查模型和总表是否同步。修改建筑用地或道路需同时按 [空间数据说明](evidence/DATA-LICENSE.md) 重建铺装。

## 资料与许可

空间数据 [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，派生数据库按 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 开放。区域高程 © Mapzen / AWS Terrain Tiles，含 SRTM。[数据出处、转换与许可](evidence/DATA-LICENSE.md)。Three.js 按 MIT 许可分发，完整声明随单文件保留。学校和其他来源的图片、视频仅作建模核对，不随仓库分发。预览图均为本项目自行渲染。
