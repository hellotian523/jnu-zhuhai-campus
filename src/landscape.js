import * as T from 'three'
import {groves,forestCanopy} from './botany.js'
import {along,dist,rect,xy,uv,rng,touches,pointIn,segmentSq,yaw} from './geo.js'
import {places,features,fields,roads,byId,water,geo} from './campus.js'
import {hillside} from './ground.js'
import {terrainGrade} from './terrain.js'
import {model} from './arch-model.js'
import {nightValue,canvasTexture} from './art.js'

export function plantPlan(world) {
  const random=rng(8614),plants=[],lights=[]
  const footprints=places.filter(p=>p.group!=='site'&&p.poly.length>2).map(p=>p.poly)
  const reserved=[...footprints,...fields,...water,geo.w154689493.points,geo.w538882138.points]
  // Preserve the forecourts visible in M04, including the view across the lawn.
  const axes=[[-167,194,13,49],[-76,-176,50,19],[74,93,19,102],[131,132,19,35],
    [47,-160,26,45],[-8,-130,19,30],[13,119,21,31],[-345,162,35,26]]
  function open(x,z,r=1) {
    const [u,v]=uv(x,z)
    if(axes.some(([a,b,w,d])=>Math.abs(a-u)<w/2&&Math.abs(b-v)<d/2))return false
    return !world.blocked(x,z,r)&&!places.some(p=>dist(p.entry,[x,z])<5.3)&&
      !reserved.some(p=>touches(p,x,z,r))&&world.height(x,z)===terrainGrade(x,z)
  }
  function plant(kind,x,z,size,spacing){
    if(plants.some(p=>(p.x-x)**2+(p.z-z)**2<spacing*spacing))return
    const item={kind,x,z,size,y:terrainGrade(x,z),angle:random()*Math.PI*2,tone:.66+random()*.39}
    if(touches(byId.track.poly,x,z,4.2*size)||touches(byId.basketball.poly,x,z,3.6*size))return
    plants.push(item)
    const r=(kind==='shrub'?.45:kind==='palm'?.27:.23)*size
    world.solid(rect(x,z,r*2,r*2))
  }
  function row(a,b,spacing,kind,size=1) {
    along([a,b],spacing,([x,z])=>{
      if(open(x,z,1.28)&&!world.nearRoad(x,z,-.12))plant(kind,x,z,size*(.91+.19*random()),spacing*.52)
    })
  }
  for(const dir of [-1,1]){
    for(const [u,d,size] of [[-326,19.7,dir<0?2.05:1.49],[-318,24,1.68],[-330,dir<0?26:30.9,1.34],[-328,18.96,.74],[-320,19.8,.88],[-330,23,.83],[-317,dir<0?29:30.4,1.54]]){
      const pos=xy(u,161.6+dir*d)
      if(open(...pos,.8))plant(size<.86?'shrub':'canopy',...pos,size,2)
    }
    row(xy(-314.5,162+dir*8.5),xy(-48,164+dir*8.5),10.4,'palm',1.17)
    row(xy(-321,162+dir*16.5),xy(-241,162+dir*16.5),8.5,'canopy',1.21)
    for(const u of [-184,-148])row(xy(u,176),xy(u,218),10.5,'palm',1.13)
    row(xy(-44+dir*7,-264),xy(-38+dir*7,139),12,'canopy',.96)
    row(xy(138+dir*7,-253),xy(138+dir*7,-10),11,'canopy',1.04)
    row(xy(60+dir*31,55),xy(60+dir*31,126),11,'palm',.99)
  }
  for(const [u,v,h] of [[-326,145.8,1.7],[-325,177.6,1.22],[-326.6,135,1.82],[-329,179,1.2]]){
    const p=xy(u,v)
    if(open(...p,.56))plant('canopy',...p,h,1.1)
  }
  for(const [u,v] of [[61,-168],[72,-164],[84,-165],[94,-167],[59.8,77],[89.6,77],[59.8,91],[89.6,91],[-1,115],[26,115],[111,115],[150,115]]){
    plant('palm',...xy(u,v),.73+random()*.16,2.3)
  }
  for(const f of features)if(f.tags.natural==='tree_row'&&!['w1243376543','w1241617320'].includes(f.id))
    for(let i=1;i<f.points.length;i++)row(f.points[i-1],f.points[i],9.6,f.id.startsWith('w124161731')?'palm':'canopy',.89)
  for(const [x,z] of [[59,-180],[68,-170],[78,-164],[90,-162],[65,-155],[24,121],[54,123],[99,119],[144,127],[156,127]]) {
    const q=xy(x,z)
    if(open(...q,1))plant('palm',...q,.83,3.4)
  }
  // The lake-facing photograph M04 shows a second row in front of both curved wings.
  for(const [start,end,v] of [[-16,49,123],[53,97,73],[100,176,109]]){
    for(let u=start;u<end;u+=8.4){
      const pos=xy(u,v+random()*2.4)
      if(open(...pos,1)&&!world.nearRoad(...pos,.42))plant('palm',...pos,.74+random()*.25,4.3)
    }
  }
  for(const [u,v] of [[-13,115],[-5,112],[39,117],[46,119],[59,91],[64,106],[84,95],
    [98,125],[113,114],[116,126],[148,104],[159,105],[168,102],[17,135],[38,130],[49,131]]){
    const q=xy(u,v)
    if(open(...q,.91)&&!world.nearRoad(...q,.38))plant('canopy',...q,.6+random()*.25,3.7)
  }
  for(let i=0;i<185;i++){
    const u=random()*190-20,v=110+random()*28,q=xy(u,v)
    if(open(...q,1.3)&&!world.nearRoad(...q,1.24))plant('shrub',...q,.42+random()*.45,1.24)
  }
  for(const r of roads.filter(f=>f.width>=6.6||f.name==='兰蕙路'||f.name==='桑梓路')){
    let index=0
    along(r.points,26,([x,z],a)=>{
      const sign=++index%2?1:-1
      for(const mul of [sign,-sign]){
        const px=x-Math.sin(a)*mul*(r.width/2+.82),pz=z+Math.cos(a)*mul*(r.width/2+.82)
        if(!open(px,pz,.7)||world.nearRoad(px,pz,.33)||plants.some(t=>dist([t.x,t.z],[px,pz])<1.1))continue
        world.solid(rect(px,pz,.24,.24));lights.push([px,pz,a,mul]);break
      }
    },9.6)
  }
  for(const f of features.filter(f=>f.tags.landuse==='grass'||f.tags.natural==='wood')){
    const x=f.points.map(p=>p[0]),z=f.points.map(p=>p[1])
    const wood=f.tags.natural==='wood'
    for(let n=0;n<(Math.max(...x)-Math.min(...x))*(Math.max(...z)-Math.min(...z))/(wood?19:42);n++){
      const a=Math.min(...x)+random()*(Math.max(...x)-Math.min(...x))
      const b=Math.min(...z)+random()*(Math.max(...z)-Math.min(...z))
      if(!pointIn(f.points,a,b)||!open(a,b,1.3)||world.nearRoad(a,b,1.3))continue
      const [u,v]=uv(a,b)
      if((u>-208&&u<-120&&v>165&&v<222)||(u>-21&&u<174&&v>44&&v<162))continue
      plant(wood||random()>.33?'canopy':'shrub',a,b,.63+random()*.61,wood?4.1:5.7)
    }
  }
  for(const r of roads.filter(r=>r.width>=5&&r.width<9.8)){
    along(r.points,10.5,([x,z],a)=>{
      const side=random()<.5?-1:1
      const px=x-Math.sin(a)*side*(r.width*.5+2.8),pz=z+Math.cos(a)*side*(r.width*.5+2.8)
      if(open(px,pz,1.55)&&!world.nearRoad(px,pz,1.28))plant('canopy',px,pz,.69+random()*.44,5.6)
    },5)
  }
  return {plants,lights}
}

export function vegetation(ctx,plan) {
  const {updateTrees,atlas}=groves(ctx.scene,plan.plants)
  const dummy=new T.Object3D()
  const rand=rng(12567),hillTrees=[]
  for(let i=0;i<39200;i++){
    const x=i<23000?rand()*758-156:rand()*2010-950,z=i<23000?rand()*1120-405:rand()*1810-685,y=hillside(x,z)
    if(y<1.3)continue
    const s=7.5+rand()*11.5
    dummy.position.set(x,y-2.62,z);dummy.rotation.y=rand()*6.28;dummy.scale.set(s*1.3,s*.9,s*1.3)
    dummy.updateMatrix()
    const shade=.33+rand()*.34
    hillTrees.push([dummy.matrix.clone(),new T.Color().setRGB(shade*(.75+rand()*.28),shade,shade*(.77+rand()*.55))])
  }
  const mass=forestCanopy(hillTrees.length,atlas)
  hillTrees.forEach(([matrix,tint],i)=>{mass.setMatrixAt(i,matrix);mass.setColorAt(i,tint)})
  ctx.scene.add(mass)
  // A02 shows the palms set in planting strips beside the main drive.
  const trees=model(ctx,'')
  for(const t of plan.plants)if(t.kind==='palm'){
    const [x,z]=uv(t.x,t.z)
    if(x< -319||x> -47||Math.abs(z-163)>10)continue
    trees.box(x,t.y+.035,z,1.21,.026,1.17,'#5d5143')
    for(const s of [-1,1]){
      trees.box(x+s*.635,t.y+.038,z,.106,.062,1.367,'#aba99e')
      trees.box(x,t.y+.038,z+s*.625,1.18,.062,.117,'#b6b3a6')
    }
  }
  trees.finish()
  const m=model(ctx,'',[0,0],-yaw)
  for(const [x,z,a,dir] of plan.lights){
    const x1=x+Math.sin(a)*1.45*dir,z1=z-Math.cos(a)*1.45*dir
    const y=terrainGrade(x,z)
    m.post(x,y,z,.129,.75,'#394653')
    m.post(x,y+.75,z,.073,5.53,'#465259')
    m.post(x,y+.72,z,.15,.081,'#dab886')
    m.beam([x,y+5.76,z],[x1,y+6.42,z1],.097,.082,'#424e58')
    m.box(x1,y+6.3,z1,.46,.155,1.1,'#495960',a)
    m.box(x1,y+6.25,z1,.364,.061,.93,'#f1e4c8',a)
  }
  m.finish()
  const glowMap=canvasTexture(128,128,g=>{
    const a=g.createRadialGradient(64,64,0,64,64,64)
    for(const [t,c] of [[0,'#fffbe7'],[.093,'#ffeec0'],[.27,'#ffbb5259'],[1,'#f3953200']])a.addColorStop(t,c)
    g.fillStyle=a;g.fillRect(0,0,128,128)
  })
  const halo=new T.Points(new T.BufferGeometry().setFromPoints(plan.lights.map(([x,z,a,d])=>new T.Vector3(x+Math.sin(a)*1.45*d,terrainGrade(x,z)+6.18,z-Math.cos(a)*1.45*d))),new T.PointsMaterial({
    map:glowMap,size:6.1,transparent:true,depthWrite:false,blending:T.AdditiveBlending
  }))
  ctx.scene.add(halo)
  const pools=new T.InstancedMesh(new T.PlaneGeometry(16,16).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:glowMap,transparent:true,opacity:.46,depthWrite:false,blending:T.AdditiveBlending}),plan.lights.length)
  plan.lights.forEach(([x,z,a,d],i)=>pools.setMatrixAt(i,new T.Matrix4().makeTranslation(x+Math.sin(a)*2*d,terrainGrade(x,z)+.054,z-Math.cos(a)*2*d)))
  ctx.scene.add(pools)
  return camera=>{
    halo.visible=pools.visible=!!nightValue.value
    updateTrees(camera)
  }
}
