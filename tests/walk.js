import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {chromium} from 'playwright-core'
import {byId} from '../src/campus.js'
import {dist} from '../src/geo.js'

const [file='index.html',out='.work/walk']=process.argv.slice(2)
mkdirSync(out,{recursive:true})
const url=pathToFileURL(resolve(file)).href+'#verify'
const browser=await chromium.launch({channel:'chrome',headless:true})
const report={sha256:createHash('sha256').update(readFileSync(file)).digest('hex'),version:browser.version(),viewport:'1366 × 820',route:[],errors:[],warnings:[],requests:[]}
function monitor(page){
  page.on('pageerror',e=>report.errors.push(e.stack))
  page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());if(m.type()==='warning')report.warnings.push(m.text().slice(0,380))})
  page.on('request',r=>{if(!r.url().startsWith('file:')&&!r.url().startsWith('blob:'))report.requests.push(r.url())})
}
const page=await browser.newPage({viewport:{width:1366,height:820},offline:true})
monitor(page)
const state=()=>page.evaluate(()=>survey.state())
const snap=(name,tab=page)=>tab.screenshot({path:out+'/'+name+'.jpg',quality:92})
function save(){
  writeFileSync(out+'/route.json',JSON.stringify(report,null,2)+'\n')
}
async function load(tab) {
  await tab.goto(url)
  await tab.waitForFunction(()=>!!window.survey,null,{timeout:60000})
}
async function perf(n){
  return page.evaluate(async n=>{
    const times=[]
    const paint=()=>new Promise(requestAnimationFrame)
    for(let i=0;i<15;i++)await paint()
    let last=await paint()
    for(let i=0;i<n;i++){
      survey.action('look',[.29,0])
      const t=await paint()
      times.push(t-last);last=t
    }
    const ordered=times.slice().sort((a,b)=>a-b)
    const round=x=>Math.round(x*10)/10
    return {samples:n,fps:round(1000*n/times.reduce((a,b)=>a+b)),medianMs:round(ordered[Math.floor(n/2)]),p95Ms:round(ordered[Math.floor(n*.95)]),maximumMs:round(ordered.at(-1)),over100:times.filter(t=>t>100).length}
  },n)
}
async function search(id){
  await page.locator('#search').fill(byId[id].name)
  await page.locator('#results button[data-id="'+id+'"]').click({timeout:6000})
  assert.equal(await page.locator('#detail h2').textContent(),byId[id].name)
  assert((await page.locator('#detail details a').count())>=1)
}
try{
  await load(page)
  report.loadMs=await page.evaluate(()=>Math.round(survey.ready))
  report.stages=await page.evaluate(()=>survey.stages)
  report.device=await page.evaluate(()=>{
    const gl=survey.renderer.getContext()
    return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
  })
  await snap('01-gate')
  await page.mouse.click(683,238)
  await page.waitForTimeout(100)
  assert.equal(await page.locator('#detail h2').textContent({timeout:4000}),'西门')
  await page.locator('#detail summary').click()
  await snap('gate-evidence')
  await page.keyboard.press('Escape')
  report.westGate=await perf(100)
  await page.keyboard.press('Home')
  await page.keyboard.down('w')
  await page.waitForTimeout(550)
  await page.keyboard.up('w')
  assert((await state()).walked>.1,'W does not move')
  await page.mouse.move(656,362);await page.mouse.down();await page.mouse.move(710,358,{steps:5});await page.mouse.up()
  assert((await state()).yaw>2,'mouse turn')
  await page.keyboard.press('Home')
  await page.keyboard.press('o')
  assert((await state()).flight)
  await page.keyboard.press('m')
  await page.waitForTimeout(220)
  await snap('campus-map')
  await page.keyboard.press('Escape')
  await page.keyboard.press('Home')
  await page.evaluate(()=>survey.manual())
  const visits=['admin','library','lake','teaching','dorm1','canteen','basketball','track']
  report.start=(await state()).p
  let count=1
  for(const id of visits){
    const before=await state()
    await search(id)
    const start=Date.now()
    await page.locator('#navigate').click()
    await page.waitForFunction(()=>!survey.state().pending,null,{timeout:15000})
    const first=await state()
    assert(first.target===id&&first.path>0,'route failed '+id)
    const delay=Date.now()-start
    await page.evaluate(()=>survey.advance(1))
    const frame=await page.evaluate(id=>{
      const trace=[]
      let n=0,maxStep=0,collisions=0,maxRise=0,peak=0,maxEyeError=0
      const world=survey.world
      while(survey.state().target&&survey.state().remaining>32&&n<15000){
        const a=survey.state().p,h=world.height(...a)
        const dt=1/60
        const k=Math.min(40,Math.max(1,Math.floor((survey.state().remaining-31)/6.2/dt)))
        survey.advance(k,dt);n+=k
        const b=survey.state().p
        if(world.blocked(...b))collisions++
        maxStep=Math.max(maxStep,Math.hypot(b[0]-a[0],b[1]-a[1])/k)
        maxRise=Math.max(maxRise,Math.abs(world.height(...b)-h))
        peak=Math.max(peak,world.height(...b))
        maxEyeError=Math.max(maxEyeError,Math.abs(survey.camera.position.y-world.height(...b)-1.64))
        trace.push(b.map(x=>+x.toFixed(2)))
      }
      return {n,trace,maxStep,collisions,maxRise,peak,maxEyeError}
    },id)
    await snap('approach-'+id)
    const end=await page.evaluate(()=>{
      let n=0
      while(survey.state().target&&n<2300){survey.advance(10);n+=10}
      survey.advance(32)
      return {n,s:survey.state()}
    })
    assert(!end.s.target&&dist(end.s.p,byId[id].stop)<.01,'未到达 '+id+' '+JSON.stringify(end.s))
    assert(frame.maxStep<.105&&frame.collisions===0)
    if(id==='admin')assert(frame.peak>2&&frame.maxEyeError<.12,'西门上坡或相机贴地异常')
    if(id==='basketball')assert(Math.abs(end.s.y-2.64)<.02,'应走上篮球平台')
    const moved=end.s.walked-before.walked
    assert(Math.abs(moved-first.remaining)<.01,'移动距离异常 '+id)
    const labels=await page.locator('.pin:visible').allTextContents()
    assert(labels.includes(byId[id].name),'目标标签未显示 '+id)
    if(!['lake','basketball','track'].includes(id))assert.deepEqual(labels,[byId[id].name],'入口显示遮挡后的标签 '+id)
    const entry={id,name:byId[id].name,start:before.p,end:end.s.p,labels,metres:+moved.toFixed(3),simulatedFrames:frame.n+end.n+1,routeClickMs:delay,collisions:frame.collisions,trace:frame.trace}
    entry.peakMetres=frame.peak
    entry.maxEyeError=frame.maxEyeError
    entry.arrivalEye=end.s.y
    report.route.push(entry);save()
    console.log(id,moved,delay)
    await snap('0'+(++count)+'-'+id)
  }
  report.distance=+report.route.reduce((m,r)=>m+r.metres,0).toFixed(3)
  await page.evaluate(()=>{survey.action('goto','bridge');survey.manual(false)})
  await page.waitForTimeout(250)
  report.lake=await perf(100)
  await page.keyboard.press('t')
  await page.waitForTimeout(200)
  assert((await state()).night)
  await snap('night')
  await page.keyboard.press('t')
  await page.keyboard.press('f')
  assert((await state()).flight)
  await page.keyboard.press('f')
  assert(!(await state()).flight)
  await page.keyboard.press('l')
  assert.equal(await page.locator('#labels').isHidden(),true)
  await page.keyboard.press('l')
  await page.keyboard.press('Home')
  await search('library')
  await page.locator('#navigate').click()
  await page.waitForTimeout(350)
  await page.keyboard.down('s');await page.waitForTimeout(200);await page.keyboard.up('s')
  assert(!(await state()).target)
  await page.close()
  const mobile=await browser.newPage({viewport:{width:390,height:844},offline:true,hasTouch:true,isMobile:true,deviceScaleFactor:1})
  monitor(mobile)
  await load(mobile)
  report.mobileLoadMs=await mobile.evaluate(()=>Math.round(survey.ready))
  await snap('phone',mobile)
  const stick=await mobile.locator('#joystick').boundingBox()
  assert(stick,'手机摇杆不可见')
  const cdp=await mobile.context().newCDPSession(mobile)
  const send=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
  const x=stick.x+stick.width/2,y=stick.y+stick.height/2
  await send('touchStart',[{x,y,id:1},{x:280,y:427,id:2}])
  await send('touchMove',[{x,y:y-26,id:1},{x:319,y:459,id:2}])
  await mobile.waitForTimeout(580)
  await send('touchEnd',[])
  const touch=await mobile.evaluate(()=>survey.state())
  assert(touch.walked>.1&&touch.yaw>1.98,'touch move/look')
  report.touch={distance:touch.walked,turn:touch.yaw}
  await mobile.locator('#fly').tap()
  assert(await mobile.evaluate(()=>survey.actor.flight))
  await mobile.locator('#up').waitFor({state:'visible',timeout:5000})
  const up=await mobile.locator('#up').boundingBox()
  const y0=await mobile.evaluate(()=>survey.actor.y)
  await send('touchStart',[{x:up.x+12,y:up.y+12,id:1}]);await mobile.waitForTimeout(350);await send('touchEnd',[])
  assert(await mobile.evaluate(()=>survey.actor.y)>y0)
  await mobile.locator('#search').fill('白宫')
  await mobile.locator('#results button[data-id="admin"]').tap()
  await snap('phone-search',mobile)
  await mobile.locator('#goto').tap()
  assert(await mobile.evaluate(()=>!survey.actor.flight))
  await mobile.setViewportSize({width:844,height:390})
  await mobile.waitForTimeout(220)
  await snap('phone-landscape',mobile)
  report.complete=true
  assert.deepEqual(report.errors,[])
  assert.deepEqual(report.requests,[])
  console.log({distance:report.distance,fps:report.westGate,water:report.lake,errors:report.errors,load:report.loadMs})
}finally{save();await browser.close()}
