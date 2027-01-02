import {strict as assert} from 'node:assert'
import {readFileSync,writeFileSync,renameSync,existsSync,linkSync,unlinkSync} from 'node:fs'
import {randomUUID} from 'node:crypto'
import {places,geo,roads,pool} from '../src/campus.js'
import {sources} from '../src/sources.js'

const write=process.argv[2]==='--write'
const number=x=>+x.toFixed(2)
const point=p=>p.map(number)
const path=p=>p.map(point)
const area=p=>Math.abs(p.reduce((a,[x,z],i)=>{
  const b=p[(i+1)%p.length]
  return a+x*b[1]-b[0]*z
},0)/2)
const extra={science:'w954223728',hotel:'w954223726'}
const data=sources.map(s=>s.id)
assert.equal(data.length,new Set(data).size)
for(const s of sources)assert(s.id&&s.trust&&s.date&&s.use&&s.title&&new URL(s.url).protocol==='https:')
const counts={已确认:0,合理推断:0,未知:0}
const sites=places.map(p=>{
  const {id,name,kind,group,sources,confidence,levels,facade,description,interior,note,feature}=p
  assert(sources.every(s=>data.includes(s))&&sources.length&&confidence in counts,id)
  counts[confidence]++
  const type=p.poly.length===1?'point':id==='bridge'?'line':'polygon'
  const shape=type==='polygon'
  assert(!shape||p.poly.length>=3)
  const footprint=shape?number(area(p.poly)-p.holes.reduce((a,h)=>a+area(h),0)):null
  if(shape)assert(footprint>0)
  const wings=extra[id]?[{feature:extra[id],outline:path(geo[extra[id]].points),levels:3}]:[]
  return {id,name,group,kind,aliases:p.aliases,confidence,sources,description,levels,facade,interior,note,
    label:point([p.x,p.z]),entry:point(p.entry),stop:point(p.stop),modelHeight:p.height,
    geometry:{feature:feature||null,type,outline:path(p.poly),holes:p.holes.map(path),area:footprint,wings,
      ...(id==='pool'?{swimmingArea:path(pool)}:{})}}
})
const structures=sites.filter(p=>p.group!=='site'&&p.id!=='gate')
const outdoors=sites.filter(p=>p.group==='site')
assert.equal(sites.length,structures.length+outdoors.length+1)
assert.equal(sites.filter(p=>p.kind==='宿舍').length,9)
assert.equal(new Set(sites.map(p=>p.id)).size,sites.length)
const links=new Set(sources.map(s=>s.url))
const meta={license:'© OpenStreetMap contributors · ODbL 1.0 · https://www.openstreetmap.org/copyright',
  coordinates:'x = (longitude - 113.53) × 103068, z = (22.253 - latitude) × 110734. Metres east and south.',
  legend:'label 为模型标签位置，entry 为步行入口检查点，stop 为带路终点，modelHeight 为模型标注高度。geometry 为建模基准，不含挑檐。area 为扣除内院的主环平面面积估计（平方米），不计附接低翼。无轮廓的点、线不计面积。',
  counts:{places:sites.length,structures:structures.length,site:outdoors.length,sourceIds:sources.length,uniqueUrls:links.size,...counts}}
const dossier={...meta,sites,sources}
const backtick=String.fromCharCode(96)
const ref=id=>'['+id+'](#ref-'+id.toLowerCase()+')'
const coord=p=>p.join(', ')
const rows=sites.map(p=>{
  const g=p.geometry
  const title=p.name+'<br>'+backtick+p.id+backtick
  const basis=(g.feature||'校图估绘')+(g.area?' · '+Math.round(g.area)+' m²':'')+(g.wings.length?'<br>另接 '+g.wings[0].feature:'')
  return '| '+[title,p.kind+' · '+p.confidence,coord(p.label)+'<br>'+basis,p.levels,p.facade,p.interior,p.sources.map(ref).join(' ')].join(' | ')+' |'
})
const table=['| 地点与标识 | 功能与把握 | 标签 X, Z 与定位基准 | 层数 | 外观和依据 | 开放范围 | 来源 |','|---|---|---|---|---|---|---|']
const region=group=>[...table,...rows.filter((_,i)=>sites[i].group===group)].join('\n')
const report=[
  '# 暨南大学珠海校区 · 证据库',
  '本目录由项目独立整理。取材于校方公开信息、开放地图和可核验的实景记录。图片只索引来源，配图均为本项目绘制。最近集中查阅为 2026-12-30 至 2026-12-31，资料发布日与照片拍摄日可能不同。',
  '**'+sites.length+' 个可检索地点**，其中楼宇、分翼和长廊 '+structures.length+' 条，另有西门及 '+outdoors.length+' 个室外地点。实验楼按 A、B、C 分列，酒店与裙房、科研楼与低翼各合为一条。共享基座不重复计算。按地点身份和相对位置，已确认 '+counts.已确认+' 处，合理推断 '+counts.合理推断+' 处。字段级未知项独立列出。',
  '[结构化地点、占地多边形和来源表](catalog.json) · [来源登记](#来源登记) · [实景与图版索引](photos.md) · [冲突与未知项](unknowns.md) · [全校复检汇总](audit-full.md) · [地图校准](alignment.json) · [许可和坐标](DATA-LICENSE.md)',
  '[教学与生活区核对](blocks.md) · [科技园与配套](extension.md) · [道路、水系和建筑原始矢量](osm.json) · [道路铺装](paving.json) · [区域高程](elevation.json)',
  '![由 OSM 及人工控制点绘制的北向校区图](map.png)',
  '## 如何读表',
  '坐标采用米制局部平面，原点为东经 113.53°、北纬 22.253°，X 向东、Z 向南。'+meta.legend+' 球场类记录引用主要场地或场地组，泳池另记 25 × 50 米水面。校门和钟楼只有基准点。道路宽度与新增的 '+roads.filter(r=>!r.id).length+' 条步行短线是估计。',
  '“已确认”指校方资料与地图或实景支持地点名称和相对位置。“合理推断”表示从多条线索合并、估绘或拆分。“未知”用于不能确认的细节。门位、层数、外观、室内各自以说明为准，所有坐标都不作现实测量或通行指引。',
  '## 校门、行政与教学',region('arch'),
  '## 图书馆、生活与场馆',region('blocks'),
  '## 室外地点和构筑物',region('site'),
  '## 科技园和附属建筑',region('extension'),
  '## 来源登记',
  sources.length+' 条用途记录，去重后 '+links.size+' 个链接。M04 与 A02、M05 与 B03 各来自同一图集，不能当成两份独立证据。历史照片不代表现在仍有相同的配色、招牌和开放安排。',
  ['| 编号 | 资料 | 日期 | 可信度 | 使用内容 |','|---|---|---|---|---|',...sources.map(s=>
    '| <a id="ref-'+s.id.toLowerCase()+'"></a>'+s.id+' | ['+s.title+']('+s.url+') | '+s.date+' | '+s.trust+' | '+s.use+' |')].join('\n'),
  '## 维护',
  '在项目根目录执行 '+backtick+'node tools/catalog.js --write'+backtick+' 从 src/campus.js 和 src/sources.js 重新生成本页和 catalog.json。'+backtick+'node tools/catalog.js'+backtick+' 只校验内容是否与源码一致。源底图、派生平面坐标与外环均遵循 [ODbL 1.0](DATA-LICENSE.md)。'
].join('\n\n')+'\n'
function publish(dest,contents){
  const prior=existsSync(dest)?readFileSync(dest,'utf8'):null
  if(prior===contents)return
  assert(write,'证据库与模型不同，请用 node tools/catalog.js --write 生成 '+dest)
  const tmp=dest+'.'+randomUUID()+'.tmp'
  writeFileSync(tmp,contents,{flag:'wx'})
  assert.equal(readFileSync(tmp,'utf8'),contents)
  if(prior===null){linkSync(tmp,dest);unlinkSync(tmp)}
  else{assert.equal(readFileSync(dest,'utf8'),prior);renameSync(tmp,dest)}
}
const json=JSON.stringify(dossier,null,2)+'\n'
assert.deepEqual(JSON.parse(json),dossier)
publish('evidence/catalog.json',json)
publish('evidence/README.md',report)
console.log(meta.counts)
