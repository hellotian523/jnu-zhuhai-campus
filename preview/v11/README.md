# v11 · 西门上坡与球场高差

[成品](../../index.html) 在本轮提升时共 3,188,418 字节，SHA-256 为 `0725466316406135904c4c679a5d6e6de93ae4e977534a4eef6dc00132224072`。[来源及估值](../../evidence/audit-v11.md)

| 求知路 | 行政楼 | 运动区 |
|---|---|---|
| ![行道树与坡道](views/boulevard.jpg) | ![前庭](views/admin.jpg) | ![场地区位](views/sports.jpg) |
| ![西侧开口](views/westBoundary.jpg) | ![球场坡道](views/ramp.jpg) | ![上平台后](walk/08-basketball.jpg) |

2027-01-02，本机 Chrome 159、RTX 5060 Laptop，五份离线报告与成品哈希一致，脚本错误和外网请求均为零。

| 检查 | 结果 |
|---|---|
| [连续实走](walk/route.json) | 西门、行政楼、图书馆、日月湖、教学楼、公寓 1、食堂、篮球场、操场。8 段 1842.278 m，0 阻断，逐站标签通过。首段采样峰值 2.39 m，眼高偏差最大约 3 cm。到篮球场视点 2.64 m，田径场 1.64 m。 |
| [机位](views/report.json) / [室内](interiors/interiors.json) / [UI](ui/ui.json) | 42 张机位、49 段 577.46 m 和 17 张室内图、29 项交互。实走另存 23 张图。 |
| [性能](performance/performance.json) | 实走加载 3.494 s，触屏模拟 2.009 s，西门和湖区各 100 帧为 60 FPS，P95 16.8 ms。湖区专项桌面与触屏模拟各 3×180 帧，最大分别 16.9 / 17.2 ms。保留帧间隔和绘制耗时。未复现旧 400 ms 尖峰，未测试实体手机或低配机。 |
