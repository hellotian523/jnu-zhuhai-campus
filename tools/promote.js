import {readFileSync,writeFileSync,renameSync,copyFileSync,constants,existsSync,mkdirSync,readdirSync} from 'node:fs'
import {createHash,randomUUID} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {places} from '../src/campus.js'

const candidate=process.argv[2]
assert(/^v[0-9]+[a-z]?$/.test(candidate),'expected v followed by a number and optional candidate letter')
const version=candidate.replace(/[a-z]$/,'')
const src='.work/'+version,dir='preview/'+version,file='candidate-'+candidate+'.html'
assert(!existsSync(dir),'existing preview will not be replaced')
const hash=b=>createHash('sha256').update(b).digest('hex')
const report=JSON.parse(readFileSync(src+'/walk/route.json','utf8'))
const sha=hash(readFileSync(file))
const expectedRoute=['admin','library','lake','teaching','dorm1','canteen','basketball','track']
assert(report.complete&&report.route.map(row=>row.id).join(',')===expectedRoute.join(',')&&report.distance>1000)
assert(report.route.every(row=>row.labels.includes(places.find(p=>p.id===row.id).name)))
assert(!report.errors.length&&!report.requests.length)
assert.equal(report.sha256,sha)
assert(report.route.every(row=>row.collisions===0))
const walkPhotos=['01-gate','gate-evidence','campus-map','night','phone','phone-search','phone-landscape',
  ...expectedRoute.flatMap((id,i)=>['approach-'+id,'0'+(i+2)+'-'+id])]
assert.deepEqual(readdirSync(src+'/walk').filter(f=>f.endsWith('.jpg')).sort(),walkPhotos.map(s=>s+'.jpg').sort())
const reports=['ui','performance']
const planning=JSON.parse(readFileSync(src+'/performance/planning.json','utf8'))
assert.equal(planning.sha256,sha)
assert(planning.complete&&!planning.errors.length&&!planning.requests.length&&planning.legs.length===3&&planning.legs.every(l=>l.found))
if(existsSync(src+'/cpu4x'))reports.push('cpu4x')
for(const name of reports){
  const check=JSON.parse(readFileSync(src+'/'+name+'/'+(name==='ui'?'ui':'performance')+'.json','utf8'))
  assert.equal(check.sha256,sha)
  assert(check.complete&&!check.errors.length&&!check.requests.length)
  if(name==='ui')assert(check.routePlanning.found&&check.routePlanning.ticks>0&&check.checks.length>=50)
  else assert(check.cases.length>=2&&check.cases.every(c=>c.cpuRate===(name==='cpu4x'?4:1)))
}
for(const [folder,name] of [['interiors','interiors'],['views','report']]){
  const base=src+'/'+folder+'/'
  const record=JSON.parse(readFileSync(base+name+'.json','utf8'))
  assert.equal(record.sha256,sha)
  assert(record.complete&&!record.errors.length&&!record.requests.length)
  assert(record.photos.length>10)
  for(const photo of record.photos)assert(existsSync(base+(photo.name||photo)+'.jpg'))
  if(folder==='interiors')assert(record.legs.length>=41&&record.metres>500)
}
execFileSync(process.execPath,['tools/build.js',file],{stdio:'inherit'})
const getCurrent=()=>hash(readFileSync('index.html'))
const old=hash(execFileSync('git',['show','HEAD:index.html'],{maxBuffer:8*1024*1024}))
assert.equal(getCurrent(),old,'uncommitted change to index.html')
for(const folder of ['walk','views','interiors',...reports]){
  mkdirSync(dir+'/'+folder,{recursive:true})
  for(const f of readdirSync(src+'/'+folder)){
    if(!/^[a-z0-9-]+\.(jpg|png|json)$/i.test(f))continue
    const a=src+'/'+folder+'/'+f,b=dir+'/'+folder+'/'+f
    copyFileSync(a,b,constants.COPYFILE_EXCL)
    assert.equal(hash(readFileSync(a)),hash(readFileSync(b)))
  }
}
const tmp='index.'+randomUUID()+'.tmp'
writeFileSync(tmp,readFileSync(file),{flag:'wx'})
assert.equal(hash(readFileSync(tmp)),sha)
assert.equal(getCurrent(),old)
renameSync(tmp,'index.html')
assert.equal(getCurrent(),sha)
console.log({version,sha})
