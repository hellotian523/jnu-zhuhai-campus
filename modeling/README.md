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
