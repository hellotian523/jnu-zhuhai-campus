import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as THREE from 'three'
import {blockData} from '../src/block-data.js'
import {buildBlocks} from '../src/blocks.js'
import {buildLibrary} from '../src/block-library.js'
import {xy,uv,touches,pointIn,dist,interp} from '../src/geo.js'
import {models} from './models.js'
import dining from '../modeling/dining.json' with {type:'json'}

const features=JSON.parse(readFileSync(new URL('../evidence/osm.json',import.meta.url),'utf8'))
const places=blockData.map(p=>{
  const f=features.find(f=>f.id===p.feature)
  return f ? {...p,poly:f.points,holes:f.holes} : p
})
const scene=new THREE.Scene(), solids=[], paths=[]
buildBlocks({scene,features,places,models,solid:p=>solids.push(p),surface:(p,h)=>paths.push([p,h]),label:()=>new THREE.Group()})
scene.updateMatrixWorld(true)
const blocked=q=>solids.some(p=>touches(p,...q,.34))
const height=q=>Math.max(0,...paths.filter(([p])=>pointIn(p,...q)).map(([,h])=>typeof h==='function'?h(...q):h))
for(const p of places){
  const group=scene.getObjectByName(p.id)
  assert(group && group.userData.placeId===p.id,p.id)
  assert(!blocked(p.entry),p.id+' 入口被占用')
}

let samples=0
function walk(...vertices) {
  let prev=height(xy(...vertices[0]))
  for(let i=1;i<vertices.length;i++) {
    const a=vertices[i-1],b=vertices[i],n=Math.ceil(dist(a,b)/.08)
    for(let j=0;j<=n;j++){
      const local=interp(a,b,j/n),q=xy(...local)
      assert(!blocked(q),'墙体或家具占路 '+local)
      const y=height(q)
      assert(Math.abs(y-prev)<=.321,'台阶不连续 '+local+' '+prev+' → '+y)
      prev=y
      samples++
    }
  }
  return prev
}
const door=uv(...places.find(p=>p.id==='library').entry)
assert.equal(walk([130.8,121],door,[130.8,81.6]),2.08)
assert.equal(walk([130.8,90],[135.9,90],[135.9,88.1]),2.08)
assert(blocked(xy(135.9,86.5))&&blocked(xy(135.9,82.86)),'新书区坐凳和书架应阻挡步行')
assert.equal(walk([130.8,90],[142,89],[142,79],[146,79],[146,74.6],[175,74.6]),2.08)
assert.equal(walk([130.8,90],[120,89],[120,68],[128.2,68],[128.2,35],[131.6,35],[131.6,40],[163,40]),2.08)
assert.equal(walk([-78,-175.9],[-94.5,-175.9]),4.86)
assert(blocked(xy(131,79.3)) && blocked(xy(149.36,71.82)) && blocked(xy(135.4,24.77)))
// Node skips decoding the GLB's embedded texture. Exercise the browser's asset branch too.
const baySolids=[]
buildLibrary({scene:new THREE.Scene(),models:{libraryBay:new THREE.Group()},solid:p=>baySolids.push(p),
  surface:()=>{},label:()=>new THREE.Group()},places.find(p=>p.id==='library'))
assert(baySolids.some(p=>pointIn(p,...xy(149.36,71.82))),'Blender 工位缺少碰撞体')
assert(!baySolids.some(p=>pointIn(p,149.36,71.82)),'局部坐标在馆外产生了隐形工位')

const ray=new THREE.Raycaster(new THREE.Vector3(),new THREE.Vector3(0,-1,0),0,.69)
function stepTest(id,x,z,runX,runZ,count) {
  const g=scene.getObjectByName(id)
  for(let i=0;i<count;i++){
    const q=xy(x+(i+.5)*runX,z+(i+.5)*runZ)
    const y=height(q)
    ray.ray.origin.set(q[0],y+.38,q[1])
    const top=ray.intersectObject(g)[0]?.point.y
    assert(Math.abs(y-top)<.01,id+' 第 '+(i+1)+' 级几何不符 '+y+' / '+top)
  }
}
stepTest('library',130.94,114.94,0,.344,13)
stepTest('gym',-134.8+44.46,-175.9,.355,0,27)
assert.equal(height(places.find(p=>p.id==='gym').entry),4.86,'体育馆入口应落在上平台')
for(const side of [-1,1])assert(blocked(xy(-134.8+43.68,-175.9+side*6.05)),'体育馆雨棚柱缺碰撞')
const {u,v,steps,run,rise,front,floor}=dining
assert.equal(walk([u,-141],[u,-158.6]),floor+steps*rise)
assert.equal(walk([u,-158.6],[u,-141]),0)
assert(blocked(xy(u+2.5,v-4))&&blocked(xy(u-2.1,v))&&blocked(xy(u,-160)))
stepTest('canteen',u,v+front,0,-run,steps)
console.log(places.length+' 处入口，'+samples+' 个实走点，'+(40+steps)+' 级台阶网格与步行高度一致。')
