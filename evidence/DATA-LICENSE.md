# 空间数据许可和重现

[© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) · [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/)。

本项目随源码完整提供 [osm.json](osm.json)。这是从 OSM API 0.6 的 [本次窗口](https://api.openstreetmap.org/api/0.6/map?bbox=113.524,22.246,113.536,22.258) 筛选并转换为局部米坐标的数据库，包含要素 ID、标记、轮廓、内环。派生的 OSM 数据库及其几何修订按 ODbL 1.0 共享。使用或转发地图、模型画面时请保留以上署名、许可链接和数据获取方式。id 的 n、w、r 前缀分别表示 node、way、relation，数字为原 ID。地面在 XZ 平面，正东为 +X，正南为 +Z。

```
x = (经度 − 113.530000) × 103068
z = (22.253000 − 纬度) × 110734
```

[区域高程](elevation.json) 使用 [Mapzen / Tilezen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) 中的 [Skadi N22E113](https://s3.amazonaws.com/elevation-tiles-prod/skadi/N22/N22E113.hgt.gz)。© Mapzen，来源包括 SRTM，由美国地质调查局等机构提供。详见 [数据署名和使用条件](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)。仅截取中心 201×201 个 1 角秒格点，行序北至南，列序西至东，单位米。模型对建筑密集区去除地表高差，在外围按高度混合山林。没有获得实测的台阶、道路坡度或绝对建筑高程。

下载上述两个公开数据源后，可在工程根目录执行以下命令。OSM 实时更新，登记的版本保存在仓库中。浏览器不请求任何在线服务。

```powershell
# 仅重新裁切 OSM 时需要 Python 的 shapely
python tools/geo.py .research/bbox.osm
python tools/elevation.py .research/N22E113.hgt.gz
python tools/paving.py
```

[道路铺装](paving.json) 由 src/campus.js 中的道路、水系和建筑轮廓生成，属于同一 ODbL 派生数据库。偏移宽度、路缘、铺装面和图上缺失的入口短接线均为建模估计。重算需要 Shapely 2 和 Node.js 24。

学校和第三方的照片、地图图像、视频仍归原权利人。项目只索引出处，不包含这些图片、片段、街景或地图瓦片。
