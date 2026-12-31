import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {xy} from '../src/geo.js'
const [file='index.html',out='.work/views',...only]=process.argv.slice(2)
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true})
const page=await browser.newPage({viewport:{width:1366,height:820},offline:true})
const errors=[]
page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text());if(msg.type()==='error'||msg.type()==='warning')console.log(msg.type(),msg.text().slice(0,1500))})
page.on('pageerror',err=>{errors.push(String(err));console.log(String(err))})
try{
  await page.goto(pathToFileURL(resolve(file)).href+'#verify')
  await page.waitForFunction(()=>window.survey||document.querySelector('#stage').textContent.includes('失败'),null,{timeout:45000})
  assert.ok(await page.evaluate(()=>!!window.survey),errors.join('\n'))
  console.log(await page.evaluate(()=>[survey.ready,survey.state()]))
  await page.evaluate(()=>survey.manual())
  await page.screenshot({path:out+'/home.jpg',quality:94})
  await page.keyboard.press('h')
  const cameras={
    gate:[[-386,39],1.74,[-360.4,47.69],7],
    boulevard:[[-341,54.6],1.75,[-180,111],4],
    admin:[xy(-166.5,169),1.78,xy(-161,238),11.5],
    aerial:[[-235,486],325,[6,-17],0],
    lake:[[-4,291],3.25,[61,60],9],
    library:[xy(131,143),1.8,xy(131,102),9.4],
    teaching:[xy(75,113),1.74,xy(75,39),13],
    labs:[[-26,142],2.1,[-20,71],10],
    gym:[xy(-43,-176),2.3,xy(-122,-176),11],
    dorm:[xy(138,-62),2.1,xy(181,-32),9],
    canteen:[xy(-8,-117),1.78,xy(-8,-156),6.7],
    clock:[xy(45,-143),1.85,xy(60,-190),10],
    track:[[-260,40],12,[-164,-4],1],
    pavilion:[[22,168],1.86,[39,236],3.3],
    garden:[[-113,170],39,[34,175],3.8],
    study:[[88,155],3.8,[98,126],3.9],
    central:[[209,96],135,[6,32],2],
    south:[[-125,568],142,[-311,288],12],
    dark:[[-4,291],3.25,[61,60],10]
  }
  for(const [id,args] of Object.entries(cameras)){
    if(only.length&&!only.includes(id))continue
    await page.evaluate(({id,args})=>{survey.actor.night=id==='dark';survey.cameraAt(...args)},{id,args})
    await page.waitForTimeout(70)
    await page.evaluate(()=>survey.render())
    await page.screenshot({path:out+'/'+id+'.jpg',quality:93})
  }
  await page.evaluate(()=>{survey.actor.night=false;survey.action('overview');survey.render()})
  await page.screenshot({path:out+'/overview.jpg',quality:95})
  writeFileSync(out+'/cameras.json',JSON.stringify(cameras,null,2))
  assert.equal(errors.length,0)
}finally{await browser.close()}
