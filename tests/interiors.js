import assert from 'node:assert/strict'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'

const [file='index.html',out='.work/interior']=process.argv.slice(2)
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true})
const page=await browser.newPage({offline:true,viewport:{width:1366,height:820}})
const report={sha256:createHash('sha256').update(readFileSync(file)).digest('hex'),legs:[],photos:[],errors:[],requests:[]}
page.on('pageerror',error=>report.errors.push(error.message))
page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text())})
page.on('request',r=>{if(!r.url().startsWith('file:')&&!r.url().startsWith('blob:'))report.requests.push(r.url())})
let building
async function start(id){
  building=id
  await page.evaluate(id=>{survey.action('goto',id);survey.render()},id)
}
async function walk(...points){
  for(const goal of points){
    await page.keyboard.down('w')
    const result=await page.evaluate(goal=>{
      const a=survey.actor,[x,z]=survey.xy(...goal)
      const length=Math.hypot(a.p[0]-x,a.p[1]-z)
      const n=Math.max(1,Math.ceil(length*60/3.45))
      a.yaw=Math.atan2(x-a.p[0],a.p[1]-z)
      a.pitch=0
      const before=survey.state()
      let steps=0,prev=survey.world.height(...a.p),maxRise=0
      for(let i=0;i<n;i+=12){
        const k=Math.min(12,n-i)
        survey.advance(k,length/(n*3.45))
        const y=survey.world.height(...a.p)
        if(y!==prev)steps++
        maxRise=Math.max(maxRise,Math.abs(y-prev));prev=y
        if(survey.world.blocked(...a.p))throw Error('进入碰撞体')
      }
      return {length,goal,error:Math.hypot(a.p[0]-x,a.p[1]-z),frames:n,delta:survey.state().walked-before.walked,height:prev,changes:steps,maxSampleRise:maxRise}
    },goal)
    await page.keyboard.up('w')
    report.legs.push({building,...result})
    assert(result.error<.003&&Math.abs(result.delta-result.length)<.003,JSON.stringify(result))
  }
}
async function inspect(name,x,z,h){
  const camera=await page.evaluate(([x,z,h])=>{
    const a=survey.actor,[u,v]=survey.xy(x,z)
    survey.advance(36)
    a.yaw=Math.atan2(u-a.p[0],a.p[1]-v)
    a.pitch=Math.atan2(h-a.y,Math.hypot(a.p[0]-u,a.p[1]-v))
    survey.render()
    return {p:a.p,y:a.y,flight:a.flight}
  },[x,z,h])
  assert(!camera.flight)
  await page.screenshot({path:out+'/'+name+'.jpg',quality:94})
  report.photos.push({name,...camera})
}
async function probeWall(x,z){
  await page.evaluate(([x,z])=>{
    const a=survey.actor,[u,v]=survey.xy(x,z)
    a.yaw=Math.atan2(u-a.p[0],a.p[1]-v)
  },[x,z])
  await page.keyboard.down('w')
  const result=await page.evaluate(()=>{
    survey.advance(180)
    const a=survey.state()
    survey.advance(50)
    const b=survey.state()
    return [Math.hypot(a.p[0]-b.p[0],a.p[1]-b.p[1]),survey.world.blocked(...b.p)]
  })
  await page.keyboard.up('w')
  assert(result[0]<.005&&!result[1],building+' 未被墙挡住 '+result)
}
try{
  await page.goto(pathToFileURL(resolve(file)).href+'#verify',{timeout:60000})
  await page.waitForFunction(()=>!!window.survey,null,{timeout:60000})
  await page.evaluate(()=>survey.manual())
  await page.keyboard.press('h')
  await start('library')
  await walk([130.8,119],[130.8,114.6])
  await inspect('front-door',130.8,92,3.8)
  await walk([130.8,104],[130.8,96])
  await inspect('library-hall',130.8,82,4.1)
  await walk([130.8,85])
  await inspect('desk',132,79,3.24)
  await walk([130.8,81.5],[130.8,90],[142,89],[142,79],[146,79],[146,74.6])
  await inspect('e-reading',162,76,3.3)
  await walk([175,74.6])
  await inspect('electronics',165,72,3.25)
  await walk([146,74.6],[146,79],[142,79],[142,89],[130.8,90],[120,89],[120,68],[128.2,68],[128.2,51])
  await inspect('library-corridor',128.2,34,3.64)
  await walk([128.2,35],[131.6,35])
  await inspect('shelves',144,34.6,3.37)
  await walk([131.6,40],[163,40])
  await inspect('reading',176,30,3.43)
  await walk([131.6,40],[131.6,35],[128.2,35],[128.2,68],[120,68],[120,89],[130.8,90],[130.8,103])
  await inspect('exit',130.8,130,3.4)
  await walk([130.8,130])
  await start('teaching')
  await walk([75.44,46.6],[75.44,42.9])
  await inspect('teaching-lobby',74.5,35,2.53)
  await probeWall(75.44,30)
  await start('labA')
  await walk([13,106.7])
  await inspect('lab-landing',13,122,2.18)
  await probeWall(13,100)
  await start('admin')
  await walk([-161,223])
  await inspect('admin-court',-161,179,2.6)
  await probeWall(-161,232)
  await start('gym')
  await walk([-78,-175.9],[-94.5,-175.9])
  await inspect('gym-landing',-45,-176,4.1)
  await probeWall(-109,-175.9)
  await start('canteen')
  await walk([-8,-140.9])
  await inspect('dining-title',-8,-145.8,3.68)
  await walk([-8,-147.55])
  await inspect('dining-stairs',-8,-157.76,3.47)
  await walk([-8,-151.58],[-8,-158.29])
  await inspect('dining-landing',-8,-146.1,2.37)
  await walk([-8,-151.58],[-8,-147.55],[-8,-140.9],[-8,-132.4])
  await start('track')
  await walk([-181,89])
  await inspect('trackside',-185,0,2.43)
  assert.deepEqual(report.errors,[])
  assert.deepEqual(report.requests,[])
  report.metres=+report.legs.reduce((s,l)=>s+l.delta,0).toFixed(2)
  report.complete=true
  console.log({legs:report.legs.length,distance:report.metres,photos:report.photos.length})
}finally{
  writeFileSync(out+'/interiors.json',JSON.stringify(report,null,2)+'\n')
  await browser.close()
}
