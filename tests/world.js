import assert from 'node:assert/strict'
import {buildWorld} from '../src/world.js'
import {visibleFrom} from '../src/navigation.js'
import {byId,places,water,bridge,features,roads} from '../src/campus.js'
import {sources} from '../src/sources.js'
import {dist,interp,xy,pointIn,along} from '../src/geo.js'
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
  assert(!world.clear(p.entry,[p.x,p.z]),'公寓外墙 '+id)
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
let prev=[-387.4,38.31]
const visits=['gate','lake','admin','library','teaching','dorm1','canteen','gym','track','bridge','pavilion','north']
for(const id of visits){
  walk(prev,byId[id].entry,id);prev=byId[id].entry
}
for(const p of places)if(p.id!=='gate')walk(byId.gate.entry,p.entry,'西门到'+p.id)
for(const p of places)if(p.entry!==p.stop)walk(byId.gate.entry,p.stop,'西门到门前 '+p.id)
for(const q of [[130.8,90],[142,79],[146,74.6],[128.2,35]])walk(byId.library.entry,xy(...q),'图书馆 '+q)
const ray=new T.Raycaster()
assert.equal(byId.biomed.confidence,'合理推断')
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
