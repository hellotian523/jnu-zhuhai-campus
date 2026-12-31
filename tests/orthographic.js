import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {roads} from '../src/campus.js'

const [file='index.html',out='.work/plan']=process.argv.slice(2)
const width=1600,height=1800,scale=.55,left=-500,north=-340
const ortho=await build({stdin:{contents:'import {OrthographicCamera} from "three/src/cameras/OrthographicCamera.js";window.PlanCamera=OrthographicCamera',
  resolveDir:process.cwd()},bundle:true,minify:true,write:false,format:'iife',platform:'browser'})
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
  const page=await browser.newPage({offline:true,viewport:{width,height},deviceScaleFactor:1})
  const errors=[]
  page.on('pageerror',e=>errors.push(String(e)))
  page.on('console',m=>{if(m.type()==='error'||m.type()==='warning')errors.push(m.text())})
  page.on('request',r=>{if(!r.url().startsWith('file:'))errors.push(r.url())})
  await page.goto(pathToFileURL(resolve(file)).href+'#verify')
  await page.waitForFunction(()=>window.survey,null,{timeout:90000})
  // The test supplies only a camera. Geometry, materials and transforms come from the shipped page.
  await page.addScriptTag({content:ortho.outputFiles[0].text})
  const result=await page.evaluate(({width,height,scale,left,north})=>{
    const {renderer,scene,places}=survey
    survey.manual()
    survey.action('overview')
    survey.render()
    const w=width*scale,h=height*scale
    const cam=new PlanCamera(-w/2,w/2,h/2,-h/2,.1,2800)
    cam.position.set(left+w/2,560,north+h/2)
    cam.up.set(0,0,-1)
    cam.lookAt(cam.position.x,0,cam.position.z)
    cam.updateMatrixWorld(true)
    renderer.render(scene,cam)
    const project=(x,y,z)=>{
      const v=cam.position.clone().set(x,y,z).project(cam)
      return [(v.x+1)*width/2,(1-v.y)*height/2]
    }
    const image=renderer.domElement.toDataURL('image/jpeg',.96).split(',')[1]
    const markers=places.map(p=>({id:p.id,name:p.name,location:[p.x,p.z],base:project(p.x,0,p.z),
      roof:project(p.x,p.height,p.z),placed:!!scene.getObjectByName(p.id)}))
    return {image,markers,triangleCount:renderer.info.render.triangles}
  },{width,height,scale,left,north})
  assert.deepEqual(errors,[])
  assert(result.triangleCount>100000)
  for(const {id,location:[x,z],base:[i,j],roof:[p,q]} of result.markers){
    assert(Math.abs((x-left)/scale-i)<1e-4&&Math.abs((z-north)/scale-j)<1e-4,id+' projection')
    assert(Math.hypot(i-p,j-q)<1e-4&&i>0&&i<width&&j>0&&j<height,id+' height or bounds')
  }
  const image=Buffer.from(result.image,'base64')
  assert(image.length>100000&&image.readUInt16BE(0)===0xffd8)
  const data={sha256:createHash('sha256').update(readFileSync(file)).digest('hex'),width,height,scale,left,north,
    markers:result.markers,triangleCount:result.triangleCount,errors}
  mkdirSync(out,{recursive:true})
  writeFileSync(out+'/north.jpg',image,{flag:'wx'})
  writeFileSync(out+'/camera.json',JSON.stringify(data,null,2)+'\n',{flag:'wx'})
  writeFileSync(out+'/road-lines.json',JSON.stringify(roads)+'\n',{flag:'wx'})
  console.log(data.sha256,data.markers.length,'projected locations, triangles',data.triangleCount)
}finally{await browser.close()}
