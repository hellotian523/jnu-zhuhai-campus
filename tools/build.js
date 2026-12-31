import {build} from 'esbuild'
import {readFileSync,writeFileSync,linkSync,unlinkSync,statSync} from 'node:fs'
import {createHash,randomUUID} from 'node:crypto'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'

const read=f=>readFileSync(f,'utf8')
const result=await build({
  entryPoints:['src/main.js'],platform:'browser',bundle:true,write:false,
  minify:true,format:'iife',target:'es2022',legalComments:'inline'
})
const script=result.outputFiles[0].text
const license=read('node_modules/three/LICENSE')+'\nMap data © OpenStreetMap contributors, ODbL 1.0 https://www.openstreetmap.org/copyright\n'+
  'Data & source https://github.com/hellotian523/jnu-zhuhai-campus/tree/main/evidence\nTerrain © Mapzen / AWS Terrain Tiles, SRTM'
const doc=read('src/shell.html').replace('/* APP_STYLE */',()=>read('src/ui.css'))
  .replace('/* APP_SCRIPT */',()=>'/*\n'+license+'\n*/\n'+script.replace(/<\/script/gi,'<\\/script'))
assert(!doc.includes('/* APP_')&&doc.includes('OpenStreetMap')&&doc.includes('id="view"'))
assert.equal((doc.match(/<\/script>/g)||[]).length,1)
const hash=data=>createHash('sha256').update(data).digest('hex')
const dest=resolve(process.argv[2]||'index.html'),tmp=dest+'.'+randomUUID()+'.tmp'
writeFileSync(tmp,doc,{flag:'wx'})
try{
  assert.equal(statSync(tmp).size,Buffer.byteLength(doc))
  assert.equal(hash(readFileSync(tmp)),hash(doc))
  try{linkSync(tmp,dest)}catch(e){
    if(e.code!=='EEXIST'||hash(readFileSync(dest))!==hash(doc))throw e
  }
  console.log(dest,Buffer.byteLength(doc),'bytes',hash(doc))
}finally{unlinkSync(tmp)}
