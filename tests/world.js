import assert from 'node:assert/strict'
import {buildWorld} from '../src/world.js'
import {visibleFrom,radius} from '../src/navigation.js'
import {byId,places,water,bridge,features,roads,lakeLoop,map,bounds} from '../src/campus.js'
import {sources} from '../src/sources.js'
import {terrainGrade,westRampPosition} from '../src/terrain.js'
import {hillside} from '../src/ground.js'
import {dist,interp,xy,uv,pointIn,along,touches,segmentSq} from '../src/geo.js'
import {paving,crossings} from '../src/paving.js'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import './blocks.js'
import {models} from './models.js'

const {scene,route,world,plan}=buildWorld(models)
const errors=[]
const check=(ok,msg)=>{if(!ok)errors.push(msg)}
scene.updateMatrixWorld()
assert.equal(new Set(sources.map(s=>s.id)).size,sources.length)
for(const s of sources){
  assert(new URL(s.url).protocol==='https:'&&s.date&&s.trust&&s.use&&s.title,s.id)
}
assert.equal(Object.keys(byId).length,places.length)
// v16 sample heights inside the campus, in the hillside transition and beyond it.
for(const [x,z,h] of [[-20,-20,0],[250,0,.08656],[251,110,6.034973],[650,10,114.721461]]){
  assert(Math.abs(hillside(x,z)-h)<.000001,'山坡采样偏移 '+[x,z])
}
assert.equal(terrainGrade(-396.35,35.12),0,'西门坡道从校门标高起步')
assert(terrainGrade(-360.41,47.69)<1&&terrainGrade(-360.41,47.69)>terrainGrade(...byId.gate.entry),'西门入口道路应从低处开始上坡')
assert.equal(terrainGrade(-94.82,140.61),0,'西门坡道应平顺接回湖区地坪')
assert.equal(terrainGrade(0,100),0,'西门坡道不得抬高远离道路的校园')
assert(westRampPosition(...byId.gate.entry).distance<8,'西门入口应连接到映射求知路')
assert(westRampPosition(...byId.gate.entry).progress<.12,'西门入口应位于求知路低端')
let previousGrade=-1
for(let i=0;i<=12;i++){
  const grade=terrainGrade(-396.35+301.53*i/20,35.12+105.49*i/20)
  assert(grade>=previousGrade-.02,'西门坡道沿线高程应连续上升')
  previousGrade=grade
}
const mappedWestRoad=roads.find(r=>r.id==='w154533948').points.slice().reverse()
let mappedGrade=0,peak=0
for(let i=1;i<mappedWestRoad.length;i++){
  const samples=Math.ceil(dist(mappedWestRoad[i-1],mappedWestRoad[i])/1.5)
  for(let k=0;k<=samples;k++){
    const grade=terrainGrade(...interp(mappedWestRoad[i-1],mappedWestRoad[i],k/samples))
    assert(Math.abs(grade-mappedGrade)<.05,'求知路中心线不应出现高差突变')
    peak=Math.max(peak,grade)
    mappedGrade=grade
  }
}
assert(peak>2.35)
const pavement=new T.Scene()
paving(pavement)
const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0))
let roadError=0
along(mappedWestRoad,2,([x,z])=>{
  ray.ray.origin.set(x,5,z)
  const hit=ray.intersectObject(pavement.getObjectByName('asphalt'))[0]
  assert(hit,'求知路路面有缺口 '+[x,z])
  roadError=Math.max(roadError,Math.abs(hit.point.y-world.height(x,z)))
},1)
assert(roadError<.035,'求知路路面与步行高度偏差 '+roadError)
const fence=scene.getObjectByName('Campus_Perimeter_Fence')
assert.deepEqual(fence.userData.openings.map(o=>o.id),['west','north','footway','footway','footway'])
for(const {point,road} of fence.userData.openings){
  const line=roads.find(r=>r.id===road).points
  const i=line.findIndex((p,j)=>j>0&&segmentSq(line[j-1],p,...point)<.001)
  assert(i>0&&world.clear(line[i-1],line[i]),'围栏堵住通道 '+road)
}
for(const wall of world.solids.slice(0,fence.userData.segments))
  assert(world.blocked(...interp(wall[0],wall[2],.5)),'围栏缺碰撞')
for(const t of plan.plants){
  assert.equal(t.y,terrainGrade(t.x,t.z))
  assert(!world.nearRoad(t.x,t.z,-.12),'树干在路面内 '+[t.x,t.z])
  assert(!world.isWater(t.x,t.z)&&!touches(byId.track.poly,t.x,t.z,4*t.size),'树冠侵入场地或树干落水')
}
const align=JSON.parse(readFileSync('evidence/alignment.json'))
assert.equal(align.samples.length,21)
assert(align.samples.slice(4,13).every(p=>p.offset_m<6))
assert.equal(features.filter(f=>f.tags.building==='dormitory').length,9)
assert(plan.plants.length>400&&plan.lights.length>60)
for(const road of roads.filter(r=>r.kind==='path')){
  along(road.points,.2,([x,z])=>{
    for(const p of places)if(p.group!=='site'&&pointIn(p.poly,x,z)&&!p.holes.some(h=>pointIn(h,x,z))){
      assert.fail('补充路轴穿过 '+p.id+' '+[x,z])
    }
    assert(!water.some(w=>pointIn(w,x,z)),'补充路轴穿过水面')
  })
}
const ids=new Set()
scene.traverse(o=>{
  if(o.userData.placeId)ids.add(o.userData.placeId)
  if(!o.geometry)return
  const p=o.geometry.attributes.position
  for(let i=0;i<p.array.length;i++)assert(Number.isFinite(p.array[i]),'invalid position '+o.name)
  if(o.isInstancedMesh)for(const x of o.instanceMatrix.array)assert(Number.isFinite(x),'invalid instance '+o.name)
})
for(const p of places){
  check(!world.blocked(...p.entry),'入口遮挡 '+p.id)
  check(!world.blocked(...p.stop),'导航落点遮挡 '+p.id)
  if(p.entry!==p.stop)check(world.clear(p.stop,p.entry),'落点到门前不通 '+p.id)
  check(p.sources.every(k=>sources.some(t=>t.id===k)),'来源 '+p.id)
  check(p.description&&p.note&&p.facade&&p.levels&&p.interior&&p.confidence,'缺字段 '+p.id)
  if(p.group!=='site')check(ids.has(p.id),'缺少可点击网格 '+p.id)
}
assert.equal(world.blocked(-387.4,38.31),false)
assert(world.clear([-387.4,38.31],xy(-303,162)),'正门直入')
assert(!visibleFrom(xy(-161,221),2,xy(-161,313),14,'researchN'))
assert(visibleFrom(xy(-161,221),72,xy(-161,313),67,'researchN'))
assert(visibleFrom(byId.dorm1.stop,1.64,byId.dorm1.entry,4,'dorm1'))
for(const id of ['admin','labA','labB','labC','teaching','gym','canteen','center','biomed']){
  const p=byId[id],pt=[p.x,p.z]
  check(world.blocked(...pt)||!world.clear(p.entry,pt),'楼体穿行 '+id)
}
for(const id of ['dorm1','dorm2','dorm3','dorm4','dorm5','dorm6','dorm7','dorm8','dorm9']){
  const p=byId[id]
  const floors=id==='dorm1'||id==='dorm3'?7:6
  assert(p.sources.includes('B28')&&p.floors===floors&&p.levels.startsWith(floors+' 层'))
  const roof=new T.Box3().setFromObject(scene.getObjectByName(id)).max.y
  assert(Math.abs(roof-(floors*3.2+1.36))<.01&&Math.abs(roof-p.height)<.05,'公寓屋面 '+id)
  assert(places.every(q=>q===p||dist(p.stop,p.entry)<dist(p.stop,q.entry)),'公寓落点更靠近其他入口 '+id)
  assert(!world.clear(p.entry,[p.x,p.z]),'公寓外墙 '+id)
  const link=roads.find(r=>r.kind==='path'&&r.points.at(-1)===p.entry)
  assert(link&&world.clear(...link.points),'公寓门前接道 '+id)
  const street=roads.find(r=>r.name===(Number(id.slice(4))<=4?'莘园路':'兰蕙路'))
  assert(street.points.some((b,i)=>i&&segmentSq(street.points[i-1],b,...link.points[0])<.001),'公寓接道落点 '+id)
}
for(const [x,z] of [[0,200],[-32,190],[38,206],xy(-71,-20),[125,158]]){
  assert(world.isWater(x,z),'水面保护 '+[x,z])
  assert(world.blocked(x,z))
}
const bank=world.move([-34,138],0,110)
assert(bank[1]<154&&!world.isWater(...bank),'向湖内移动时必须停在岸边')
for(let i=0;i<=100;i++){
  const a=interp(...bridge,i/100)
  check(!world.blocked(...a),'桥面 '+i)
}
// Check actual road axes independently of the navigator's ability to detour.
const interrupted=[]
let roadMetres=0
for(const r of roads){
  let a=r.points[0],length=0
  for(const b of r.points.slice(1)){
    const end=world.move(a,b[0]-a[0],b[1]-a[1],false)
    if(dist(end,b)>.001){
      interrupted.push(r.id||uv(...r.points[0]).map(Math.round).join(','))
      break
    }
    length+=dist(a,b);a=end
  }
  if(dist(a,r.points.at(-1))<.001&&length)roadMetres+=length
}
// See evidence/audit-roads.md for crop, boundary and building conflicts.
assert.deepEqual(interrupted.sort(),['w154533953','w198205006','w542358846','w598166066','w908127845',
  'w954223730','w954223731','w954223738','w954223744','w1352688017','w1558546522',
  '-287,296','-286,296','-183,-216'].sort())
// Keep the original mapped axes above. Check walkable setbacks at solid edges separately.
function checkBothWays(id,line){
  for(let i=1;i<line.length;i++)for(const [a,b] of [[line[i-1],line[i]],[line[i],line[i-1]]]){
    assert(dist(world.move(a,b[0]-a[0],b[1]-a[1],false),b)<.001,id+' 路段受阻')
  }
}
const axis=id=>roads.find(r=>r.id===id).points
for(const [id,at] of [['w542358846',-1],['w954223730',-1],['w954223731',0],['w954223738',-1],['w598166066',-2]]){
  const line=axis(id).slice()
  const i=at<0?line.length+at:at,a=line[i],b=line[i?i-1:1]
  assert(world.blocked(...a),id+' 应保留实体碰撞')
  line[i]=interp(a,b,.8/dist(a,b))
  assert(world.nearRoad(...line[i],-radius))
  checkBothWays(id,line)
}
checkBothWays('w954223744',axis('w954223744').slice(1))
const outer=axis('w154533953'),cut=bounds[0]+radius
const first=outer.findIndex(([x])=>x>=cut),a=outer[first-1],b=outer[first]
checkBothWays('w154533953',[interp(a,b,(cut-a[0])/(b[0]-a[0])),...outer.slice(first)])
assert.deepEqual(lakeLoop[0],lakeLoop.at(-1))
assert(lakeLoop.some(p=>p===bridge[1]))
for(const [u,v,w,a] of crossings){
  const end=t=>xy(u+a*t,v+(1-a)*t)
  assert(world.clear(end(-w/2),end(w/2)),'斑马线受阻 '+[u,v])
}
assert(plan.lights.every(([x,z])=>!world.isWater(x,z)),'路灯落水')
console.log({clearAxes:roads.length-interrupted.length,roadMetres:+roadMetres.toFixed(2),crossings:crossings.length})
let total=0,metres=0,points=0
function walk(a,b,title){
  const path=route(a,b)
  check(path?.length,'不可达 '+title)
  if(!path)return
  for(const dest of path){
    const from=a,d=dist(a,dest)
    metres+=d
    const n=Math.ceil(d/.12)
    for(let k=1;k<=n;k++){
      const v=interp(from,dest,k/n),h=world.height(...a)
      const q=world.move(a,v[0]-a[0],v[1]-a[1],false)
      if(dist(v,q)>.0001||world.blocked(...q)||Math.abs(world.height(...q)-h)>.321){
        errors.push('实走阻断 '+title+' '+JSON.stringify({from,dest,v,q}))
        return
      }
      a=q;points++
    }
  }
  check(dist(a,b)<.005,'未抵达 '+title)
  total++
}
assert.equal(map.parking.length,2)
for(const p of map.parking)walk(byId.gate.entry,p,'停车标注 '+p)
const basketballCourts=[...Array.from({length:9},(_,i)=>[-108.35+i%3*19.65,51.1+Math.floor(i/3)*33.1]),[-237,-121],[-217,-121]]
for(const [u,v] of basketballCourts){
  const court=xy(u,v)
  assert(Math.abs(world.height(...court)-1)<.01,'篮球场面应处于比跑道高约一米的平台 '+[u,v])
}
for(const [a,b,v] of [[-141.5,-117.8,88.7],[-187,-208,-121]]){
  for(let i=1;i<20;i++){
    const p=xy(a+(b-a)*i/20,v)
    ray.ray.origin.set(p[0],5,p[1])
    const hit=ray.intersectObjects(scene.children.filter(g=>g.name==='Inferred_Basketball_Access_Ramp'))[0]
    assert(hit&&Math.abs(hit.point.y-world.height(...p))<.045,'篮球坡道网格和碰撞面应一致 '+p)
  }
}
for(let i=0;i<6;i++)assert(Math.abs(world.height(...xy(-89.3,133.875+(i+.5)*.36))-(6-i)/6)<.001)
const mainCourt=xy(-88.7,84.2),westCourt=xy(-217,-121)
const mainCourtRoute=route(byId.track.entry,mainCourt),westCourtRoute=route(byId.track.entry,westCourt)
assert(mainCourtRoute?.length,'操场至主篮球场应可走通')
assert(westCourtRoute?.length,'操场至西侧篮球场应可走通')
for(const [path,v] of [[mainCourtRoute,88.7],[westCourtRoute,-121]]){
  let rampMetres=0
  along([byId.track.entry,...path],.25,p=>{
    const h=world.height(...p)
    if(Math.abs(uv(...p)[1]-v)<2.81&&h>.1&&h<.9)rampMetres+=.25
  })
  assert(rampMetres>15,'需沿篮球场坡道实际步行 '+v)
}
for(const [u,v] of basketballCourts)walk(byId.track.entry,xy(u,v),'操场至篮球场 '+[u,v])
let prev=[-387.4,38.31]
const visits=['gate','lake','admin','library','teaching','dorm1','canteen','gym','track','bridge','pavilion','north']
const gateAdmin=route(byId.gate.entry,byId.admin.entry)
assert(gateAdmin?.length,'西门到行政楼路线应可达')
const gateAdminLevels=[world.height(...byId.gate.entry),...gateAdmin.map(p=>world.height(...p))]
assert(Math.max(...gateAdminLevels)>1.25,'西门至行政楼导航必须实际经过明显爬升段')
assert(Math.max(...gateAdminLevels)>gateAdminLevels[0]+1.5,'西门至行政楼路线应沿求知路实际爬升')
assert(Math.abs(gateAdminLevels.at(-1)-world.height(...byId.admin.entry))<.01,'行政楼终点应落在可达门前平台')
assert(gateAdmin.some(q=>westRampPosition(...q).progress>.5&&westRampPosition(...q).distance<15),'西门至行政楼路线应沿求知路继续上坡')
assert(gateAdminLevels.some((h,i)=>i>0&&h-gateAdminLevels[i-1]>.08),'西门至行政楼导航应包含连续上坡高程变化')
for(let i=1;i<gateAdmin.length;i++)assert(world.clear(gateAdmin[i-1],gateAdmin[i]),'西门上坡导航段地面连续')
for(const id of visits){
  walk(prev,byId[id].entry,id);prev=byId[id].entry
}
for(const p of places)if(p.id!=='gate')walk(byId.gate.entry,p.entry,'西门到'+p.id)
for(const p of places)if(p.entry!==p.stop)walk(byId.gate.entry,p.stop,'西门到门前 '+p.id)
for(const [from,to] of [['pavilion','dorm5'],['gallery','nursery']]){
  walk(byId[from].stop,byId[to].stop,from+' → '+to)
}
if(process.argv.includes('--all-pairs')){
  let pairs=0
  for(const from of places)for(const to of places){
    if(from===to)continue
    let p=from.stop
    const path=route(p,to.stop),name=from.id+' → '+to.id
    assert(path?.length,name)
    for(const q of path){
      p=world.move(p,q[0]-p[0],q[1]-p[1],false)
      assert(dist(p,q)<.0001,name+' 实走受阻 '+p)
    }
    assert(dist(p,to.stop)<.0001,name)
    pairs++
  }
  console.log({pairs})
}
for(const q of [[130.8,90],[142,79],[146,74.6],[128.2,35]])walk(byId.library.entry,xy(...q),'图书馆 '+q)
assert.equal(byId.biomed.confidence,'合理推断')
for(let i=0;i<4;i++){
  const [x,z]=xy(-161,220.88+i*.4)
  ray.set(new T.Vector3(x,1,z),new T.Vector3(0,-1,0))
  assert(Math.abs(ray.intersectObject(scene.getObjectByName('admin'),true)[0].point.y-world.height(x,z))<.001)
}
assert(!world.clear(xy(-161,223),xy(-161,227)),'行政楼弧形门厅应封闭')
for(const id of ['researchN','researchS','biomed']){
  const {x,z,height}=byId[id]
  ray.set(new T.Vector3(x,160,z),new T.Vector3(0,-1,0))
  const hit=ray.intersectObject(scene.getObjectByName(id),true)[0]
  assert(Math.abs(hit.point.y-height)<.1,id+' 屋面与标注高度不符')
}
for(const [id,u,v,width] of [['labB',52.6,72.54,12.3],['library',103.86,74.48,11.74]]){
  for(const side of [-1,1])assert(world.blocked(...xy(u+side*width*.49,v+.26)),id+' 连廊立柱')
  const [x,z]=xy(u,v+4),[dx,dz]=xy(0,-1)
  ray.set(new T.Vector3(x,10,z),new T.Vector3(dx,0,dz))
  const hit=ray.intersectObjects(scene.children,true)[0]
  assert.equal(hit.object.parent.userData.placeId,id,'连廊点选归属')
}
for(const id of ['labA','library','gym','admin','teaching','industryN']){
  const p=byId[id], [x,z]=p.entry, h=world.height(x,z)
  ray.set(new T.Vector3(x,h+.32,z),new T.Vector3(0,-1,0))
  const hits=ray.intersectObjects(scene.children,true)
  if(h>.02)check(hits.length&&Math.abs(hits[0].point.y-h)<.08,'门前悬空 '+id)
}
console.log(JSON.stringify({places:places.length,trees:plan.plants.length,lights:plan.lights.length,obstacles:world.solids.length,surfaces:world.surfaces.length,sources:sources.length,routes:total,distance:+metres.toFixed(2),steps:points,errors},null,2))
assert.deepEqual(errors,[])
