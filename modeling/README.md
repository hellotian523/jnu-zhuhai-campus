# 珠海校区的 Blender 工程

建模使用 [Blender 官方 bpy](https://pypi.org/project/bpy/5.3.1/) 5.3.1，Windows x64，Python 3.13。只在生成和复检模型时需要它。游玩用已嵌入模型的根目录 index.html。校区实景在[照片索引](../evidence/photos.md)，不将原照、字体文件或徐沟项目的资源装进模型。

## 2026-12-31 工具调研

查阅 [Blender Agent Skills 2.1.4](https://github.com/EL4CTEO/blender-skills/tree/b41afe28b202d88502666979493aaf093e3fccef/skills) 的以下工作流。仓库只放在本机忽略目录，未安装全局扩展、启动远程控制或要求登录。

| 技能 | 采用的做法 |
|---|---|
| blender-core | 后台使用独立空场景和米制坐标，分开保存工作文件与交付文件 |
| blender-environment-kits | 对准地面原点，局部建筑的左右、深度与校园坐标共用标尺 |
| blender-hardsurface-modeling | 先核实轮廓与开口，再用实体压边、进深与倒角表现近景 |
| blender-export-pipelines | 导出可离线读取的 [GLB](https://docs.blender.org/manual/en/latest/addons/import_export/scene_gltf2.html)，在空场景重新导入，比较包围盒、材质与三角面数 |
| blender-asset-qa | 按同一组相连部件检查法线、悬空、重面与 UV。重复材质使用平铺 UV，不能直接当独占的光照贴图 |

与徐沟工程相同，浏览器负责导览、碰撞与光照，Blender 负责可编辑的实体模型。每栋的几何依据和未知项由珠海自己的证据库决定。学校正式题字的笔形无法从照片复刻，采用电脑字形近似。门禁按可通行状态摆放。

## 本机复现

在工程根目录运行。为避免影响其他软件，只给建模命令临时指定 Python 模块路径。

```powershell
python -m pip --isolated install --target .research/blender --only-binary=:all: bpy==5.3.1
$env:PYTHONPATH='.research/blender'
python -c "import bpy; print(bpy.app.version_string, bpy.app.background)"
```

创建候选的文件名前缀必须尚未占用。题字转换在 Windows 上用本机楷体和 Times New Roman Bold，固定字样只保留网格。构建页面、复检已提交的文件均不需要字体。

```powershell
python modeling/gate.py .work/next/gate
python modeling/check.py .work/next/gate.blend
git clone https://github.com/EL4CTEO/blender-skills.git .research/blender-skills
git -C .research/blender-skills checkout --detach b41afe28b202d88502666979493aaf093e3fccef
python modeling/check.py .work/next/gate.blend --skills .research/blender-skills
```

第二行在空场景回读配对的 GLB，最后一行还核对两份检查程序的 SHA-256 并调用游戏资产检查。通过后将同名 blend、glb 和 qa.json 一起纳入本目录。npm run check 使用 Three.js 重新解析提交的 GLB 并对照报告。打包时 gzip 压缩，运行时从内存解压，不需要在线解码器。

## 2027-01-01 · 额外技能检索与质量门

复查了公开的 [building-to-3d skill](https://github.com/getodacu/building-to-3d)、[Geoblender skill](https://github.com/MartinPuli/geoblender/blob/main/SKILL.md)、[building-3d-replicas skill](https://github.com/davo20019/building-3d-replicas) 与本项目已锁定的 [Blender Agent Skills](https://github.com/EL4CTEO/blender-skills/tree/b41afe28b202d88502666979493aaf093e3fccef/skills)。额外项目各自带有交互式 MCP、build123d 或纹理生成等工具要求，未把它们的依赖引入离线构建，也未复制脚本。可迁移的做法已经加入本项目检查：先把每个尺寸和可见特征绑定到证据等级，再对轮廓、朝向、入口、层数和屋面分别验收；重要模型保留同坐标的正、背、左右、俯视与进场角度，不能用一个正立面视角代表整栋已核实。留出至少一个不同角度的实景视图检验轮廓和材质，不足时将对应面标为未知。固定视角和 Blender/GLB 空场景回读结合使用，源照片仍只留在本机 `.research`。

这轮外部技能检索增加了流程上的多视角复核、字段级证据闸门和“先测相对关系再看零件计数”的验收原则。外部技能没有提供暨南大学校园数据，不能为未公开的行政楼后立面、室内功能或场地灯柱数量背书。详见 [v9 建筑审计](../evidence/audit-buildings.md)。

## 西门

[正视](../preview/blender-gate/gate.jpg) · [题字](../preview/blender-gate/gateCrown.jpg) · [侧面](../preview/blender-gate/gateSide.jpg) · [门岗](../preview/blender-gate/gateDetail.jpg) · [检查记录](gate.qa.json)

A02 正面照片宽 1103 像素。正面外缘约在 x=170 和 936，内缘约在 x=270 和 837，净宽与总宽之比约为 0.740。模型取 18.92/25.88 ≈ 0.731，保持门洞尺度。按拱腹可见比例将进深从 5.44 米缩至 4.24 米。尺度和题字笔形都是估计。左右翼墙各保留一对带线脚的壁柱与内凹饰框，伸缩门按收起状态建模。校方照片不是正射测量，无法据此精确确定进深或门岗尺寸。

模型检查发现第一稿有 14 处斜杆未连接，加装连接销后通过。竖墙脚刻意埋地 42 毫米，重复 UV 供平铺墙面使用。6 个对象和 41608 个三角面均已回读。近景门机与内檐在 118 米外隐去。以上为首个西门候选版画面。

## 食堂门厅

[入口](../preview/blender-dining/dining.jpg) · [楼梯](../preview/blender-dining/stairway.jpg) · [检查记录](dining.qa.json)

将上面的 gate 换为 dining 即可生成和复检。位置和踏步参数由 [dining.json](dining.json) 供 Blender 和浏览器共同读取。玻璃门内的红褐直梯和两侧扶梯参照 B23。还原范围止于上层平台，后墙作为模拟边界，无房间功能标注。推定开间宽 18 米，门槛 0.125 米，层高 4.2 米，直梯分 24 级，每级 0.175 米。两侧扶梯为静态构件。

8 个对象、14096 个三角面通过 Blender 回读。调整门头字托板和相交的玻璃框之后，同向重面与脱落部件检查通过。提示包括平铺 UV、踏步与楼板接缝的相背内面，以及嵌入地坪的梯底。初稿灰色底板遮挡屋架，已改用透明衬板与透光带。照片所见为入口正面的局部，屋架跨度为推断。

## 行政楼

[v7 历史立面](../preview/v7/views/admin.jpg) · [v7 历史前庭](../preview/v7/views/entryCourt.jpg) · [当前检查记录](admin.qa.json) · [逐栋依据](../evidence/audit-buildings.md)

2027-01-02 复核 A02 图 3 的本地参考图。沿 OSM `w538784851` 前缘折线布置白色窗间墙、下两排宽窗、上层小窗和屋顶格架，中央蓝玻璃幕墙前为灰色弧厅和窄窗带。Blender 5.3.1 工程共 5 个对象、18,750 个三角面，GLB 为 1,285,588 字节。前版为 39,588 个三角面、2,704,968 字节。空场景回读无错误和跳过项，4 组 UV 提示对应平铺表面，未烘焙光照贴图。

入口平台抬高 0.60 米，四级踏步各进深 0.40 米、高 0.15 米，模型与 `src/arch-admin.js` 注册的步行面一致。GLB 路径另对弧厅和两根外柱注册碰撞。尺寸、窗格节奏和层高均为模型估值。A02 直链曾返回 403，此次仅使用已有参考图，未重新验证直链。B27 只显示大厅局部，后立面与内部布局仍未知。保留后部简化体量，漫游止于入口。

## 图书馆电子阅览室工位

[Blender 工程](library-bay.blend) · [检查记录](library-bay.qa.json) · [候选实景机位](../preview/v8/views/library.jpg)

工位位于图书馆一层电子阅览室 `(149.36, 71.82)`，只替换一组四座电脑桌椅。桌面、蓝色隔断、显示器、键盘、鼠标和木椅按 B03-2、B03-3、B03-4 的公开照片建模，木纹与材质均由代码生成。资产 17 个对象、11,708 个三角面，Blender QA 无错误和跳过项。图书馆其余桌椅、房间边界和未公开内部功能保持原模型或未知标记。
