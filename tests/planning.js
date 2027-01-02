import assert from 'node:assert/strict'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {dirname,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'

const [file,output,baseline]=process.argv.slice(2)
mkdirSync(dirname(output),{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true})
const report={browser:browser.version(),errors:[],requests:[]}
async function measure(source){
  const page=await browser.newPage({viewport:{width:1366,height:820},offline:true})
  page.on('pageerror',e=>report.errors.push(e.message))
  page.on('console',msg=>{if(msg.type()==='error')report.errors.push(msg.text())})
  page.on('request',r=>{if(!/^(file|blob):/.test(r.url()))report.requests.push(r.url())})
  await page.goto(pathToFileURL(resolve(source)).href+'#verify')
  await page.waitForFunction(()=>!!window.survey,null,{timeout:60000})
  const legs=await page.evaluate(async()=>{
    const frame=()=>new Promise(requestAnimationFrame),legs=[]
    for(const [from,to] of [['track','hotel'],['track','dorm9'],['dorm9','hotel']]){
      survey.action('goto',from)
      for(let i=0;i<24;i++)await frame()
      const start=performance.now()
      let last=start,maximum=0,frames=0
      survey.action('navigate',to)
      const returned=performance.now()-start
      do{
        await frame()
        const now=performance.now()
        maximum=Math.max(maximum,now-last)
        last=now
        frames++
      }while(survey.state().pending&&last-start<30000)
      const s=survey.state()
      legs.push({from,to,returnedMs:Math.round(returned),readyFrameMs:Math.round(last-start),
        maxGapMs:Math.round(maximum),frames,found:s.target===to&&!s.pending&&s.path>0})
      survey.action('stop')
    }
    return legs
  })
  await page.close()
  assert(legs.every(l=>l.found))
  return {sha256:createHash('sha256').update(readFileSync(source)).digest('hex'),legs}
}
try{
  if(baseline)report.baseline=await measure(baseline)
  Object.assign(report,await measure(file))
  assert(report.legs.some(l=>l.frames>1))
  assert.deepEqual(report.errors,[])
  assert.deepEqual(report.requests,[])
  report.complete=true
  writeFileSync(output,JSON.stringify(report,null,2)+'\n',{flag:'wx'})
  console.log(report.legs)
}finally{await browser.close()}
