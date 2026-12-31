# 第五版 · Blender 西门与食堂门厅

2026-12-31，单文件 2040966 字节，SHA-256 为 `48f67d3d5e376a06cf3ce0ebaed197d6ee77901bb3049105f685dd56ab411ae0`。

[轨迹与帧耗时](walk/route.json) · [49 段室内和平台实走](interiors/interiors.json) · [36 张场景画面记录](views/report.json) · [标志物机位](views/cameras.json) · [模型回读与证据](../../modeling/README.md)

![西门和求知路](views/gate.jpg)

| [拱圈金字](views/gateCrown.jpg) | [饮食服务中心](views/diningPhoto.jpg) |
|---|---|
| ![侧墙与门禁](views/gateDetail.jpg) | ![从楼梯看向门厅](interiors/dining-landing.jpg) |

## 检查结果

另见[校方示意图与本版正射渲染对照](../../evidence/orthographic.md)和[北向渲染](plan/north.jpg)。

- 断网 Chrome 159.0.8154.113，1366 × 820，RTX 5060 Laptop。控制台错误、外部请求均为零，连续实走未捕获警告。桌面就绪用时 11.724 秒，固定机位复拍 12.555 秒，390 × 844 触屏模拟 7.223 秒。真实手机未测。
- 西门 60.0 FPS，日月桥 59.9 FPS，各采样 100 帧，P95 均为 16.8 毫秒。持续帧率只代表本台电脑。启动耗时随图形驱动、程序缓存和机器负载波动。为对照首帧变慢，另一次单独计时中第四版也用了 14.93 秒。
- [西门](walk/01-gate.jpg) → [日月湖](walk/02-lake.jpg) → [行政楼](walk/03-admin.jpg) → [图书馆](walk/04-library.jpg) → [教学楼](walk/05-teaching.jpg) → [公寓 1 栋](walk/06-dorm1.jpg) → [食堂](walk/07-canteen.jpg) → [体育馆](walk/08-gym.jpg)。同场景连续带路 1639.5 米，目标位置、标签与碰撞检查通过。
- 独立按键实走 577.46 米，含食堂[门头](interiors/dining-title.jpg)、[直梯](interiors/dining-stairs.jpg)、[二层平台](interiors/dining-landing.jpg)和原路下楼。64 级踏步网格逐级通过垂直射线对照。全校 77 条路线共 35747.14 米、298615 个步进点。
- 实走、室内和固定机位三份报告的哈希均与离线成品相同。近景尚能看出图书馆阅览桌椅和走廊较简化，屋顶与九栋公寓有重复构件。未把推定比例解读为实测尺寸。
