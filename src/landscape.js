import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {along,dist,rect,xy,uv,rng,touches,pointIn,segmentSq,yaw} from './geo.js'
import {places,features,fields,roads,byId,water,geo} from './campus.js'
import {hill} from './ground.js'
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
      !reserved.some(p=>touches(p,x,z,r))&&!world.height(x,z)
  }
  function plant(kind,x,z,size,spacing){
    if(plants.some(p=>(p.x-x)**2+(p.z-z)**2<spacing*spacing))return
    const item={kind,x,z,size,y:0,angle:random()*Math.PI*2,tone:.78+random()*.32}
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
    row(xy(-314.5,162+dir*8.5),xy(-48,164+dir*8.5),10.4,'palm',1.17)
    row(xy(-321,162+dir*16.5),xy(-241,162+dir*16.5),8.5,'canopy',1.21)
    for(const u of [-184,-152])row(xy(u,176),xy(u,220),10.5,'palm',1.13)
    row(xy(-44+dir*7,-264),xy(-38+dir*7,139),12,'canopy',.96)
    row(xy(138+dir*7,-253),xy(138+dir*7,-10),11,'canopy',1.04)
    row(xy(60+dir*31,55),xy(60+dir*31,126),11,'palm',.99)
  }
  for(const f of features)if(f.tags.natural==='tree_row'&&!['w1243376543','w1241617320'].includes(f.id))
    for(let i=1;i<f.points.length;i++)row(f.points[i-1],f.points[i],9.6,f.id.startsWith('w124161731')?'palm':'canopy',.89)
  for(const [x,z] of [[59,-180],[68,-170],[78,-164],[90,-162],[65,-155],[24,121],[54,123],[99,119],[144,127],[156,127]]) {
    const q=xy(x,z)
    if(open(...q,1))plant('palm',...q,.83,3.4)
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

function treeModel(kind,near){
  const rand=rng(kind==='palm'?432:70),parts=[]
  const up=new T.Vector3(0,1,0),v=new T.Vector3(),q=new T.Quaternion()
  const color=new T.Color()
  function part(geo,col,gradient=0) {
    const g=geo.index?geo.toNonIndexed():geo
    const p=g.attributes.position,arr=[]
    g.deleteAttribute('uv')
    for(let i=0;i<p.count;i++){
      color.set(col)
      if(gradient)color.multiplyScalar(Math.max(.4,1+(p.getY(i)-gradient)*.083))
      arr.push(color.r,color.g,color.b)
    }
    g.setAttribute('color',new T.Float32BufferAttribute(arr,3))
    parts.push(g)
  }
  function limb(a,b,ra,rb,col,segments=6){
    const dir=new T.Vector3(...b).sub(new T.Vector3(...a))
    v.set(...a).addScaledVector(dir,.5)
    const g=new T.CylinderGeometry(rb,ra,dir.length(),segments,1,true)
    g.applyQuaternion(q.setFromUnitVectors(up,dir.normalize())).translate(v.x,v.y,v.z)
    part(g,col)
  }
  function crown(x,y,z,w,h,d,col,detail=0){
    const g=new T.IcosahedronGeometry(1,detail)
    const p=g.attributes.position
    for(let i=0;i<p.count;i++){
      const a=p.getX(i),b=p.getY(i),c=p.getZ(i)
      const r=1+.12*Math.sin(11.4*a+17.21*b+19.4*c+x)
      p.setXYZ(i,x+w*r*a,y+h*r*b,z+d*r*c)
    }
    g.computeVertexNormals()
    part(g,col,y+.6)
  }
  if(kind==='palm'){
    limb([0,0,0],[.11,7.25,.08],.31,.19,'#92836b',near?11:6)
    limb([.11,7.25,.08],[.13,8.87,.08],.22,.15,'#6d8236')
    if(near){
      for(let i=0;i<24;i++){
        const y=.23+i*.287
        limb([.015*y,y,.011*y],[.015*y,y+.064,.011*y],.316-i*.0048,.312-i*.0048,'#6e6653',9)
      }
      limb([0,0,0],[0,.49,0],.54,.31,'#81735b',10)
    }
    const pos=[],cols=[]
    function tri(a,b,c,col){
      pos.push(...a,...b,...c)
      color.set(col)
      for(let i=0;i<3;i++)cols.push(color.r,color.g,color.b)
    }
    const N=near?23:14
    for(let i=0;i<N;i++){
      const theta=i*2.39996,dx=Math.cos(theta),dz=Math.sin(theta)
      const l=i/N,len=(2.1+rand()*.8+2.25*l)*(l>.8?.84:1)
      const end=3.35-l*6.28,drop=1.2+rand()*.9
      const at=(t,d=0,bend=0)=>[.13+dx*t*len-dz*d,8.66+end*t+drop*4*t*(1-t)-bend,.08+dz*t*len+dx*d]
      const col=l<.3?'#77a53d':l<.6?'#538038':l<.82?'#356a36':'#456232'
      const count=near?15:5
      for(let k=0;k<count;k++){
        const t=k/count,f=(k+1)/count,w=Math.sin(Math.PI*(t+.01))**.55*(near?.62:.74)
        const mid=at(t),next=at(f)
        if(near&&k%3===0)limb(mid,at(Math.min(1,t+3/count)),.043,.025,'#789343',4)
        for(const side of [1,-1]){
          const far=at(Math.min(1,f+.105),w*side,w*.82)
          const start=at(Math.min(1,t+.07),w*side,w*.66)
          tri(mid,next,far,col);tri(mid,far,start,k%3===0?'#517b31':col)
        }
      }
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('color',new T.Float32BufferAttribute(cols,3));g.computeVertexNormals()
    parts.push(g)
  }else if(kind==='canopy'){
    limb([0,0,0],[.06,4.4,.16],.34,.155,'#665948',near?9:5)
    const shades=['#487b3d','#66943f','#47783c','#629346','#396c39','#57883f']
    if(near){
      for(let i=0;i<8;i++){
        const a=2.4*i,dx=Math.cos(a),dz=Math.sin(a)
        const x=dx*(1.4+rand()),y=4.36+rand()*2.27,z=dz*(1.4+rand())
        limb([0,2.28+rand()*1.95,0],[x,y,z],.17,.062,'#6d6451')
        limb([x*.56,y-1,z*.56],[x+.8,y+.45,z-.62],.093,.03,'#665440')
        crown(x,y,z,1.8+rand()*.6,1.68,1.83,shades[i%6],1)
        for(let j=0;j<4;j++)crown(x+rand()*3.4-1.7,y+rand()*2.73-1,z+rand()*3.4-1.7,.92,.72,1,shades[(i+j)%6])
      }
      crown(0,7.13,0,2.88,2.14,3,'#689548',1)
      for(let i=0;i<7;i++)limb([0,.77,0],[Math.cos(i)*.78,.01,Math.sin(i)*.88],.155,.085,'#766855')
    }else{
      crown(0,5.86,0,4.15,3,4.01,'#508542',1)
      crown(.33,7.45,.18,2.53,1.92,2.57,'#629146')
    }
  }else{
    crown(0,.72,0,1.46,.81,1.32,'#5a9139',near?1:0)
    if(near)for(let i=0;i<7;i++)crown(Math.sin(i),.92,Math.cos(i),.67,.5,.61,'#71a03b')
  }
  return mergeGeometries(parts)
}

export function vegetation(ctx,plan) {
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  const dummy=new T.Object3D(),col=new T.Color()
  const groups=[]
  for(const kind of ['palm','canopy','shrub']){
    const items=plan.plants.filter(t=>t.kind===kind)
    for(const t of items){
      dummy.position.set(t.x,t.y,t.z);dummy.rotation.y=t.angle;dummy.scale.setScalar(t.size)
      dummy.updateMatrix();t.matrix=dummy.matrix.clone()
    }
    const meshes=[true,false].map(near=>{
      const m=new T.InstancedMesh(treeModel(kind,near),material,items.length)
      m.frustumCulled=false;m.castShadow=near;m.receiveShadow=near
      m.name=kind+(near?' · 近景':' · 远景')
      ctx.scene.add(m)
      return m
    })
    groups.push({items,meshes})
  }
  const rand=rng(12567),hillTrees=[]
  for(let i=0;i<17500;i++){
    const x=rand()*1720-850,z=rand()*1570-570,y=hill(x,z)
    if(y<1.3)continue
    const s=4.1+rand()*7.5
    dummy.position.set(x,y+s*.31-1.7,z);dummy.rotation.y=rand()*6.28;dummy.scale.set(s,s*.91,s)
    dummy.updateMatrix()
    hillTrees.push([dummy.matrix.clone(),new T.Color().setHSL(.25+rand()*.079,.29+rand()*.25,.097+rand()*.087)])
  }
  const mass=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshLambertMaterial(),hillTrees.length)
  hillTrees.forEach(([matrix,tint],i)=>{mass.setMatrixAt(i,matrix);mass.setColorAt(i,tint)})
  ctx.scene.add(mass)
  const m=model(ctx,'',[0,0],-yaw)
  for(const [x,z,a,dir] of plan.lights){
    const x1=x+Math.sin(a)*1.45*dir,z1=z-Math.cos(a)*1.45*dir
    m.post(x,0,z,.129,.75,'#394653')
    m.post(x,.75,z,.073,5.53,'#465259')
    m.post(x,.72,z,.15,.081,'#dab886')
    m.beam([x,5.76,z],[x1,6.42,z1],.097,.082,'#424e58')
    m.box(x1,6.3,z1,.46,.155,1.1,'#495960',a)
    m.box(x1,6.25,z1,.364,.061,.93,'#f1e4c8',a)
  }
  m.finish()
  const glowMap=canvasTexture(128,128,g=>{
    const a=g.createRadialGradient(64,64,0,64,64,64)
    for(const [t,c] of [[0,'#fffbe7'],[.093,'#ffeec0'],[.27,'#ffbb5259'],[1,'#f3953200']])a.addColorStop(t,c)
    g.fillStyle=a;g.fillRect(0,0,128,128)
  })
  const halo=new T.Points(new T.BufferGeometry().setFromPoints(plan.lights.map(([x,z,a,d])=>new T.Vector3(x+Math.sin(a)*1.45*d,6.18,z-Math.cos(a)*1.45*d))),new T.PointsMaterial({
    map:glowMap,size:6.1,transparent:true,depthWrite:false,blending:T.AdditiveBlending
  }))
  ctx.scene.add(halo)
  const pools=new T.InstancedMesh(new T.PlaneGeometry(16,16).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:glowMap,transparent:true,opacity:.46,depthWrite:false,blending:T.AdditiveBlending}),plan.lights.length)
  plan.lights.forEach(([x,z,a,d],i)=>pools.setMatrixAt(i,new T.Matrix4().makeTranslation(x+Math.sin(a)*2*d,.054,z-Math.cos(a)*2*d)))
  ctx.scene.add(pools)
  const last=new T.Vector3(1e6,0,0)
  return camera=>{
    halo.visible=pools.visible=!!nightValue.value
    if(last.distanceTo(camera.position)<8)return
    last.copy(camera.position)
    for(const {items,meshes} of groups){
      for(const mesh of meshes)mesh.count=0
      for(const t of items){
        const d2=(t.x-last.x)**2+(t.z-last.z)**2+last.y**2
        const m=meshes[d2<(t.kind==='palm'?148:94)**2?0:1]
        const index=m.count++
        m.setMatrixAt(index,t.matrix)
        m.setColorAt(index,col.setRGB(t.tone,t.tone,t.tone))
      }
      for(const mesh of meshes){
        mesh.instanceMatrix.needsUpdate=true
        if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
      }
    }
  }
}
