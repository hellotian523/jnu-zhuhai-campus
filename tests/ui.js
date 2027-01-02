import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
import {bounds,byId} from '../src/campus.js'

const [file='index.html',out='.work/ui']=process.argv.slice(2)
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true})
const page=await browser.newPage({viewport:{width:1366,height:820},offline:true})
const report={sha256:createHash('sha256').update(readFileSync(file)).digest('hex'),browser:browser.version(),errors:[],requests:[],checks:[]}
function monitor(tab){
  tab.on('pageerror',error=>report.errors.push(String(error)))
  tab.on('console',message=>{if(message.type()==='error')report.errors.push(message.text())})
  tab.on('request',request=>{if(!request.url().startsWith('file:')&&!request.url().startsWith('blob:'))report.requests.push(request.url())})
}
monitor(page)
const state=()=>page.evaluate(()=>survey.state())
function check(name,condition){assert(condition,name);report.checks.push(name)}
function save(){writeFileSync(resolve(out,'ui.json'),JSON.stringify(report,null,2)+'\n')}
async function pickOnMap(tab,id,touch=false){
  await tab.locator('#map-toggle')[touch?'tap':'click']()
  await tab.waitForFunction(()=>{
    const c=document.querySelector('#map')
    return c.width===Math.round(c.clientWidth*Math.min(devicePixelRatio,2))&&c.clientHeight>220
  })
  const {x,y,width:w,height:h}=await tab.locator('#map').boundingBox()
  const [x0,z0,x1,z1]=bounds,p=byId[id],s=Math.min((w-28)/(x1-x0),(h-38)/(z1-z0))
  const px=x+w/2+(p.x-(x0+x1)/2)*s,py=y+h/2+(p.z-(z0+z1)/2)*s
  if(touch)await tab.touchscreen.tap(px,py)
  else await tab.mouse.click(px,py)
  await tab.locator('#detail h2').waitFor({timeout:3000})
  check((touch?'tap':'click')+' mapped '+id,await tab.locator('#detail h2').textContent()===p.name)
  await tab.locator('#close-panel').click()
}

try{
  await page.goto(pathToFileURL(resolve(file)).href+'#verify')
  await page.waitForFunction(()=>!!window.survey,null,{timeout:60000})
  check('initial walking mode',!(await state()).flight)
  const transforms=await page.evaluate(()=>{
    let total=0,frozen=0
    survey.scene.traverse(object=>{total++;if(!object.matrixAutoUpdate)frozen++})
    return {total,frozen}
  })
  check('fixed campus transforms are cached',transforms.frozen>transforms.total*.9)
  const refreshed=await page.evaluate(()=>{
    const water=survey.scene.children.find(o=>o.userData.placeId==='lake'&&o.isReflector)
    if(!water||!survey.renderer.extensions.has('EXT_color_buffer_float'))return 'unavailable'
    const matrix=()=>water.material.uniforms.textureMatrix.value.toArray()
    survey.manual()
    let time=performance.now()+100,draws=0
    const now=performance.now
    const renderer=survey.renderer,render=renderer.render
    renderer.render=function(scene,camera){
      if(camera===water.camera)draws++
      return render.call(this,scene,camera)
    }
    try{
      performance.now=()=>time
      survey.action('goto','lake')
      survey.advance(0)
      const first=matrix()
      const initial=draws
      time+=100
      survey.advance(0)
      const still=draws===initial
      survey.action('look',[270,0])
      survey.advance(0)
      const second=matrix()
      survey.action('zoom',260)
      survey.advance(0)
      const zoomed=matrix(),beforeNight=draws
      survey.action('night')
      survey.advance(0)
      return {still,turn:first.some((x,i)=>Math.abs(x-second[i])>.01),zoom:second.some((x,i)=>Math.abs(x-zoomed[i])>.01),night:draws>beforeNight}
    }finally{
      renderer.render=render
      performance.now=now
      if(survey.state().night)survey.action('night')
      survey.action('home')
      survey.manual(false)
    }
  })
  if(refreshed!=='unavailable'){
    check('abrupt turns refresh the lake projection before the next timed update',refreshed.turn)
    check('zoom and night changes immediately refresh the lake',refreshed.zoom&&refreshed.night)
    check('a stationary camera reuses the lake reflection',refreshed.still)
  }
  const planning=await page.evaluate(async()=>{
    survey.manual()
    survey.action('goto','track')
    let last=performance.now(),maximum=0,ticks=0
    const sample=()=>{const now=performance.now();maximum=Math.max(maximum,now-last);last=now}
    const timer=setInterval(()=>{sample();ticks++},8)
    const start=performance.now()
    survey.action('navigate','hotel')
    while(survey.state().pending&&performance.now()-start<15000)await new Promise(resolve=>setTimeout(resolve,0))
    clearInterval(timer)
    sample()
    const result={ms:Math.round(last-start),ticks,maximumTickMs:Math.round(maximum),
      found:survey.state().target==='hotel'&&survey.state().path>0}
    survey.action('home');survey.render();survey.manual(false)
    return result
  })
  report.routePlanning=planning
  check('long first route yields to the event loop',planning.found&&planning.ticks>0&&planning.maximumTickMs<300)
  const cancelled=await page.evaluate(async()=>{
    survey.manual()
    survey.action('navigate','dorm9')
    const pending=survey.state().pending
    document.querySelector('#view').dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW',bubbles:true}))
    document.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW'}))
    await new Promise(requestAnimationFrame)
    const s=survey.state()
    survey.manual(false)
    return pending&&!s.target&&!s.pending&&!s.path
  })
  check('movement cancels planning before the first render',cancelled)
  const wayfinding=await page.evaluate(()=>{
    survey.manual()
    const results=[]
    for(const p of survey.places){
      survey.action('goto',p.id);survey.render()
      results.push([p.id,document.querySelector('#where').textContent,p.name])
    }
    survey.action('home');survey.render();survey.manual(false)
    return results
  })
  check('all 43 destination labels match the arrived building',wayfinding.every(([,a,b])=>a===b))

  await page.keyboard.press('/')
  check('slash opens and focuses search',await page.locator('#search').evaluate(el=>document.activeElement===el)&&await page.locator('#panel').isVisible())
  await page.keyboard.press('Enter')
  check('empty Enter does not relocate the walker',!(await state()).target&&await page.locator('#panel').isVisible())
  for(let i=0;i<3;i++)await page.keyboard.press('ArrowDown')
  check('keyboard reaches places after the two walks',await page.evaluate(()=>!!document.activeElement.dataset.id))
  await page.locator('#search').focus()
  await page.locator('#search').fill('白宫')
  await page.locator('#results button[data-id="admin"]').click()
  check('search selects the matching building',await page.locator('#detail h2').textContent()==='行政楼')
  await page.locator('#detail summary').click()
  check('building detail exposes secure source links',await page.locator('#detail details a').count()>0&&await page.locator('#detail details a').evaluateAll(nodes=>nodes.every(a=>a.rel.includes('noopener'))))
  await page.keyboard.press('Escape')
  check('Escape closes the detail panel',await page.locator('#panel').isHidden())
  check('Escape restores focus to the roaming canvas',await page.evaluate(()=>document.activeElement===document.querySelector('#view')))
  const walkedBeforeResume=(await state()).walked
  await page.keyboard.down('w')
  await page.waitForFunction(value=>survey.state().walked>value,walkedBeforeResume,{timeout:1500})
  await page.keyboard.up('w')
  check('WASD resumes after dismissing detail', (await state()).walked>walkedBeforeResume)
  await page.locator('#search').click()
  await page.locator('#close-panel').click()
  check('close-panel button returns focus to the canvas',await page.locator('#panel').isHidden()&&await page.evaluate(()=>document.activeElement===document.querySelector('#view')))

  await page.locator('#map-toggle').click()
  check('map expansion state is announced',await page.locator('#map-toggle').getAttribute('aria-expanded')==='true')
  await page.keyboard.press('Escape')
  check('Escape collapses the map',await page.locator('#map-toggle').getAttribute('aria-expanded')==='false')
  check('map collapse returns focus to its toggle',await page.evaluate(()=>document.activeElement===document.querySelector('#map-toggle')))
  await page.keyboard.press('m')
  await page.keyboard.press('/')
  check('slash switches from the map to search',await page.locator('#search').evaluate(el=>el===document.activeElement))
  await page.keyboard.press('Escape')
  for(const id of ['dorm1','dorm2','clock'])await pickOnMap(page,id)
  await page.locator('#guide').click()
  check('help opens with focus on its close control',await page.evaluate(()=>!document.querySelector('#help').hidden&&document.activeElement===document.querySelector('#guide-close')))
  await page.keyboard.press('Escape')
  check('help close restores focus to the guide button',await page.evaluate(()=>document.querySelector('#help').hidden&&document.activeElement===document.querySelector('#guide')))

  await page.keyboard.press('t')
  check('day/night state toggles',!!(await state()).night)
  await page.keyboard.press('l')
  check('label visibility state is announced',await page.locator('#tags').getAttribute('aria-pressed')==='false')
  await page.keyboard.press('l')
  await page.keyboard.press('f')
  check('flight mode is keyboard reachable',!!(await state()).flight)
  const y=(await state()).y
  await page.keyboard.down('e')
  await page.waitForFunction(value=>survey.state().y>value,y,{timeout:1500})
  await page.keyboard.up('e')
  check('flight lift input changes camera altitude',(await state()).y>y)
  await page.keyboard.press('f')
  check('flight exit returns to walking',!(await state()).flight)

  await page.locator('#search').fill('图书馆')
  await page.locator('#results button[data-id="library"]').click()
  await page.locator('#navigate').click()
  await page.locator('#route').waitFor({state:'visible'})
  check('navigation starts with target state',!!(await state()).target&&await page.locator('#route').isVisible())
  await page.locator('#follow').click()
  check('route can be inspected on the expanded map',await page.locator('#map-toggle').getAttribute('aria-expanded')==='true'&&!!(await state()).target)
  await page.keyboard.press('Escape')
  check('map close preserves active route',await page.locator('#map-toggle').getAttribute('aria-expanded')==='false'&&!!(await state()).target)
  await page.locator('#stop').click()
  await page.locator('#route').waitFor({state:'hidden'})
  check('stop button clears route state',!(await state()).target&&await page.locator('#route').isHidden())

  await page.keyboard.press('/')
  await page.locator('#tour').click()
  await page.locator('#route').waitFor({state:'visible'})
  await page.waitForFunction(()=>document.querySelector('#goal').textContent==='1/8 · 行政楼')
  check('tour begins on the west drive',(await state()).target==='admin'&&await page.locator('#goal').textContent()==='1/8 · 行政楼')
  await page.keyboard.press('w')
  check('manual movement cancels the tour',!(await state()).target)
  await page.keyboard.press('/')
  await page.locator('#tour').click()
  await page.evaluate(()=>survey.manual())
  const visits=['admin','library','lake','teaching','dorm1','canteen','basketball','track']
  for(let i=0;i<visits.length;i++){
    const id=visits[i]
    await page.waitForFunction(id=>{const s=survey.state();return s.target===id&&!s.pending&&s.path},id,{timeout:15000})
    const arrived=await page.evaluate(()=>{
      survey.advance(Math.ceil(survey.state().remaining*60/6.2)+1)
      return survey.state()
    })
    assert(!arrived.path&&Math.hypot(...arrived.p.map((x,j)=>x-byId[id].stop[j]))<.01,id)
    if(i<visits.length-1){
      assert.equal(arrived.target,id)
      await page.evaluate(()=>survey.advance(181))
    }
  }
  check('tour pauses at seven stops and ends on the track',!(await state()).target)
  await page.locator('#search').fill('一层导览')
  await page.keyboard.press('Enter')
  await page.locator('#library-tour').click()
  const indoor=await page.evaluate(()=>{
    const stops=[]
    for(let i=0;i<5;i++){
      survey.advance(1)
      const {remaining,path}=survey.state()
      if(!path)throw Error('馆内路线提前结束')
      const title=document.querySelector('#goal').textContent
      survey.advance(Math.ceil(remaining*60/3.45)+1)
      const {p,target,path:left}=survey.state()
      if(left||survey.world.blocked(...p))throw Error('馆内路线受阻 '+title)
      stops.push({title,p,target})
      if(i<4)survey.advance(181)
    }
    return stops
  })
  const rooms=['借阅台','电子阅览室','书架区','阅览区','返回馆前']
  const goals=[[130.8,85],[146,74.6],[131.6,35],[163,40],[130.8,130]]
  const positions=await page.evaluate(points=>points.map(q=>survey.xy(...q)),goals)
  check('library visits four reading stops and returns outside',indoor.every(({title,p,target},i)=>
    title===(i+1)+'/5 · '+rooms[i]&&target===(i===4?null:'library')&&Math.hypot(...p.map((v,j)=>v-positions[i][j]))<.01))
  report.libraryTour=indoor
  await page.evaluate(()=>survey.manual(false))

  await page.keyboard.press('/')
  await page.locator('#search').fill('环湖')
  check('matching walk has no empty message',await page.locator('#lakeLoop').isVisible()&&!await page.locator('#results p').count())
  await page.keyboard.press('Enter')
  await page.locator('#route').waitFor({state:'visible'})
  check('lake route starts',await page.locator('#goal').textContent()==='环湖 · 日月湖')
  const loop=await page.evaluate(()=>{
    survey.manual()
    let maxY=0
    for(let i=0;i<120&&survey.state().target;i++){
      survey.advance(60)
      const {y,p}=survey.state()
      if(survey.world.isWater(...p))throw Error('lake loop entered water')
      maxY=Math.max(maxY,y)
    }
    const end=survey.state()
    survey.manual(false)
    return {maxY,end}
  })
  check('lake route climbs the bridge and returns to the north shore',loop.maxY>3.15&&!loop.end.target&&
    Math.hypot(loop.end.p[0]+67.8,loop.end.p[1]-136.38)<.01)
  await page.keyboard.press('Home')
  const mobile=await browser.newPage({viewport:{width:390,height:844},offline:true,hasTouch:true,isMobile:true,deviceScaleFactor:1})
  monitor(mobile)
  await mobile.goto(pathToFileURL(resolve(file)).href+'#verify')
  await mobile.waitForFunction(()=>!!window.survey,null,{timeout:60000})
  const mobileState=()=>mobile.evaluate(()=>survey.state())
  const portrait=await mobile.evaluate(()=>{
    const box=id=>{const r=document.querySelector(id).getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height}}
    return {identity:box('#identity'),search:box('#search-bar'),map:box('#map-box'),joystick:box('#joystick'),tools:box('#tools')}
  })
  check('portrait map clears identity and search',portrait.map.top>=portrait.search.bottom||portrait.map.left>=portrait.identity.right)
  check('portrait movement controls remain in viewport',portrait.joystick.width>0&&portrait.joystick.left>=0&&portrait.joystick.right<=390&&portrait.joystick.bottom<=844)

  const cdp=await mobile.context().newCDPSession(mobile)
  const stick=portrait.joystick
  const x=(stick.left+stick.right)/2,yTouch=(stick.top+stick.bottom)/2
  const walked=(await mobileState()).walked
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y:yTouch,id:1}]})
  await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:yTouch-26,id:1}]})
  await mobile.waitForTimeout(220)
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  check('mobile joystick moves the walking actor',(await mobileState()).walked>walked)
  await mobile.locator('#search').tap()
  await mobile.locator('#tour').tap()
  await mobile.locator('#route').waitFor({state:'visible'})
  check('touch tour fits the portrait viewport',await mobile.locator('#route').evaluate(el=>el.getBoundingClientRect().right<=innerWidth&&el.scrollWidth<=el.clientWidth))
  await mobile.locator('#stop').tap()
  check('touch tour can be stopped',!(await mobileState()).target)
  await mobile.locator('#search').fill('图书馆')
  await mobile.locator('#results button[data-id="library"]').tap()
  await mobile.locator('#library-tour').tap()
  await mobile.locator('#route').waitFor({state:'visible'})
  check('touch library tour starts from the entrance',await mobile.locator('#goal').textContent()==='1/5 · 借阅台')
  await mobile.locator('#stop').tap()
  await mobile.evaluate(()=>{survey.action('libraryTour');survey.advance(30)})
  check('restarting the indoor tour resets its route',(await mobileState()).remaining>40)
  await mobile.locator('#stop').tap()
  check('touch library tour can be cancelled',!(await mobileState()).target)
  for(const id of ['dorm3','dorm4','dorm9','clock'])await pickOnMap(mobile,id,true)

  await mobile.setViewportSize({width:844,height:390})
  await mobile.waitForTimeout(100)
  const landscape=await mobile.evaluate(()=>{
    const box=id=>{const r=document.querySelector(id).getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height}}
    return {identity:box('#identity'),map:box('#map-box'),joystick:box('#joystick'),tools:box('#tools')}
  })
  check('landscape map sits beside the header',landscape.map.left>=landscape.identity.right&&landscape.map.right<=844)
  check('landscape controls remain in viewport',[landscape.joystick,landscape.tools].every(r=>r.width>0&&r.left>=0&&r.right<=844&&r.top>=0&&r.bottom<=390))

  check('no browser errors',report.errors.length===0)
  check('offline build makes no external requests',report.requests.length===0)
  report.complete=true
  await mobile.screenshot({path:resolve(out,'mobile-landscape.jpg'),quality:92})
}finally{
  save()
  await browser.close()
}
