import * as THREE from 'three'
import {model,rectangle as rect} from './arch-model.js'
import {campusPoint} from './block-data.js'

const stone='#e7d9c9', shell='#f3f0e6', steel='#afc0c3'

export function buildGym(ctx,p) {
  const m=model(ctx,p.id,campusPoint(-134.8,-175.9),-Math.PI/2)
  const {box,beam,post,solid,surface}=m
  const radial=(i,r,n=96)=>[r*Math.sin(i*Math.PI*2/n),r*Math.cos(i*Math.PI*2/n)]
  const circle=(r,n=96)=>Array.from({length:n},(_,i)=>radial(i,r,n))
  m.slab(circle(39.25),0,5.05,stone)
  solid(circle(39.25))
  m.slab(circle(35.1),4.88,13.68,'#28776f')
  m.slab(circle(42.1),19.75,.68,'#d4d2cd','#ecebe5')
  m.slab(circle(40.3),20.42,.31,shell,'#d6dcda')
  m.slab(circle(34.2),20.72,.19,steel,'#eee9dc')
  m.slab(circle(18.4),20.9,.2,'#cad1cd')
  for(let k=0;k<96;k++){
    const angle=(k+.5)*2*Math.PI/96
    const point=r=>radial(k+.5,r)
    const [x,z]=point(35.17)
    const [sx,sz]=point(39.28)
    const strip=(r,y,w,h,d,color)=>{
      const [a,b]=point(r)
      box(a,y,b,w,h,d,color,-angle)
    }
    strip(35.27,5.04,2.32,12.86,.22,['#368986','#549b98','#45968e','#549e99'][k%4])
    strip(35.35,8.43,2.34,1.36,.42,'#a7bfbc')
    for(const y of [5,6.71,8.36,9.79,11.04,12.44,13.84,15.24,16.64,17.7])strip(35.45,y,2.36,.053,.12,steel)
    post(x,5,z,.21,13.36,shell)
    if(sz<36.9){
      // A02 shows groups of small openings alternating with taller glazing.
      if(k%9<4){
        for(const dx of [-.58,.58])for(const y of [.83,1.69,2.55])
          box(sx+dx*Math.cos(angle),y,sz-dx*Math.sin(angle),.37,.46,.1,'#534d40',-angle)
      }else{
        strip(39.3,.53,1.12,2.77,.12,'#477473')
        strip(39.39,2.54,1.16,.11,.1,shell)
      }
      strip(39.39,3.89,2.59,.09,.1,'#c4b3a5')
      if (k%2===0)box(sx,0,sz,.11,4.9,.07,'#b2a596',-angle)
    }
    strip(39.31,4.86,2.59,.24,.53,'#eee3d2')
  }
  for(let j=0;j<24;j++){
    const [x,z]=radial(j+.5,38.8,24)
    post(x,5.03,z,.32,14.74,steel)
    post(x,18.97,z,.58,.83,shell)
    post(x,19.55,z,1.87,.23,'#a3b1b5')
    post(x,19.44,z,1.71,.13,shell)
    for(let k=0;k<4;k++){
      const [dx,dz]=radial(k,1.35,4)
      beam([x,17.4,z],[x+dx,19.54,z+dz],.09,.09,steel)
    }
    if (z<34) beam([x,18.25,z],[x*.86,18.25,z*.86],.37,.38,'#778c8b')
  }
  // The prominent blue frame encloses a raised entrance with three stair flights.
  const blue='#a7c9dc', level=4.86
  box(0,0,41.56,21.61,level,5.81,'#dcd5ce')
  surface(rect(-10.805,38.655,10.805,44.465),level)
  box(0,level,38.89,19.15,7.13,.51,'#3c555f')
  solid(rect(-9.58,38.38,9.58,39.2))
  for(let k=-5;k<=5;k++)box(k*1.3,level,39.19,.1,3.42,.12,shell)
  for(const y of [8.3,9.93,11.6])box(0,y,39.2,16.1,.17,.22,steel)
  for(const side of [-1,1]) {
    const x=10.22*side
    box(x,level,41.33,2.23,11.19,6.04,blue)
    solid(rect(x-1.12,38.3,x+1.12,44.37))
    box(x,0,41.34,2.23,level,6.05,stone)
    for(let j=0;j<5;j++)box(x,5.2+1.33*j,44.39,2.2,.045,.05,'#4f6887')
  }
  box(0,11.82,41.33,22.68,5.42,6.05,blue)
  for(let k=-4;k<=4;k++)box(2.26*k,11.85,44.39,.045,5.4,.05,'#4b6988')
  for(let i=0;i<5;i++)box(0,11.91+1.29*i,44.39,22.68,.046,.05,'#486b89')
  box(0,10.89,42.2,17.93,.19,7.24,'#a9cac6')
  for(let j=-4;j<=4;j++)box(j*2,10.65,42.2,.14,.34,7.41,shell)
  for(const x of [-6.05,6.05]){
    post(x,level,43.68,.24,5.87,shell)
    solid(rect(x-.24,43.44,x+.24,43.92))
  }
  for(const [x,y,col] of [[-2.24,14.98,'#1687c5'],[0,14.98,'#242d33'],[2.24,14.98,'#d2303c'],[-1.12,14.08,'#e3b634'],[1.12,14.08,'#299251']]){
    const ring=new THREE.Mesh(new THREE.TorusGeometry(.98,.126,7,30),new THREE.MeshLambertMaterial({color:col}))
    ring.position.set(x,y,44.58+(y<14.5?.045:0))
    m.group.add(ring)
  }
  const n=27, run=.355, start=44.46, end=start+run*n
  m.steps(0,start,19,n,run,level/n,1,'#c9c5bd')
  for(const x of [-9.4,-4.28,4.28,9.4]) {
    const garden=Math.abs(x)<6
    const width=garden?1.22:.3
    for(let j=0;j<n;j++) {
      const z=start+(j+.5)*run, y=(n-j)*level/n
      box(x,y-.18,z,width,.47,run+.01,steel)
      if(garden)box(x,y+.24,z,1.07,.2,run+.01,['#748e36','#7f992f','#819236'][j%3])
      if(j%3===0)post(x,y+.13,z,.05,.81,steel)
    }
    beam([x,level+1,start],[x,1,end],.12,.12,'#819091')
    solid(rect(x-width/2,start,x+width/2,end))
  }
  m.finish()
}
