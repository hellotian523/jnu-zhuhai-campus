# v12 离线验收

index.html 共 2,656,410 字节，SHA-256 为 `761fff11b857b6bdee4ed2c6bb0327b5d8f95e665a4b1fb16ddfdfe598bf9d03`。下列六份报告同哈希，无页面报错和外网请求。

| 检查 | 结果 |
| --- | --- |
| [路线](walk/route.json) | 西门、行政楼、图书馆、日月湖、教学楼、宿舍 1、食堂、篮球场、操场，1842.278 m，八段无卡碰，23 图。西门段最高相对标高 2.39 m，篮球场与跑道到达视高 2.64 / 1.64 m，均为模拟值。 |
| [固定机位](views/report.json) | 43 图，含[行政楼](views/admin.jpg)、[新书区](views/newBooks.jpg)、[坡道](views/ramp.jpg)、[运动区](views/sports.jpg)。 |
| [室内](interiors/interiors.json)及[交互](ui/ui.json) | 49 段，577.46 m，17 图。34 项 UI 检查，含全校游览和中途接管。 |
| [常规性能](performance/performance.json) | Chrome 159、RTX 5060 Laptop。桌面与触屏模拟加载 3.323 / 2.459 s。每组 180 帧，六组 60 FPS，P95 16.8–16.9 ms，最大 17.3 ms。 |
| [CPU 四倍限速](performance/cpu4x.json) | 桌面、触屏模拟加载 7.357 / 6.733 s。倒影开启时分别 45–48.6 和 57.8–58.1 FPS，采样最大 50.1 ms，另计的预热最大 66.8 ms。此处仍使用本机显卡。 |

本机 npm run check 通过，89 条路线共 322186 步。[先前对照实验](../../evidence/audit-performance.md)保留了不同版本的长帧证据。实机手机、低配 GPU 和 400 ms 尖峰的确切成因尚未验证。
