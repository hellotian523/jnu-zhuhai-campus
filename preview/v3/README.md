# 第三版实走与建筑复核

[连续步行与性能数据](walk/route.json) · [局部实走数据](interiors/interiors.json) · [场景相机](views/cameras.json) · [上版画面](../v2/README.md)

2026-12-31 断网运行本地单文件。三项浏览器检查的文件 SHA-256 均为 `f9ba8fd338ce75d5fbfc4be37311e7a1b08c1eec61aebb248153bf4bdfbde4be`。63 张截图均由模拟器渲染。

## 从西门连续出发

每段在浏览器中检索目的地并点击带路。按 1/60 秒推进模拟，走完一段再检索下一段。断言每段到达误差小于 1 厘米、实际累计步行等于导航距离、到达可见目标标签。途中抽检碰撞，另用全校独立测试按最大 12 厘米步长复走路径。

| 起点 → 目的地 | 长度（米） | 画面 |
|---|---:|---|
| [西门](walk/01-gate.jpg) → 日月湖 | 374.837 | [沿湖接近](walk/approach-lake.jpg) · [湖岸](walk/02-lake.jpg) |
| 日月湖 → 行政楼 | 217.592 | [转入前庭](walk/approach-admin.jpg) · [门厅](walk/03-admin.jpg) |
| 行政楼 → 图书馆 | 335.506 | [近馆](walk/approach-library.jpg) · [台阶前](walk/04-library.jpg) |
| 图书馆 → 教学楼 | 104.619 | [前庭](walk/approach-teaching.jpg) · [中轴](walk/05-teaching.jpg) |
| 教学楼 → 学生公寓 1 栋 | 446.378 | [生活区](walk/approach-dorm1.jpg) · [入口](walk/06-dorm1.jpg) |
| 学生公寓 1 栋 → 食堂 | 65.847 | [路口](walk/approach-canteen.jpg) · [门前](walk/07-canteen.jpg) |
| 食堂 → 体育馆 | 94.721 | [广场](walk/approach-gym.jpg) · [主阶道](walk/08-gym.jpg) |

七段合计 1639.500 米，途中抽检未发现穿墙，到达六处楼宇仅显示目的地建筑标签。全校 75 条路线共 35006.55 米、292424 个步进点。验证湖水和泳池阻挡、桥面通行、入口停步点到门槛、两翼立柱碰撞和点击归属。图书馆与体育馆 40 级踏步逐级对照几何检查通过。

## 室内及平台

从各建筑停步点开始，用键盘 W 步行。脚本调整朝向和步长，各处之间单独定位，41 段共 525.68 米，未并入上面的七段带路。

[图书馆门外](interiors/front-door.jpg) → [借阅厅](interiors/library-hall.jpg) → [借阅台](interiors/desk.jpg) → [电子阅览室](interiors/e-reading.jpg) → [后楼通道](interiors/library-corridor.jpg) → [书架](interiors/shelves.jpg) → [阅览桌](interiors/reading.jpg) → [出门](interiors/exit.jpg)

[教学楼门廊](interiors/teaching-lobby.jpg) · [实验楼 A 区](interiors/lab-landing.jpg) · [行政楼前庭](interiors/admin-court.jpg) · [体育馆平台](interiors/gym-landing.jpg) · [操场](interiors/trackside.jpg)。四处封闭门前向前持续移动，均被挡住。

## 视觉复核

按校区临湖照片调整双弧屋盖、采光窗、尖顶、首层拱洞、外伸百叶与实验楼窗带。修正实验楼斜墙遮住末跨窗户、右翼连接段归属错误和两根柱子可穿过的问题。补行政楼修剪绿篱、石驳岸、钟楼花池、宿舍阳台和反射。湖面相对地坪降低约 0.91 米，数值为建模假设。

![教学区正面](views/waterfront.jpg)

上图采用湖上自由相机，便于与官方构图对照。固定机位截图与脚本步行分开存放。[行政楼](views/admin.jpg) · [教学楼](views/teaching.jpg) · [生活区](views/dormWing.jpg) · [夜景](views/dark.jpg) · [全部固定机位](views/)。当前室内走廊偏暗，家具、绿篱和树冠规律性较强，室内比例与门位未测量。

## 运行条件

Chrome 159.0.8154.113，1366 × 820，NVIDIA GeForce RTX 5060 Laptop GPU，Direct3D 11。连续步行测试 3.948 秒就绪，固定机位测试 4.053 秒。实际浏览器动画帧采样，原地持续转头各 100 帧。西门 56.6 FPS，P95 18.4 毫秒。日月桥 57.7 FPS，P95 18.3 毫秒。未测低端显卡和实体手机，模拟步进耗时不能当作帧率。

控制台错误、页面异常、非文件网络请求均为零。点击校门看来源、键鼠、取消带路、地图、飞行与落地、昼夜、标签切换通过。移动端使用同机 Chrome 触控模拟，390 × 844 就绪 1.949 秒，双指移动与转向、升高、搜索「白宫」和直达、844 × 390 横屏均通过。[竖屏](walk/phone.jpg) · [搜索](walk/phone-search.jpg) · [横屏](walk/phone-landscape.jpg)
