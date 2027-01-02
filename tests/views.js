import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {xy} from '../src/geo.js'
const [file='index.html',out='.work/views',...only]=process.argv.slice(2)
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true})
const page=await browser.newPage({viewport:{width:1366,height:820},offline:true})
const errors=[],requests=[]
page.on('request',r=>{if(!r.url().startsWith('file:')&&!r.url().startsWith('blob:'))requests.push(r.url())})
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
    gateSide:[[-378,48.5],1.7,[-361.5,47.3],6.2],
    gateDetail:[[-368,51.6],1.69,[-362.97,56.5],1.81],
    gateCrown:[[-371.6,43.9],11.8,[-360.4,47.69],14.2],
    boulevard:[[-341,54.6],1.75,[-180,111],4],
    admin:[xy(-166.5,169),1.78,xy(-161,238),11.5],
    aerial:[[-235,486],325,[6,-17],0],
    lake:[[-4,291],3.25,[61,60],9],
    waterfront:[xy(75.44,236),2.16,xy(75.44,62),13.1],
    vestibule:[xy(75.44,51),1.65,xy(75.44,35),2.36],
    arches:[xy(56.5,123),2.14,xy(34,59),14.7],
    residence:[xy(132,-61.6),1.7,xy(172,-34),8.9],
    dormWing:[xy(172,-61.6),1.7,xy(185,-34),7.1],
    entryCourt:[xy(-201,166),1.78,xy(-153,234),11.25],
    shore:[xy(26,144),1.79,xy(90,278),1.6],
    library:[xy(131,143),1.8,xy(131,102),9.4],
    teaching:[xy(75,113),1.74,xy(75,39),13],
    labs:[[-26,142],2.1,[-20,71],10],
    gym:[xy(-43,-176),2.3,xy(-122,-176),11],
    gymSide:[xy(-66,-114),1.72,xy(-111,-167),9.5],
    trackWalk:[xy(-234.34,60),1.64,xy(-234,-12),1.5],
    lakeBridge:[[-23,280],1.64,[-3,291],2.3],
    readingPath:[xy(92,122),1.64,xy(132,121),2.2],
    dorm7:[xy(142,-146),1.64,xy(158,-147),5.5],
    dormPair:[xy(28,30),46,xy(32,-66),10],
    dorm1Wing:[xy(42,-57),13,xy(60,-95),11],
    dorm:[xy(138,-62),2.1,xy(181,-32),9],
    canteen:[xy(-8,-117),1.78,xy(-8,-156),6.7],
    dining:[xy(-8,-139),1.67,xy(-8,-146),3.94],
    diningPhoto:[xy(-8,-141.48),1.36,xy(-8,-145.72),2.96],
    stairway:[xy(-8,-147.17),1.74,xy(-8,-157.6),3.15],
    clock:[xy(45,-143),1.85,xy(60,-190),10],
    track:[[-260,40],12,[-164,-4],1],
    sports:[xy(-159,157),166,xy(-159,20),0],
    stand:[xy(-231,-15),2.1,xy(-141,30),3.6],
    courts:[xy(-113,100),2,xy(-89,85),2.6],
    ramp:[xy(-145,89),1.65,xy(-106,88),2.1],
    westBoundary:[[-395,51],2,[-386,21],1.8],
    northBoundary:[[51,-298],1.7,[54,-309],1.8],
    pavilion:[[22,168],1.86,[39,236],3.3],
    garden:[[-113,170],39,[34,175],3.8],
    study:[[88,155],3.8,[98,126],3.9],
    newBooks:[xy(135.9,90),1.64,xy(135.9,83.8),2.85],
    central:[[209,96],135,[6,32],2],
    south:[[-125,568],142,[-311,288],12],
    biomed:[xy(-107,275),2,xy(-65,295),10.5],
    park:[xy(-35,215),94,xy(-191,367),25],
    dark:[[-4,291],3.25,[61,60],10]
  }
  for(const [id,args] of Object.entries(cameras)){
    if(only.length&&!only.includes(id))continue
    args[1]+=await page.evaluate(p=>survey.world.height(...p),args[0])
    await page.evaluate(({id,args})=>{survey.actor.night=id==='dark';survey.cameraAt(...args)},{id,args})
    await page.waitForTimeout(70)
    await page.evaluate(()=>survey.render())
    await page.screenshot({path:out+'/'+id+'.jpg',quality:93})
  }
  await page.evaluate(()=>{survey.actor.night=false;survey.action('overview');survey.render()})
  await page.screenshot({path:out+'/overview.jpg',quality:95})
  writeFileSync(out+'/cameras.json',JSON.stringify(cameras,null,2))
  assert.equal(errors.length,0)
  assert.deepEqual(requests,[])
  const report={sha256:createHash('sha256').update(readFileSync(file)).digest('hex'),errors,requests,
    loadMs:await page.evaluate(()=>Math.round(survey.ready)),complete:!only.length,
    photos:['home',...(only.length?only:Object.keys(cameras)),'overview']}
  writeFileSync(out+'/report.json',JSON.stringify(report,null,2)+'\n')
}finally{await browser.close()}
