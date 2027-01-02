import features from '../evidence/osm.json' with { type: 'json' }
import {archData} from './arch-data.js'
import {blockData} from './block-data.js'
import {extensionData} from './extension-data.js'
import {xy,rect,yaw,interp,closest,dist} from './geo.js'

export {features}
export const geo = Object.fromEntries(features.map(f => [f.id,f]))
const p = id => geo[id].points
export const lake = p('w154528500'), basin = p('w243082486')
export const pool = rect(...xy(-71,-20),25,50,yaw)
export const water = [lake,basin,pool]
export const bridge = p('w539861686'), pier = p('w538879142')
export const lakeLoop = [...p('w539861685'),...bridge.slice(1),...p('w539861687').slice(1)]
export const bounds = [-495,-330,345,600]
export const areas = ['w538784850','w1519793956','w1519798560','w1381654068','w1352688014'].map(p)
const extra = [
  ['lake','w154528500','日月湖','湖景',['日月潭','湖边'],[3,208],[-30,143.5],0,
    '湖的北岸是求知路与教学综合体，顺着湖岸可以走到湖心亭，也可以经南侧的日月桥绕湖一周。','依开放地图保留南侧细长水湾。水深、季节水位和驳岸高差未测。',['A11','M04','M05']],
  ['pavilion','w538879140','湖心亭','湖景',['湖畔亭'],[40,236],[40,236],7.7,
    '从图书馆沿湖往东南走，曲折的栈道尽头是一座浅色尖顶小亭。','亭身方柱、栏杆与台基依据馆方实景。顶面坡度、步道宽度为估计。',['M05']],
  ['bridge','w539861686','日月桥','湖景',['拱桥','日月橋'],[-4,291],interp(...bridge,.5),2.7,
    '位于日月湖收窄处。站在桥上向北，可以隔水望见教学楼的双弧形屋顶。','跨度按 OSM，拱高、石栏细部与桥面坡度依实景估计。',['M05']],
  ['track','w538889378','田径场','体育',['操场','暨珠运动场','足球场','跑道'],xy(-185,21),xy(-181,106),1,
    '求知路北侧的田径场，红色跑道围合足球场。西侧是健身房和乒乓球室。','用运动场及足球场两重轮廓校准，分道与白线按场地比例绘制。',['B17','M06']],
  ['basketball','w154689512','篮球场','体育',['球场','室外篮球场'],xy(-89,85),xy(-88,137),4,
    '主场地在田径场和致远路之间，另一组在体育馆西侧。两处合计按学校 2022 年统计展示 11 片。','篮球场与操场有高差，经实地确认。模型暂设篮球场高 1 米，方向、数值和接入台阶均为估计。',['B18','M04','M06']],
  ['tennis','w154689515','网球场','体育',['网球'],xy(-107,-95),xy(-106,-72),3.4,
    '按体育部说明，游泳池以西、以北各有三片网球场。','场地按两块轮廓定向，围网高度及球场尺寸按可用空间估计。',['B19']],
  ['volleyball','w154689500','排球场','体育',['排球'],xy(-196,-90),xy(-184,-72),2.5,
    '位于体育馆西南、网球场以西。','官方地图与体育部资料的数量口径有差异。球网及划线按成组场地比例示意。',['B20','M06']],
  ['pool','w154689493','游泳池','体育',['泳池','游泳馆'],xy(-71,-20),xy(-71,9),.6,
    '网球场东边的室外泳池。按体育部资料还原为长 50 米、宽 25 米，分八道。','开放地图多边形含池畔铺地，水面按校方尺寸置于其中。',['B10']],
  ['clock','n5215361117','钟楼','地标',['钟塔','小罗马广场','罗马广场'],p('n5215361117')[0],xy(46,-176),23.8,
    '小罗马广场北侧的白色方塔。塔顶的蓝框钟面与食堂、学生活动中心之间的蓝色连廊相呼应。','点位依地图，表盘、镂空、竖窗按照片比例绘制。钟面显示的是场景时间。',['M04','B23']],
  ['north','n13867711481','北门','校门',['次门'],p('n13867711481')[0],xy(-48,-281),3.5,
    '从北门沿致远路进校，体育馆在右侧，向东可到毕业林和学生生活区。','位置已知，门体缺乏确证。仅设置方向牌和入口边界。',['M01']],
  ['forest','w538879090','毕业林','绿地',['树林','林荫道'],[110,-235],[95,-215],8,
    '致远路东侧、尚贤路以北的一片绿地。','林片边界取自开放地图。单株位置、种类与树高未测量。',['M01']],
  ['rome','w538882138','小罗马广场','广场',['罗马广场'],[101,-152],[101,-152],.3,
    '食堂和学生活动中心之间的开敞广场，抬头可见蓝白色钟楼。','总图给出铺地范围，圆形中心据开放地图，绿化与铺装为示意。',['M04','B23']]
].map(([id,feature,name,kind,aliases,[x,z],entry,height,description,note,refs])=>({
  id,feature,name,kind,aliases,x,z,entry,height,description,note,sources:['M01',...refs],
  confidence:['north','clock','pavilion','bridge'].includes(id)?'合理推断':'已确认',
  levels:id==='pavilion'?'单层':'不适用',facade:note,interior:id==='pavilion'?'亭下可步行。':'室外地点。'
}))

function prepare(list,group) {
  return list.map(item=>{
    const f=geo[item.feature]
    return {...item, group, poly:item.poly||f?.points||[], holes:item.holes||f?.holes||[],
      sources:[...new Set([...item.sources,...(f?['M02']:[])])]}
  })
}
export const mainPlaces=prepare(archData,'arch'), blockPlaces=prepare(blockData,'blocks')
export const extensionPlaces=prepare(extensionData,'extension')
export const places=[...mainPlaces,...blockPlaces,...prepare(extra,'site'),...extensionPlaces]
export const byId=Object.fromEntries(places.map(p=>[p.id,p]))
// Keep the actual threshold for collision checks and aim the walking tour from the forecourt.
const stops={admin:[-161,211],basketball:[-91.2,129],teaching:[75.44,61.8],library:[130.8,130],labA:[13,117],
  labB:[-34,69],labC:[1,10],canteen:[-8,-132.4],center:[77.6,-174],gym:[-67,-175.9],biomed:[-93.9,278.8]}
for(const p of places){
  p.stop=stops[p.id]?xy(...stops[p.id]):p.entry
  if(p.kind==='宿舍'){
    // Stay on the destination side of the lane between facing dorms.
    const offset={dorm1:-3.25,dorm2:3.25,dorm3:-3.25,dorm4:3.25}[p.id]??-7.5
    const delta=xy(offset,0)
    p.stop=p.entry.map((v,i)=>v+delta[i])
  }
}
const roadWidths={residential:10,service:6.7,primary:13,footway:2.6,steps:3}
export const roads=features.filter(f=>roadWidths[f.tags.highway]&&f.points.length>=2).map(f=>({
  id:f.id,points:f.points,name:f.tags.name||'',kind:f.tags.highway,
  width:f.id==='w154533948'?13.4:f.id==='w538879152'?7.5:f.id==='w539861686'?4.2:
    f.id==='w538879142'?3.1:roadWidths[f.tags.highway]
}))
function path(points,width=3.6) {roads.push({points,width,kind:'path',name:''})}
const entrance=(id,from,width)=>path([xy(...from),byId[id].entry],width)
path([[-287,296],[-127,296],[-127,444],[-287,444],[-287,296]].map(q=>xy(...q)),5.3)
// The mapped bend of Zhiyuan Road already joins the drive behind the administration building.
path([[-286,296],[-286,240],[-267,201],[-267,162]].map(q=>xy(...q)),4)
path([xy(-127,444),xy(-127,452)],3.7)
// The paved approach stops at the foot of the stairs, below the entrance platform.
path([xy(-44,-176),xy(-80.755,-175.9)],9.5)
path([[-40,-125],[-1,-125],[46,-125],[46,-162]].map(q=>xy(...q)),6)
path([[46,-174],[77,-174],[108,-174]].map(q=>xy(...q)),5)
path([[-46,-125],[-94,-125],[-154,-121],[-205,-121]].map(q=>xy(...q)),4.1)
entrance('canteen',[-8,-126],8)
entrance('center',[77,-170],6)
entrance('library',[131,138],8)
entrance('labA',[13,139],6)
entrance('labB',[-40,69],4)
entrance('labC',[1,0],4)
entrance('pool',[-71,20],4)
entrance('track',[-181,155],4)
entrance('basketball',[-88,161],4)
path([xy(-240,82),xy(-234,80),xy(-234,-46),xy(-206,-68)],3)
path([xy(76,46),xy(76,120),xy(76,142)],7)
path([xy(74,122),xy(131,122)],4)
// Short street-facing approaches on M01. Preserve the surveyed bend by dorm 9.
for(const dorm of blockPlaces.filter(p=>p.kind==='宿舍')){
  const axis=p(Number(dorm.id.slice(4))<=4?'w538879179':'w538879170')
  const nearest=axis.slice(1).map((b,i)=>interp(axis[i],b,closest(axis[i],b,...dorm.entry)))
    .sort((a,b)=>dist(a,dorm.entry)-dist(b,dorm.entry))[0]
  path([nearest,dorm.entry],3.6)
}
for(const id of ['industryN','industryS','researchN','researchS','science','gallery','conference','hotel','school','nursery','biomed']){
  const dest=byId[id].entry
  let best=Infinity,origin
  for(const {points} of roads) for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],pt=interp(a,b,closest(a,b,...dest)),d=dist(pt,dest)
    if(d<best){best=d;origin=pt}
  }
  if(best>1) path([origin,dest],3)
}
export const fields=features.filter(f=>f.tags.leisure==='pitch'&&!['w154689514','w538879132'].includes(f.id)).map(f=>f.points)
export const map={bounds,water,roads,fields,boundary:areas[0],
  parking:features.filter(f=>f.tags.amenity==='parking').map(f=>f.points[0]),
  buildings:places.filter(p=>p.group!=='site'&&p.poly.length>=3).map(({id,poly})=>({id,poly}))}
