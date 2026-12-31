import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {finishMaterial} from './finishes.js'

export async function readModel(bytes,name){
  const {scene}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')
  if(!scene.children.length)throw Error('模型为空 '+name)
  scene.name='Blender_'+name
  const fine=new T.Group()
  for(const o of [...scene.children])if(o.name.startsWith('Near_'))fine.add(o)
  if(fine.children.length){
    const lod=new T.LOD()
    lod.addLevel(fine,0)
    lod.addLevel(new T.Group(),118,.06)
    scene.add(lod)
  }
  const paints=new Set()
  scene.traverse(o=>{
    if(!o.isMesh)return
    o.castShadow=o.receiveShadow=true
    const m=o.material
    if(m.name==='Clear')o.castShadow=false
    if(paints.has(m))return
    paints.add(m)
    // Sky and façade reflections share the travelling campus probe.
    if(m.name==='Brass'){
      m.metalness=.24;m.roughness=.29
      m.emissive.set(0x573608)
    }
    if(m.name==='Lamp')m.emissive.set(0xffe9ad)
    if(m.name==='Clear'){
      m.transparent=true;m.opacity=.22;m.depthWrite=false
    }
    finishMaterial(m)
  })
  return scene
}
