import {areas,roads,water,bridge,pier,byId,bounds,map} from './campus.js'
import {pointIn,touches,dist,segmentSq,box,interp,closest,rect,yaw,xy} from './geo.js'
import {terrainGrade,westRampPosition} from './terrain.js'

export const radius=.31
const buildings=map.buildings.map(({id,poly})=>({id,poly,extent:box(poly),height:byId[id].height}))
export function visibleFrom([x,z],eye,[endX,endZ],level,id){
  const dx=endX-x,dz=endZ-z
  for(const b of buildings){
    if(id===b.id||Math.min(eye,level)>b.height)continue
    const [w,n,e,s]=b.extent
    if(w>Math.max(x,endX)||e<Math.min(x,endX)||n>Math.max(z,endZ)||s<Math.min(z,endZ))continue
    if(eye<b.height&&pointIn(b.poly,x,z))return false
    for(let i=0,j=b.poly.length-1;i<b.poly.length;j=i++){
      const [a,c]=b.poly[j],u=b.poly[i][0]-a,v=b.poly[i][1]-c
      const k=dx*v-dz*u
      if(Math.abs(k)<1e-7)continue
      const t=((a-x)*v-(c-z)*u)/k,f=((a-x)*dz-(c-z)*dx)/k
      if(t>.0001&&t<.9999&&f>=0&&f<=1&&eye+(level-eye)*t<b.height)return false
    }
  }
  return true
}
const cell=16
function index() {
  const buckets=new Map(),empty=[]
  function add(p,item,margin=.5) {
    const [w,n,e,s]=box(p)
    for(let i=Math.floor((w-margin)/cell);i<=Math.floor((e+margin)/cell);i++){
      for(let j=Math.floor((n-margin)/cell);j<=Math.floor((s+margin)/cell);j++){
        const k=i+j*512
        if(!buckets.has(k))buckets.set(k,[])
        buckets.get(k).push(item)
      }
    }
  }
  return {add,get:(x,z)=>buckets.get(Math.floor(x/cell)+Math.floor(z/cell)*512)||empty}
}
export function archLevel(x,z){
  const t=closest(...bridge,x,z)
  return .1+1.52*Math.sin(Math.PI*t)**2
}
export const deck=rect(40,236,12.3,12.2,yaw)
const [west,north,east,south]=box([...bridge,...deck,...pier])
function overWaterWalk(x,z){
  if(x<west-1.76||x>east+1.76||z<north-1.76||z>south+1.76)return
  if(segmentSq(...bridge,x,z)<1.76**2)return archLevel(x,z)
  if(pointIn(deck,x,z))return .14
  for(let i=1;i<pier.length;i++)if(segmentSq(pier[i-1],pier[i],x,z)<1.29**2)return .14
}
export function createWorld(){
  const walls=index(),floors=index(),ways=index(),ponds=index()
  const solids=[],surfaces=[]
  function solid(poly){
    if(poly.length<3||!poly.every(([x,z])=>Number.isFinite(x+z)))throw Error('Invalid collision polygon')
    solids.push(poly)
    walls.add(poly,poly,1)
  }
  function surface(poly,level){
    const s={poly,level}
    floors.add(poly,s)
    surfaces.push(s)
  }
  for(const r of roads)for(let j=1;j<r.points.length;j++){
    const a=r.points[j-1], b=r.points[j]
    ways.add([a,b],{a,b,half:r.width/2},r.width/2+6)
  }
  for(const lake of water)ponds.add(lake,lake,1)
  function nearRoad(x,z,margin=0) {
    for(const {a,b,half} of ways.get(x,z)){
      if(segmentSq(a,b,x,z)<(half+margin)**2)return true
    }
    return false
  }
  function height(x,z) {
    let y=terrainGrade(x,z)
    for(const s of floors.get(x,z)) if(pointIn(s.poly,x,z))
      y=Math.max(y,typeof s.level==='number'?s.level:s.level(x,z))
    return overWaterWalk(x,z)??y
  }
  function isWater(x,z,r=radius) {
    for(const lake of ponds.get(x,z)){
      if(!touches(lake,x,z,r))continue
      if(lake===water[0]&&overWaterWalk(x,z)!==undefined)return false
      return true
    }
    return false
  }
  function inside(x,z,margin=0) {
    return x>=bounds[0]+margin&&x<=bounds[2]-margin&&z>=bounds[1]+margin&&z<=bounds[3]-margin&&
      (nearRoad(x,z,1.4-margin)||areas.some(p=>touches(p,x,z,5-margin)))
  }
  function blocked(x,z,r=radius){
    for(const poly of walls.get(x,z))if(touches(poly,x,z,r))return true
    return isWater(x,z,r)||!inside(x,z,Math.max(0,r-radius))
  }
  function clear(a,b,r=radius) {
    const n=Math.ceil(dist(a,b)/.12)
    let h=height(...a)
    for(let i=1;i<=n;i++){
      const [x,z]=interp(a,b,i/n)
      if(blocked(x,z,r))return false
      const y=height(x,z)
      if(Math.abs(h-y)>.321)return false
      // A shortcut can graze a raised corner between two otherwise level samples.
      for(const s of floors.get(x,z)){
        if(typeof s.level==='number'&&s.level-y>.321&&touches(s.poly,x,z,.06))return false
      }
      h=y
    }
    return true
  }
  function move(p,dx,dz,slide=true) {
    const n=Math.ceil(Math.hypot(dx,dz)/.135)
    if(!n)return p
    dx/=n;dz/=n
    let [x,z]=p,y=height(x,z)
    function tryStep(xx,zz){
      if(blocked(xx,zz))return false
      const h=height(xx,zz)
      if(Math.abs(y-h)>.321)return false
      x=xx;z=zz;y=h
      return true
    }
    for(let j=0;j<n;j++){
      if(tryStep(x+dx,z+dz))continue
      if(!slide||!(dx&&tryStep(x+dx,z))&&!(dz&&tryStep(x,z+dz)))break
    }
    return [x,z]
  }
  function landing(x,z) {
    if(!blocked(x,z))return [x,z]
    for(let i=1;i<160;i++)for(let j=0;j<32;j++){
      const t=j*Math.PI/16,px=x+Math.cos(t)*i*.7,pz=z+Math.sin(t)*i*.7
      if(!blocked(px,pz))return [px,pz]
    }
    return byId.gate.entry.slice()
  }
  return {solid,surface,solids,surfaces,nearRoad,inside,height,blocked,isWater,move,clear,landing}
}

// Weighted A* prefers mapped walks, then visible, collision-free links between them.
export function navigatorFor(world) {
  const step=1.25, stride=680, total=stride*750
  const cellCost=new Int8Array(total),edgeOk=new Uint8Array(total),edgeBad=new Uint8Array(total)
  const parent=new Int32Array(total), cost=new Float64Array(total)
  const coords=i=>[(i%stride)*step-500,Math.floor(i/stride)*step-333]
  const offsets=[1,-1,stride,-stride,stride+1,stride-1,-stride+1,-stride-1]
  function grade(i) {
    if(!cellCost[i]){
      const [x,z]=coords(i)
      cellCost[i]=world.blocked(x,z)?-1:world.nearRoad(x,z,-.5)?10:world.nearRoad(x,z,1.7)?19:32
    }
    return cellCost[i]
  }
  function node([x,z]) {
    const a=Math.round((x+500)/step), b=Math.round((z+333)/step)
    let best=Infinity,index=-1
    for(let i=a-2;i<=a+2;i++)for(let j=b-2;j<=b+2;j++){
      const k=j*stride+i, p=coords(k), d=dist([x,z],p)
      if(d<best&&grade(k)>0&&world.clear([x,z],p)){index=k;best=d}
    }
    return index
  }
  // Cover half a sample on either side when cutting corners near banks and boundaries.
  function clearSegment(a,b,r=radius+.06) {
    const length=dist(a,b)
    if(length<3)return world.clear(a,b,r)
    let y=world.height(...a)
    for(let i=1,n=Math.ceil(length/1.5);i<=n;i++){
      const p=interp(a,b,i/n),next=world.height(...p)
      if(world.blocked(...p,r)||Math.abs(next-y)>.321)return false
      y=next
    }
    return world.clear(a,b,r)
  }
  function* search(start,end,cooperative=false) {
    if(world.blocked(...start)||world.blocked(...end))return null
    if(dist(start,end)<12&&world.clear(start,end))return [end]
    const rampStart=westRampPosition(...start),rampEnd=westRampPosition(...end)
    const followWestRamp=rampStart.distance<18&&rampStart.progress<.18&&
      (rampEnd.distance>18||rampEnd.progress>rampStart.progress+.12)&&
      (dist(end,byId.admin.stop)<1||world.height(...end)>world.height(...start)+.25)
    const first=node(start),last=node(end)
    if(first<0||last<0)return null
    const tx=last%stride,tz=Math.floor(last/stride)
    const heap=[]
    cost.fill(Infinity)
    function push(i,g,from) {
      const dx=tx-i%stride,dz=tz-Math.floor(i/stride)
      cost[i]=g;parent[i]=from
      const f=g+(followWestRamp?1:20)*Math.sqrt(dx*dx+dz*dz)
      let k=heap.length
      while(k>0){
        const j=(k-1)>>1
        if(heap[j].f<=f) break
        heap[k]=heap[j]; k=j
      }
      heap[k]={i,f,g}
    }
    function pop(){
      const top=heap[0],end=heap.pop()
      if(heap.length){
        let k=0
        while(k*2+1<heap.length){
          let j=k*2+1
          if(j+1<heap.length&&heap[j+1].f<heap[j].f)j++
          if(heap[j].f>=end.f)break
          heap[k]=heap[j]; k=j
        }
        heap[k]=end
      }
      return top
    }
    push(first,0,-1)
    while(heap.length){
      const {i,g}=pop()
      if(cooperative)yield
      if(i===last){
        const path=[end]
        for(let k=last;k!==-1;k=parent[k])path.push(coords(k))
        path.push(start);path.reverse()
        const simple=[]
        for(let a=0;a<path.length-1;){
          let b=Math.min(a+20,path.length-1)
          for(;b>a+1;b--){
            if(cooperative)yield
            if(b-a>5&&![.2,.4,.6,.8].every(t=>world.nearRoad(...interp(path[a],path[b],t),.65)))continue
            if(!clearSegment(path[a],path[b]))continue
            if(followWestRamp){
              const steps=Math.ceil(dist(path[a],path[b])/2)
              let previous=westRampPosition(...path[a]).progress,aligned=true
              for(let k=1;k<=steps;k++){
                const q=interp(path[a],path[b],k/steps),ramp=westRampPosition(...q)
                if(ramp.progress<.55&&(ramp.distance>7.8||ramp.progress<previous-.025)){aligned=false;break}
                previous=ramp.progress
              }
              if(!aligned)continue
            }
            break
          }
          simple.push(path[b]);a=b
        }
        return simple
      }
      if(g!==cost[i])continue
      // Close expanded nodes so the weighted search cannot repeatedly reopen them.
      cost[i]=-1
      const a=coords(i)
      for(let j=0;j<8;j++){
        const k=i+offsets[j],bit=1<<j
        if((edgeBad[i]&bit)||grade(k)<0)continue
        let stepCost=grade(k)
        if(followWestRamp){
          const [x,z]=coords(k),ramp=westRampPosition(x,z)
          if(ramp.progress>rampStart.progress-.015&&ramp.progress<.55)
            stepCost=ramp.distance<7.4?1:32
        }
        const newCost=g+stepCost*(j<4?1:Math.SQRT2)
        if(newCost>=cost[k])continue
        if(!(edgeOk[i]&bit)){
          const b=coords(k)
          if(!world.clear(a,b)){edgeBad[i]|=bit;continue}
          edgeOk[i]|=bit
        }
        push(k,newCost,i)
      }
    }
    return null
  }
  function route(start,end) {
    return search(start,end).next().value
  }
  async function routeAsync(start,end,cancelled=()=>false) {
    const task=search(start,end,true)
    while(!cancelled()){
      // Queue the timer before computing so its delay overlaps this slice.
      const resume=new Promise(resolve=>setTimeout(resolve,0))
      const deadline=performance.now()+7
      do {
        const result=task.next()
        if(result.done)return result.value
      }while(performance.now()<deadline)
      await resume
    }
    return null
  }
  return {route,routeAsync}
}
