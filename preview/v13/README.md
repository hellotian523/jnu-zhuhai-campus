# v13 离线验收

index.html 共 2,660,103 字节，SHA-256 为 `7924de6f10e5b5fb5548d4c91802b19fe69abdf84db096eb273021206c798904`。五份报告同哈希，无页面报错或外网请求。

| 检查 | 实测 |
|---|---|
| [全校路线](walk/route.json) | 23 图。西门上坡、行政楼、图书馆、湖、教学楼、宿舍、食堂、篮球场、操场，1841.828 米，八段无碰撞。西门段峰高 2.39 米，篮球场与跑道视高 2.64 / 1.64 米，均为模拟值。 |
| [固定机位](views/report.json) | 48 图，见[看台旁](views/trackWalk.jpg)、[图书馆侧路](views/readingPath.jpg)、[宿舍 7 栋](views/dorm7.jpg)、[体育馆](views/gymSide.jpg)和[日月桥](views/lakeBridge.jpg)。 |
| [室内](interiors/interiors.json)及[交互](ui/ui.json) | 49 段 577.46 米、17 图，40 项 UI 检查。环湖绕行返回同一点，经过桥顶。急转视角倒影已重绘，见[北岸](walk/04-lake.jpg)。 |
| [性能](performance/performance.json) | RTX 5060 Laptop、Chrome 159。桌面及触屏模拟加载 3.319 / 2.600 秒。各三组，每组 180 帧，均 60 FPS，P95 16.8 ms，最大 17 ms。实走脚本另测加载 3.358 / 2.054 秒。 |

地面检查 91 条路线、39557.81 米，另查[道路中心线](../../evidence/audit-roads.md)。[生活区证据](../../evidence/audit-residences.md)区分逐栋确认范围和估计。公寓 1 栋到站标签正确，小地图文字选到了隔街门口，留作下一轮回归。并未接入手机和低配 GPU。
