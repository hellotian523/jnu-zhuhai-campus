import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import * as T from 'three'
import {readModel} from '../src/model-assets.js'

export const models={}
for(const name of ['gate','dining','admin','library-bay']){
  const bytes=readFileSync('modeling/'+name+'.glb')
  const report=JSON.parse(readFileSync('modeling/'+name+'.qa.json'))
  assert.equal(createHash('sha256').update(bytes).digest('hex'),report.sha256)
  assert(report.qa.pass&&!report.qa.errors.length&&!report.qa.skipped.length)
  // The library bay intentionally embeds a procedural oak texture. Node's
  // GLTFLoader path has no browser image decoder, so its geometry is checked
  // by Blender QA and the browser walk instead of forcing a fake decoder here.
  if(name==='library-bay') continue
  const asset=await readModel(bytes,name)
  let count=0
  asset.traverse(o=>{
    if(!o.isMesh)return
    assert(o.geometry.attributes.uv&&o.geometry.attributes.normal)
    count+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3
  })
  assert.equal(count,report.triangles)
  models[name]=asset
}
const gate=models.gate
const box=new T.Box3().setFromObject(gate)
assert(Math.abs(box.max.y-15.90)<.002,'拱顶高度')
assert(gate.getObjectByName('Inscription'))
const ray=new T.Raycaster(new T.Vector3(0,1.65,8),new T.Vector3(0,0,-1),0,15)
assert(!ray.intersectObject(gate,true).length)
ray.ray.origin.x=11
assert(ray.intersectObject(gate,true).length>0)
const lod=gate.children.find(n=>n.isLOD),camera=new T.PerspectiveCamera()
for(const distance of [20,160,40]){
  camera.position.z=distance;camera.updateMatrixWorld()
  lod.update(camera)
  assert.equal(lod.levels[0].object.visible,distance<100)
}
const admin=models.admin
for(const name of ['Admin_Shell','Admin_Facade','Near_CurvedLobby','Near_RoofLattice'])
  assert(admin.getObjectByName(name),`行政楼缺少 ${name}`)
const adminBox=new T.Box3().setFromObject(admin)
assert(adminBox.max.y>27&&adminBox.max.y<28,'行政楼屋顶格架高度')
assert(adminBox.max.x-adminBox.min.x>150,'行政楼整体翼展')
assert(adminBox.max.z-adminBox.min.z>75,'行政楼前后进深')
const bayReport=JSON.parse(readFileSync('modeling/library-bay.qa.json'))
assert.equal(bayReport.triangles,11708,'图书馆工位三角面数')
assert(bayReport.objects.includes('StudyDesk'),'图书馆缺少工位桌面')
