import {readFileSync,writeFileSync,renameSync,copyFileSync,constants,existsSync,mkdirSync,readdirSync} from 'node:fs'
import {createHash,randomUUID} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {places} from '../src/campus.js'

const version=process.argv[2]
assert(/^v[0-9]+$/.test(version),'expected v followed by a number')
const src='.work/'+version,dir='preview/'+version,file='candidate-'+version+'.html'
assert(!existsSync(dir),'existing preview will not be replaced')
const hash=b=>createHash('sha256').update(b).digest('hex')
const report=JSON.parse(readFileSync(src+'/walk/route.json','utf8'))
const sha=hash(readFileSync(file))
const expectedRoute=['admin','library','lake','teaching','dorm1','canteen','basketball','track']
assert(report.complete&&report.route.map(row=>row.id).join(',')===expectedRoute.join(',')&&report.distance>1000)
assert(report.route.every(row=>row.labels.includes(places.find(p=>p.id===row.id).name)))
assert(!report.errors.length&&!report.requests.length)
assert.equal(report.sha256,sha)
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
for(const folder of ['walk','views','interiors']){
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
