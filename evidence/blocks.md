# 馆舍、生活区和体育场馆核对

2026-12-30 查阅，2027-01-01 复核馆方图书馆图集。来源标题、网页、日期、可信度和采用范围见 [B 系列表](blocks.json)、[校方总图与开放地图](maps.json) 和 [官图](landmarks.json)。本表单列模型采用的细节、照片索引和未确认项。坐标以米计，使用 [建筑清单数据](../src/block-data.js) 和 [OSM 轮廓](osm.json)。参考照片仅供比对，模型不加载照片。

## 与模型对应的照片及平面

| 参考 | 可核对内容 | 本版取舍 |
|---|---|---|
| [B02 一层](https://zhlib.jnu.edu.cn/_upload/article/images/d4/b7/db7dec384960b665d0d216a067d1/8a6ad3ff-6a3f-4b91-a832-c3fd10e6f5a9.jpg) | 南侧半圆入口，迎面借阅台，右侧电子阅览室，左前方通道连接后楼，前后楼之间有花园 | 按庭院四角、前楼弧面轴线和后楼位置配准。只开放部分一层，未开放的小房间不挂牌 |
| [B02 二层](https://zhlib.jnu.edu.cn/_upload/article/images/d4/b7/db7dec384960b665d0d216a067d1/e44d5914-5b69-469a-b21a-b95cde92a115.jpg) · [三层](https://zhlib.jnu.edu.cn/_upload/article/images/d4/b7/db7dec384960b665d0d216a067d1/eb507d95-e2f5-4b83-9a15-5cde70728730.jpg) · [四五层](https://zhlib.jnu.edu.cn/_upload/article/images/d4/b7/db7dec384960b665d0d216a067d1/c36e0663-29d1-488b-8b6e-7fd730e93a2f.jpg) | 二楼半环自修室，三层同处标作屋面，四五层阅览室轮廓收窄 | 半环两层，顶部留斜玻璃。馆方称全馆六层，公布馆藏图至五层，第六层用途未推定 |
| [A02 图书馆正面](https://zh.jnu.edu.cn/_upload/article/images/5c/99/7201ec9142baad50f114feb3a93c/699e0bbf-b82a-45fb-8eeb-ee2cee748143.jpg) · [B03 临湖全景](https://zhlib.jnu.edu.cn/_upload/article/images/7a/98/325fe6fd45bcae41ed9b9768e511/20d6c4ee-e4d5-494d-8442-184619a93d69.jpg) | 白色圆柱、蓝色窗带、金色题名、红褐台阶，后方曲拱 | 根据照片安排檐口、柱距、玻璃窗格与入口。13 级为模型值，踏步按可通行高度设置 |
| [B03 图书阅览室](https://zhlib.jnu.edu.cn/_upload/article/images/7a/98/325fe6fd45bcae41ed9b9768e511/a6401792-4529-4dab-abf4-a5c29a487212.jpg) · [报刊阅览室](https://zhlib.jnu.edu.cn/_upload/article/images/7a/98/325fe6fd45bcae41ed9b9768e511/16eb7c56-aad4-4dd9-9a08-595a9ff44460.jpg) · [电子阅览室](https://zhlib.jnu.edu.cn/_upload/article/images/7a/98/325fe6fd45bcae41ed9b9768e511/769a5412-3cc6-487c-a632-a1c3f58c5dce.jpg) · [新书展示区](https://zhlib.jnu.edu.cn/_upload/article/images/7a/98/325fe6fd45bcae41ed9b9768e511/cc09074a-e768-4910-a3a4-2d4c561ebe98.jpg) · [珠海校区文库](https://zhlib.jnu.edu.cn/_upload/article/images/7a/98/325fe6fd45bcae41ed9b9768e511/afef2846-a31c-40d4-8552-6965ff998662.jpg) · [大型自习区](https://zhlib.jnu.edu.cn/_upload/article/images/7a/98/325fe6fd45bcae41ed9b9768e511/19776fed-80c0-4e41-808b-07d739be26e2.jpg) · [电子书借阅机](https://zhlib.jnu.edu.cn/_upload/article/images/7a/98/325fe6fd45bcae41ed9b9768e511/a281acf6-a31c-40d4-8552-6965ff998662.jpg) · [自助图书杀菌机](https://zhlib.jnu.edu.cn/_upload/article/images/7a/98/325fe6fd45bcae41ed9b9768e511/11b203c6-a874-429b-835e-bb9b1389788d.jpg) · [馆舍风貌3](https://zhlib.jnu.edu.cn/_upload/article/images/7a/98/325fe6fd45bcae41ed9b9768e511/20d6c4ee-e4d5-494d-8442-184619a93d69.jpg) · [馆舍风貌4](https://zhlib.jnu.edu.cn/_upload/article/images/7a/98/325fe6fd45bcae41ed9b9768e511/c636cea9-fa2b-4ac4-98b8-74ac31d20402.jpg) | 馆方现页有八组命名室内/设备照片；名称能确认对应空间类别，已重点比对的阅读区可见长书架、临窗桌椅、蓝色隔板和新书低架。两张“馆舍风貌”图不在页面标明具体空间 | 家具类型可按照片表现，照片未标拍摄日期；桌椅、书架数量、间距、朝向和当前配置不作精确复原。电子借阅机与杀菌机只作为馆方页面记录的设施，不据旧照断言当前仍在场 |
| [A02 宿舍](https://zh.jnu.edu.cn/_upload/article/images/5c/99/7201ec9142baad50f114feb3a93c/af5b128b-dd36-4b95-ab9b-8cbb02ff0a3e.jpg) · [M01 总图](https://zh.jnu.edu.cn/8456/list.htm) | 绿色墙面、阳台水平栏杆、白色梁柱、屋檐镂空框架 | 九栋同用照片所示风格。1–4 栋沿莘园路相对，5–9 栋沿兰蕙路排列，均保留 OSM 内院。照片未指明楼号，树木遮挡底层，无法据图确定层数 |
| [M01 总图原图](https://zh.jnu.edu.cn/_upload/article/images/72/d3/c22756c149ada3e9e446da596262/82575517-eaa6-436f-a63b-5690d8cf2173.jpg) · [A02 活动中心和钟楼](https://zh.jnu.edu.cn/_upload/article/images/5c/99/7201ec9142baad50f114feb3a93c/5c76fd8d-f9ab-4c7d-ad38-aa47fe07ff8f.jpg) | 食堂三层局部实景，东翼抵达钟楼，蓝色框架连向活动中心的圆弧幕墙，楼下为小罗马广场 | 开放地图缺食堂。以活动中心西墙、钟楼和雅舍路定标，沿总图估算食堂外边，再用照片区分主段与低翼。架空连廊、门位与店铺开间待核 |
| [B07 体育馆正面](https://zhpe.jnu.edu.cn/_upload/article/images/ee/8c/84b275134e4a82461297e5012c26/f4335dd2-d98d-436d-8742-b9391d5fe879.png) · [A02 侧面](https://zh.jnu.edu.cn/_upload/article/images/5c/99/7201ec9142baad50f114feb3a93c/116ea23c-7aed-4dee-99a1-51175534b628.jpg) | 圆屋盖、柱头盘、青绿色幕墙、浅色基座、入口蓝框、三条阶道与绿槽 | 按 OSM 圆轮廓和外凸门头定位。场馆为大跨空间，未用玻璃横带数代替楼层数。27 级为模型值 |

## 已确认、推断和未知

- 图书馆的位置与功能由 B01–B05 及 A02 多方支持，面积 13213 平方米是馆方公布的总面积。开放地图对应 r7746320，外部屋顶与邻接教学建筑跨区，未按面积倒推出统一层高。馆藏布局图未给尺寸，纸面纵横比和真实结构可能有差别。模型未还原真实闭馆规则和门禁。
- B06 与 M01 均列出学生公寓 1–9 栋。按 [B28 的 2021 年住宿楼层记录](audit-residences.md)，1、3 栋按七层估绘，其余按六层估绘。准确楼高、各栋颜色变化、门禁和室内分间仍未知。学生公寓 3、4 栋旁的教师宿舍文字不足以划定独立建筑边界，未重复计算。
- 食堂与学生活动中心在 M01 中分开标示。B23 的金色门头与 B24 所载饮食服务中心一致。B23 可见玻璃门、直梯、两侧扶梯和内侧栏杆。正门所在开间与后墙距离未知，模型保留可见的门厅、楼梯和平台。M01 校图的商店图标和 OSM 的超市点不代表当前营业状况。
- [校方 2020 年暑期通知 B29](https://zh.jnu.edu.cn/2020/0716/c8378a499831/page.psp)写明“饮食中心一楼按暑期营业时间供餐”，另列“二楼食堂、三楼食堂、风味餐区、教工餐厅”。据此可确认当年食堂一至三楼有餐饮设施。通知未注明风味餐区和教工餐厅所在楼层。B25 对二楼菜式描述不一，不据此分配档口。
- B09、B16 均明确黄色平房中的健身房与乒乓球室相邻。M01 的相关位置主要标为看台，OSM 只给出一个健身房轮廓。暂用 w538879130 表现这组设施，未据此判定两个房间共用入口或面积。
- 体育部网页 B17–B20 为 2018 年场地介绍，具体球场数量和用途可能变化。球场布置以总图和开放轮廓可相互印证的场地为准，未凭总数新增地块。

## 局部验证

在项目根目录运行 `node tests/blocks.js`。测试独立构造 14 处模型，检查导航入口不在墙内，沿图书馆借阅台、电子阅览室、后楼阅览室、体育馆主阶道和食堂直梯每隔至多 8 厘米取一个点，检测碰撞和地面落差。另从上方对三组楼梯共 64 级逐级发射射线，比对真实网格与步行高度。场地绿化和其他建筑的碰撞由全校实走另测。
