import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {chromium} from 'playwright-core'

const [file='.work/performance/candidate.html',out='.work/performance/results',mode]=process.argv.slice(2)
assert(!mode||mode==='--cpu4x','expected --cpu4x or no mode')
const cpuRate=mode?4:1
mkdirSync(out,{recursive:true})
const url=pathToFileURL(resolve(file)).href+'#verify'
const browser=await chromium.launch({channel:'chrome',headless:true})
const report={
  sha256:createHash('sha256').update(readFileSync(file)).digest('hex'),
  browser:browser.version(),
  started:new Date().toISOString(),
  cases:[],errors:[],warnings:[],requests:[]
}

function monitor(page){
  page.on('pageerror',e=>report.errors.push(e.stack||String(e)))
  page.on('console',m=>{
    if(m.type()==='error')report.errors.push(m.text())
    if(m.type()==='warning')report.warnings.push(m.text().slice(0,380))
  })
  page.on('request',r=>{
    if(!r.url().startsWith('file:')&&!r.url().startsWith('blob:'))report.requests.push(r.url())
  })
}

function summarize(values){
  const ordered=values.slice().sort((a,b)=>a-b)
  const at=p=>ordered[Math.min(ordered.length-1,Math.ceil(p*ordered.length)-1)]
  const round=x=>Math.round(x*10)/10
  return {
    samples:values.length,
    fps:round(1000*values.length/values.reduce((a,b)=>a+b,0)),
    p50Ms:round(at(.5)),p95Ms:round(at(.95)),p99Ms:round(at(.99)),
    maxMs:round(ordered.at(-1)),over50:values.filter(t=>t>50).length,
    over100:values.filter(t=>t>100).length
  }
}

async function profile(page,name,frames=180,warmup=48){
  const result=await page.evaluate(async({name,frames,warmup})=>{
    const r=survey.renderer,water=survey.scene.children.find(o=>o.userData.placeId==='lake')
    const counts={screen:0,offscreen:0,cube:0,mirror:0}
    const original=r.render.bind(r)
    r.render=(scene,camera)=>{
      const target=r.getRenderTarget()
      if(camera===water.camera)counts.mirror++
      if(target?.isWebGLCubeRenderTarget)counts.cube++
      else if(target)counts.offscreen++
      else counts.screen++
      return original(scene,camera)
    }
    survey.action('goto','bridge')
    const startCamera=[+survey.camera.rotation.y.toFixed(4),+survey.camera.rotation.x.toFixed(4)]
    function waitFrame(){return new Promise(resolve=>requestAnimationFrame(resolve))}
    const intervals=[],drawTimes=[],longFrames=[]
    let previous=await waitFrame()
    for(let i=-warmup;i<frames;i++){
      const {offscreen,cube,mirror}=counts
      const before=performance.now()
      survey.action('look',[.29,0]);survey.advance(0)
      const draw=performance.now()-before
      // Pair the draw with the following frame boundary, including the first bridge view.
      const current=await waitFrame(),interval=current-previous
      if(interval>50||draw>50)longFrames.push({
        frame:i,intervalMs:+interval.toFixed(2),drawMs:+draw.toFixed(2),
        offscreen:counts.offscreen-offscreen,cube:counts.cube-cube,mirror:counts.mirror-mirror,
        visibility:document.visibilityState
      })
      intervals.push(interval)
      drawTimes.push(draw)
      previous=current
    }
    r.render=original
    const camera=survey.camera,actor=survey.actor
    return {
      name,waterVisible:water?.visible??null,
      position:[+actor.p[0].toFixed(2),+actor.y.toFixed(2),+actor.p[1].toFixed(2)],
      startCamera,endCamera:[+camera.rotation.y.toFixed(4),+camera.rotation.x.toFixed(4)],
      counts:{...counts},intervals,drawTimes,longFrames
    }
  },{name,frames,warmup})
  result.warmup=summarize(result.intervals.splice(0,warmup))
  result.warmupDraw=summarize(result.drawTimes.splice(0,warmup))
  assert.equal(result.intervals.length,frames)
  result.metrics=summarize(result.intervals)
  result.drawMetrics=summarize(result.drawTimes)
  result.intervals=result.intervals.map(v=>+v.toFixed(2))
  result.drawTimes=result.drawTimes.map(v=>+v.toFixed(2))
  return result
}

async function openCase(name,options){
  const page=await browser.newPage({...options,offline:true})
  monitor(page)
  if(cpuRate>1){
    const cdp=await page.context().newCDPSession(page)
    await cdp.send('Emulation.setCPUThrottlingRate',{rate:cpuRate})
  }
  const started=Date.now()
  await page.goto(url)
  await page.waitForFunction(()=>!!window.survey,null,{timeout:60000})
  await page.evaluate(()=>survey.manual(true))
  const load={wallMs:Date.now()-started,appMs:await page.evaluate(()=>Math.round(survey.ready)),stages:await page.evaluate(()=>survey.stages)}
  const device=await page.evaluate(()=>{
    const gl=survey.renderer.getContext()
    const ext=gl.getExtension('WEBGL_debug_renderer_info')
    return {
      renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'not exposed',
      webgl2:survey.renderer.capabilities.isWebGL2,
      viewport:[innerWidth,innerHeight],dpr:devicePixelRatio,
      coarsePointer:matchMedia('(pointer:coarse)').matches
    }
  })
  const enabledA=await profile(page,name+'-mirror-on')
  await page.evaluate(()=>{survey.scene.children.find(o=>o.userData.placeId==='lake').visible=false})
  const disabled=await profile(page,name+'-mirror-off')
  await page.evaluate(()=>{survey.scene.children.find(o=>o.userData.placeId==='lake').visible=true})
  const enabledB=await profile(page,name+'-mirror-on-repeat')
  assert(enabledA.waterVisible&&enabledB.waterVisible&&disabled.waterVisible===false)
  const record={name,cpuRate,load,device,mirrorOn:[enabledA,enabledB],mirrorOff:disabled}
  report.cases.push(record)
  await page.close()
  return record
}

try{
  await openCase('desktop',{viewport:{width:1366,height:820},deviceScaleFactor:1})
  await openCase('touch-emulated',{viewport:{width:390,height:844},deviceScaleFactor:cpuRate>1?2:1,isMobile:true,hasTouch:true})
  assert.deepEqual(report.errors,[],'browser console/page errors')
  assert.deepEqual(report.requests,[],'unexpected network requests in offline run')
  report.complete=true
}finally{
  report.finished=new Date().toISOString()
  writeFileSync(resolve(out,'performance.json'),JSON.stringify(report,null,2)+'\n')
  await browser.close()
}

console.log(JSON.stringify(report,null,2))
