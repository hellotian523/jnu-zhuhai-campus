import * as T from 'three'
import {buildWorld} from './world.js'
import {gunzipSync} from 'three/addons/libs/fflate.module.js'
import {readModel} from './model-assets.js'
import gate from '../modeling/gate.glb'
import dining from '../modeling/dining.glb'
import admin from '../modeling/admin.glb'
import libraryBay from '../modeling/library-bay.glb'
import {visibleFrom} from './navigation.js'
import {daylight} from './art.js'
import {optics} from './optics.js'
import {reflectionProbe} from './finishes.js'
import {lakeWater} from './lakeside.js'
import {terrain,ground,hill} from './ground.js'
import {vegetation} from './landscape.js'
import {map,places,byId,bounds,lakeLoop} from './campus.js'
import {sources} from './sources.js'
import {createUI} from './ui.js'
import {clamp,dist,interp,pointIn,xy} from './geo.js'

const canvas=document.getElementById('view')
const loading=document.getElementById('loading')
const stage=document.getElementById('stage')
const verify=location.hash==='#verify'
const stages=[]
const nextPaint=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
async function progress(value,message){
  if(verify)stages.push({message,ms:Math.round(performance.now())})
  document.getElementById('progress').value=value
  stage.textContent=message
  await nextPaint()
}
function report(error){
  console.error(error)
  loading.hidden=false
  stage.textContent='载入失败，请使用支持 WebGL 2 的浏览器。'+error.message
}
canvas.addEventListener('webglcontextlost',e=>{
  e.preventDefault()
  loading.hidden=false
  stage.textContent='图形设备暂时不可用，正在恢复…'
})
canvas.addEventListener('webglcontextrestored',()=>location.reload())
const V=new T.Vector3()
const eye=1.64
const campusTour=['admin','library','lake','teaching','dorm1','canteen','basketball','track'].map(id=>({id,name:byId[id].name}))
// Local aisle centres and sightlines from the verified first-floor walk.
const libraryTour=[
  ['借阅台',[[130.8,119],[130.8,114.6],[130.8,96],[130.8,85]],[132,79,3.24]],
  ['电子阅览室',[[130.8,90],[142,89],[142,79],[146,79],[146,74.6]],[162,76,3.3]],
  ['书架区',[[146,79],[142,79],[142,89],[130.8,90],[120,89],[120,68],[128.2,68],[128.2,35],[131.6,35]],[144,34.6,3.37]],
  ['阅览区',[[131.6,40],[163,40]],[176,30,3.43]],
  ['返回馆前',[[131.6,40],[131.6,35],[128.2,35],[128.2,68],[120,68],[120,89],[130.8,90],[130.8,103],[130.8,130]],[130.8,119,6.4]]
].map(([name,points,[u,v,y]])=>({id:'library',name,path:points.map(([x,z])=>xy(x,z)),look:xy(u,v),y}))
const heading=(a,b)=>Math.atan2(b[0]-a[0],a[1]-b[1])
const delta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
function routeRibbon(world,scene){
  const geo=new T.BufferGeometry()
  const material=new T.MeshBasicMaterial({color:0xffa342,side:T.DoubleSide,transparent:true,opacity:.82,depthWrite:false})
  const line=new T.Mesh(geo,material);scene.add(line)
  const ends=[]
  function set(start,path){
    const positions=[],index=[]
    ends.length=0
    let a=start
    for(const b of path){
      const count=Math.ceil(dist(a,b)/.35)||1,angle=heading(a,b)
      for(let i=0;i<=count;i++){
        const p=interp(a,b,i/count),k=positions.length/3,y=world.height(...p)+.112
        for(const s of [-.18,.18])positions.push(p[0]+Math.cos(angle)*s,y,p[1]+Math.sin(angle)*s)
        if(i)index.push(k-2,k-1,k,k,k-1,k+1)
      }
      ends.push(index.length);a=b
    }
    if(geo.index)geo.dispose()
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    geo.setIndex(index);geo.computeBoundingSphere();geo.setDrawRange(0,index.length)
    line.visible=!!path.length
  }
  return {set,advance(n){if(!n)line.visible=false;else if(n<ends.length)geo.setDrawRange(ends[ends.length-n-1],Infinity)}}
}
async function run(){
  await progress(.045,'正在准备 WebGL 2…')
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false})
  const camera=new T.PerspectiveCamera(62,1,.095,3400)
  camera.rotation.order='YXZ'
  function size(){
    renderer.setPixelRatio(Math.min(devicePixelRatio,innerWidth<700?1.45:1.5))
    renderer.setSize(innerWidth,innerHeight,false)
    camera.aspect=innerWidth/innerHeight
    camera.fov=clamp(62/Math.min(1,Math.sqrt(camera.aspect)),60,94)
    camera.updateProjectionMatrix()
  }
  size();addEventListener('resize',size)
    await progress(.12,'读取西门、行政楼、图书馆与校园构件…')
  const models={}
    for(const [name,bytes] of Object.entries({gate,dining,admin,libraryBay}))models[name]=await readModel(gunzipSync(bytes),name)
  await progress(.23,'沿求知路搭建校园建筑…')
  const {world,plan,scene,route,routeAsync}=buildWorld(models)
  // The campus geometry is fixed. Moving lights, sky and reflections are added below.
  scene.updateMatrixWorld(true)
  scene.traverse(object=>{object.matrixAutoUpdate=false})
  const applyLight=daylight(scene,renderer)
  const composite=optics(renderer,scene,camera,matchMedia('(pointer:coarse)').matches)
  const warmup=composite.prepare()
  await progress(.46,'铺设道路与运动场…')
  terrain(scene)
  ground(scene,plan.plants,plan.lights)
  const water=lakeWater(scene)
  await progress(.66,'布置树木、路灯和湖面倒影…')
  const trees=vegetation({scene,solid:world.solid,surface:world.surface},plan)
  const reflect=reflectionProbe(renderer,scene,water.mesh,camera,matchMedia('(pointer:coarse)').matches)
  const ribbon=routeRibbon(world,scene)
  const raycaster=new T.Raycaster()
  const pickable=scene.children.filter(g=>g.userData.placeId!==undefined)
  const actor={p:[0,0],y:eye,yaw:0,pitch:0,flight:false,night:false}
  let path=[],target=null,remaining=0,lookUntil=0,stuck=0,walked=0
  let tour=null,tourIndex=-1,pause=0,loop=false,routeVersion=0,pending=false
  const ui=createUI({canvas,places,sources,map,action})
  function stop(){
    routeVersion++;pending=false;tour=null;tourIndex=-1;pause=0;loop=false
    target=null;path=[];remaining=0;ribbon.advance(0);stuck=0
  }
  function acceptRoute(id,next,token){
    if(token!==routeVersion)return
    pending=false
    if(!next?.length){stop();ui.toast('此处无法连通，请回到道路或从西门出发。');return}
    target=id;path=next;lookUntil=0;stuck=0
    remaining=path.reduce((d,b,i)=>d+dist(i?path[i-1]:actor.p,b),0)
    ribbon.set(actor.p,path)
  }
  function navigate(id,next){
    const token=++routeVersion
    target=id;path=[];remaining=0;lookUntil=0;stuck=0
    if(next){acceptRoute(id,next,token);return}
    const start=actor.p.slice()
    pending=true
    routeAsync(start,byId[id].stop,()=>token!==routeVersion)
      .then(result=>acceptRoute(id,result,token))
      .catch(error=>{if(token===routeVersion){stop();console.error(error);ui.toast('路线计算失败，请重试。')}})
  }
  function face(point,y){
    actor.yaw=heading(actor.p,point)
    actor.pitch=Math.atan2(y-actor.y,Math.max(.5,dist(point,actor.p)))
  }
  function nextStop(){
    const leg=tour[++tourIndex]
    navigate(leg.id,leg.path?.slice())
  }
  function locate(p,flight=false,height=eye){
    actor.p=p.slice();actor.flight=flight
    actor.y=flight?height:eye+world.height(...p)
  }
  function home(){
    stop()
    locate([-387.4,38.31])
    face([-360.4,47.69],8.76)
    camera.zoom=innerWidth<600?.83:1.17
    camera.updateProjectionMatrix()
  }
  function arrive(id){
    const b=byId[id]
    if(id==='pavilion'||id==='bridge')face([56,56],14)
    else if(id==='lake')face([40,236],3.6)
    else if(id==='basketball')face(xy(-88.7,105),3.2)
    else if(id==='gate')face([b.x,b.z],6.4)
    else if(id==='rome')face([byId.clock.x,byId.clock.z],10)
    else if(id==='forest')face([127,-252],3)
    else if(b.stop!==b.entry){
      const p=id==='teaching'?xy(75.44,44):b.entry
      face(p,world.height(...p)+Math.min(6.4,actor.y+dist(p,actor.p)*.29))
    }
    else face([b.x,b.z],Math.max(eye,Math.min(b.height*.34,actor.y+dist(actor.p,[b.x,b.z])*.33)))
  }
  function land(){
    const p=world.landing(...actor.p)
    if(dist(p,actor.p)>2)ui.toast('已降落在附近可步行的位置')
    locate(p)
    actor.pitch=clamp(actor.pitch,-.23,.38)
    camera.zoom=1;camera.updateProjectionMatrix()
  }
  function selectBuilding([x,y]){
    const ndc=new T.Vector2(x/innerWidth*2-1,1-y/innerHeight*2)
    raycaster.setFromCamera(ndc,camera)
    for(const hit of raycaster.intersectObjects(pickable,true)){
      let obj=hit.object
      while(obj&&!obj.userData.placeId)obj=obj.parent
      if(hit.point.y<-.04)return
      if(obj&&byId[obj.userData.placeId]){
        ui.select(obj.userData.placeId);return
      }
      if(hit.distance>.4)return
    }
  }
  function action(type,value){
    if(type==='look'){
      actor.yaw+=value[0]*.0042/camera.zoom
      actor.pitch=clamp(actor.pitch-value[1]*.0039/camera.zoom,-1.568,1.51)
      lookUntil=performance.now()+1900
    }
    if(type==='zoom'){
      if(actor.flight)actor.y=clamp(actor.y*Math.exp(value*.00135),3,1500)
      else {camera.zoom=clamp(camera.zoom*Math.exp(-value*.00085),.61,2.2);camera.updateProjectionMatrix()}
    }
    if(type==='pick')selectBuilding(value)
    if(type==='night')actor.night=!actor.night
    if(type==='home')home()
    if(type==='stop')stop()
    if(type==='fly'){
      stop()
      if(actor.flight)land()
      else{actor.flight=true;actor.y=Math.max(actor.y+28,42);actor.pitch=-.38;camera.zoom=1;camera.updateProjectionMatrix()}
    }
    if(type==='overview'){
      stop()
      const h=Math.max(494,455/Math.min(camera.aspect,1)/Math.tan(T.MathUtils.degToRad(camera.fov*.5)))
      locate([-75,129],true,h)
      actor.pitch=-Math.PI/2;actor.yaw=0;camera.zoom=1;camera.updateProjectionMatrix()
    }
    if(type==='goto'&&byId[value]){
      stop();locate(byId[value].stop);arrive(value)
      camera.zoom=1;camera.updateProjectionMatrix()
    }
    if(type==='tour'){
      home()
      tour=campusTour
      nextStop()
    }
    if(type==='libraryTour'){
      action('goto','library')
      tour=libraryTour
      nextStop()
    }
    if(type==='lakeLoop'){
      stop()
      locate(lakeLoop[0])
      face(lakeLoop[1],eye)
      camera.zoom=1;camera.updateProjectionMatrix()
      loop=true
      navigate('lake',lakeLoop.slice(1))
    }
    if(type==='navigate'&&byId[value]){
      stop()
      if(actor.flight)land()
      navigate(value)
    }
  }
  function step(dt) {
    const {forward,right,up,fast}=ui.input()
    if(pause>0){
      pause-=dt
      if(pause<=0)nextStop()
    }else if(path.length){
      let budget=dt*(tour===libraryTour?(fast?6.2:3.45):(fast?12:6.2))
      while(path.length&&budget>0){
        const next=path[0],d=dist(actor.p,next)
        const to=interp(actor.p,next,d?Math.min(1,budget/d):1)
        const point=world.move(actor.p,to[0]-actor.p[0],to[1]-actor.p[1],false)
        const progress=dist(actor.p,point)
        walked+=progress;actor.p=point
        remaining=Math.max(0,remaining-progress)
        if(dist(actor.p,next)<.0001){
          budget-=d;path.shift();ribbon.advance(path.length)
          if(!path.length){
            const leg=tour?.[tourIndex],name=leg?.name??byId[target].name
            if(leg?.look)face(leg.look,leg.y)
            else arrive(target)
            if(tour&&tourIndex<tour.length-1){
              pause=3
              ui.toast('已到达 · '+name+'　下一站 · '+tour[tourIndex+1].name)
            }else{
              ui.toast((loop?'环湖结束':tour?'游览结束':'已到达')+' · '+name)
              stop()
            }
          }
          continue
        }
        stuck=progress<.00001?stuck+dt:0
        if(stuck>.6){stop();ui.toast('前方受阻，已停止带路。')}
        break
      }
      if(path.length&&performance.now()>lookUntil){
        let focus=path[0],ahead=dist(actor.p,focus)
        for(let i=1;i<path.length&&ahead<6;i++){
          const d=dist(focus,path[i])
          focus=interp(focus,path[i],Math.min(1,(6-ahead)/(d||1)));ahead+=d
        }
        actor.yaw+=delta(actor.yaw,heading(actor.p,focus))*(1-Math.exp(-5.8*dt))
        actor.pitch+=(.023-actor.pitch)*(1-Math.exp(-3.5*dt))
      }
    }else{
      const speed=actor.flight?clamp(actor.y*.45,18,120)*(fast?2:1):fast?7.2:3.45
      const c=Math.cos(actor.yaw),s=Math.sin(actor.yaw)
      const k=dt*speed/Math.max(1,Math.hypot(forward,right))
      const dx=k*(s*forward+c*right),dz=k*(-c*forward+s*right)
      if(actor.flight){
        actor.p=[clamp(actor.p[0]+dx,bounds[0]-90,bounds[2]+90),clamp(actor.p[1]+dz,bounds[1]-70,bounds[3]+65)]
        actor.y=clamp(actor.y+up*dt*speed,Math.max(3,hill(...actor.p)+4),1500)
        for(const p of map.buildings)if(pointIn(p.poly,...actor.p))actor.y=Math.max(actor.y,byId[p.id].height+2.1)
      }else if(dx||dz){
        const dest=world.move(actor.p,dx,dz)
        walked+=dist(actor.p,dest);actor.p=dest
      }
    }
    if(!actor.flight)actor.y+=(world.height(...actor.p)+eye-actor.y)*(1-Math.exp(-20*dt))
  }
  function draw(now,force=false){
    const [x,z]=actor.p
    const near=actor.flight?Math.max(.22,.09*(actor.y-68)):.22
    if(camera.near!==near){camera.near=near;camera.updateProjectionMatrix()}
    camera.position.set(x,actor.y,z)
    camera.rotation.set(actor.pitch,-actor.yaw,0)
    camera.updateMatrixWorld()
    applyLight(camera,actor.night,force)
    trees(camera);water.update(now*.001)
    reflect(force,actor.y<6&&(pointIn(byId.library.poly,x,z)||pointIn(byId.canteen.poly,x,z)))
    const labels=[]
    let nearby=null,nearest=actor.flight?120:65
    for(const p of places){
      const d=Math.hypot(x-p.x,z-p.z)
      const gateDist=Math.min(d,dist(actor.p,p.entry))
      if(gateDist<nearest){nearest=gateDist;nearby=p.id}
      if(!actor.flight&&(d>164||d<3.8))continue
      const door=!actor.flight&&p.group!=='site'&&p.id!=='gate'&&gateDist<35
      const anchor=door?p.entry:[p.x,p.z]
      const y=door?world.height(...anchor)+(p.id==='library'?9.45:Math.min(7.4,2.6+.23*dist(actor.p,anchor))):p.height+1.8
      V.set(anchor[0],y,anchor[1]).project(camera)
      if(V.z>1||V.z<0||Math.abs(V.x)>1||Math.abs(V.y)>1)continue
      if(!visibleFrom(actor.p,actor.y,anchor,y,p.id))continue
      labels.push({id:p.id,distance:d,x:(V.x+1)*innerWidth*.5,y:(1-V.y)*innerHeight*.5})
    }
    ui.update({x,z,yaw:actor.yaw,flight:actor.flight,night:actor.night,route:path,target,pending,distance:remaining,labels,nearby,
      destination:tour?.[tourIndex].name,stage:pending?'规划路线':loop?'环湖':tour?(tourIndex+1)+'/'+tour.length:''})
    composite(actor.night)
  }
  home()
  await progress(.82,'编译建筑材质…')
  await warmup
  await progress(.93,'绘制光影和玻璃倒影…')
  draw(performance.now(),true)
  await progress(1,'从西门出发')
  loading.hidden=true
  const ready=performance.now()
  let before=ready,manual=false
  function tick(now){
    if(!manual){step(clamp((now-before)/1000,0,.08));draw(now)}
    before=now;requestAnimationFrame(tick)
  }
  if(verify)window.survey={
    action,ready,stages,places,world,plan,route,actor,scene,camera,renderer,xy,
    state:()=>({...actor,p:[...actor.p],walked,target,remaining,stuck,path:path.length,pending,draws:renderer.info.render.calls,triangles:renderer.info.render.triangles}),
    cameraAt(p,y,look,h=2){stop();locate(p,true,y);face(look,h);camera.zoom=1;camera.updateProjectionMatrix();draw(performance.now(),true)},
    manual(v=true){manual=v},
    render(){draw(performance.now(),true)},
    advance(n=1,dt=1/60){for(let i=0;i<n;i++)step(dt);draw(performance.now())}
  }
  canvas.dataset.ready='1'
  requestAnimationFrame(tick)
}
run().catch(report)
