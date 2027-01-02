import * as T from 'three'
import {areas,features,roads} from './campus.js'
import {hill} from './ground.js'
import {closest,dist,lerp} from './geo.js'

const gates=[
  {id:'west',node:'n5223357211',road:'w154533948'},
  {id:'north',node:'n5223357209',road:'w165359320'}
]
function crossings(a,b,c,d) {
  const ab=[b[0]-a[0],b[1]-a[1]],cd=[d[0]-c[0],d[1]-c[1]]
  const det=ab[0]*cd[1]-ab[1]*cd[0]
  if(Math.abs(det)<1e-8)return null
  const ac=[c[0]-a[0],c[1]-a[1]]
  const t=(ac[0]*cd[1]-ac[1]*cd[0])/det,u=(ac[0]*ab[1]-ac[1]*ab[0])/det
  return t>=0&&t<=1&&u>=0&&u<=1?[a[0]+t*ab[0],a[1]+t*ab[1]]:null
}
function roadBoundaryCrossings(road) {
  const found=[]
  for(let i=1;i<road.points.length;i++)for(let j=0;j<areas[0].length;j++) {
    const point=crossings(road.points[i-1],road.points[i],areas[0][j],areas[0][(j+1)%areas[0].length])
    if(point&&!found.some(p=>dist(p,point)<.1))found.push(point)
  }
  return found
}
const openings=gates.map(({id,node,road})=>{
  const gate=features.find(f=>f.id===node),line=roads.find(r=>r.id===road)
  if(!gate||!line)throw new Error(`Missing mapped gate route ${id}`)
  const points=roadBoundaryCrossings(line).sort((a,b)=>dist(a,gate.points[0])-dist(b,gate.points[0]))
  const point=points[0]
  if(!point)throw new Error(`Mapped gate route ${id} does not cross the campus boundary`)
  return {id,point,radius:line.width/2+1.5,gateOffset:dist(point,gate.points[0]),road}
})

export function buildBoundary(ctx) {
  const group=new T.Group()
  group.name='Campus_Perimeter_Fence'
  const poly=areas[0]
  const postPositions=[],rails=[]
  let segments=0,skipped=0
  for(let i=0;i<poly.length;i++) {
    const a=poly[i],b=poly[(i+1)%poly.length]
    const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)
    const n=Math.max(1,Math.ceil(len/3.2))
    for(let j=0;j<n;j++) {
      const t=j/n,u=(j+1)/n
      const p=[a[0]+dx*(t+.5/n),a[1]+dz*(t+.5/n)]
      if(openings.some(o=>dist(p,o.point)<o.radius)) { skipped++; continue }
      const p0=[a[0]+dx*t,a[1]+dz*t],p1=[a[0]+dx*u,a[1]+dz*u]
      const y0=hill(...p0),y1=hill(...p1)
      postPositions.push([p0[0],y0,p0[1]],[p1[0],y1,p1[1]])
      rails.push([p0,p1,y0+.72,y1+.72],[p0,p1,y0+1.55,y1+1.55])
      // collision is a thin rectangle centered on the fence segment
      const nx=-dz/len*.12,nz=dx/len*.12
      ctx.solid([[p0[0]+nx,p0[1]+nz],[p1[0]+nx,p1[1]+nz],[p1[0]-nx,p1[1]-nz],[p0[0]-nx,p0[1]-nz]])
      segments++
    }
  }
  const boxGeometry=new T.BoxGeometry(1,1,1)
  const postMesh=new T.InstancedMesh(boxGeometry,new T.MeshLambertMaterial({color:'#5b6867'}),postPositions.length)
  const railMesh=new T.InstancedMesh(boxGeometry,new T.MeshLambertMaterial({color:'#8d9994'}),rails.length)
  const matrix=new T.Matrix4(),quaternion=new T.Quaternion()
  postPositions.forEach(([x,y,z],i)=>{
    matrix.compose(new T.Vector3(x,y+1.05,z),new T.Quaternion(),new T.Vector3(.16,2.1,.16))
    postMesh.setMatrixAt(i,matrix)
  })
  rails.forEach(([a,b,y0,y1],i)=>{
    const start=new T.Vector3(a[0],y0,a[1]),end=new T.Vector3(b[0],y1,b[1])
    const direction=end.clone().sub(start),len=direction.length()
    quaternion.setFromUnitVectors(new T.Vector3(1,0,0),direction.normalize())
    matrix.compose(start.add(end).multiplyScalar(.5),quaternion,new T.Vector3(len,.08,.08))
    railMesh.setMatrixAt(i,matrix)
  })
  postMesh.instanceMatrix.needsUpdate=true;railMesh.instanceMatrix.needsUpdate=true
  postMesh.castShadow=railMesh.castShadow=true
  group.add(postMesh,railMesh)
  ctx.scene.add(group)
  group.userData={segments,openings:openings.map(({id,gateOffset,road})=>({id,gateOffset,road})),skipped}
  return group
}
