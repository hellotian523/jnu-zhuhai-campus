import * as THREE from 'three'
import {model,rectangle} from './arch-model.js'

const blenderOrigin=[-228.937923,172.271377]
const blenderYaw=-18.85*Math.PI/180

export function administration(ctx,place) {
  if(ctx.models?.admin){
    // OSM omits the lobby. Match the curved plinth and canopy columns in admin.py.
    const collision=model(ctx,place.id)
    const poly=place.poly.map(collision.local)
    collision.solid(poly)
    collision.solid(Array.from({length:65},(_,i)=>[
      -161+15.12*Math.cos(Math.PI*i/64),237.35-12.22*Math.sin(Math.PI*i/64)
    ]))
    for(const x of [-166.95,-155.05])collision.solid(rectangle(x-.24,222.81,x+.24,223.29))
    collision.surface(rectangle(-167.3,222.28,-154.7,226.45),.6)
    collision.steps(-161,222.28,12.6,4,.4,.15,-1,'#a79080')
    ctx.scene.remove(collision.group)
    const group=new THREE.Group()
    group.name=place.id
    group.userData.placeId=place.id
    group.position.set(blenderOrigin[0],0,blenderOrigin[1])
    group.rotation.y=blenderYaw
    group.add(ctx.models.admin.clone(true))
    ctx.scene.add(group)
    return
  }
  const {local,box,post,slab,windows,sides,solid,surface,steps,finish}=model(ctx,place.id)
  const poly=place.poly.map(local)
  const white='#efeee6', base='#d7d4ca', trim='#b7b8b4'
  const x=-161, z=237
  solid(poly)
  slab(poly,0,24.3,white,'#c8c8c0')
  sides(poly,6,'office',4,[1],3.85)
  // The blue curtain wall interrupts both the regular office grid and the parapet.
  for (const sign of [-1,1]) {
    const near=x+sign*9, far=sign===1?-114.87:-204.11
    const left=Math.min(near,far), right=Math.max(near,far)
    windows([right,236.55],[left,236.55],.15,7.83,'grid',9,2)
    windows([right,236.55],[left,236.55],8,16,'office',9,4)
    for (let i=0;i<=9;i++) {
      const u=left+(right-left)*i/9
      box(u,0,236.55,.46,24.4,1.98,white)
      box(u,7.42,236,.64,.33,1.12,white)
      if (i%2===0) {
        box(u,24.2,236.62,.31,2.65,.34,white)
        box(u,26.75,240.38,.36,.35,9.6,white)
      }
    }
    box((left+right)/2,26.8,235.9,right-left+.16,.44,.37,white)
    box((left+right)/2,26.8,245,right-left+.16,.44,.37,white)
    box((left+right)/2,24.05,236.9,right-left+.45,.48,2.31,white)
    box((left+right)/2,7.82,236.85,right-left,.24,2.13,'#dedfd8')
    box(near,0,236.35,.55,25.75,2.55,white)
  }
  box(x,0,236.9,18,25.48,2.4,'#45759b')
  windows([x+8.93,235.6],[x-8.93,235.6],.25,25.12,'blue',6,6,.08)
  box(x,25.4,236.36,18.6,.33,1.98,white)
  for (const [x0,z0,ang] of [[-217.2,225.37,.712],[-106.25,227.5,-.865]]) {
    const d=Math.cos(ang), h=Math.sin(ang)
    box(x0,26.81,z0,28.5,.44,.39,white,ang)
    for (let i=-3;i<=3;i++) {
      box(x0+i*4*d,24.1,z0+i*4*h,.37,2.8,.4,white,ang)
      box(x0+i*4*d-3*h,26.78,z0+i*4*h+3*d,.37,.36,6.43,white,ang)
    }
  }
  const arc=(r,d,n=20)=>Array.from({length:n+1},(_,i)=>[
    x+r*Math.cos(-Math.PI*i/n),z+d*Math.sin(-Math.PI*i/n)
  ])
  const outline=arc(15,12.1)
  solid(outline)
  slab(outline,0,8.4,'#a1a7a8')
  slab(arc(15.86,12.92),8.24,.47,'#757f7e','#d5d4ce')
  slab(arc(15.93,12.98),8.63,.14,'#e6e4d9')
  for (let i=0;i<20;i++) {
    const a=outline[i], b=outline[i+1]
    windows(a,b,.57,3.35,'aqua',1,1,.08)
    windows(a,b,4.32,1.72,'blue',1,.5,.08)
    const u=(a[0]+b[0])*.5,v=(a[1]+b[1])*.5
    const width=Math.hypot(b[0]-a[0],b[1]-a[1]),angle=Math.atan2(b[1]-a[1],b[0]-a[0])
    for(const h of [.49,4.08,6.13,7.06,8.02])box(u,h,v,width+.015,.044,.078,'#717a7d',angle)
    post(a[0],0,a[1],.062,8.26,'#838c90')
    if (i%2===0) {
      post(...[a[0],0,a[1],.34,8.45,base])
      post(a[0],.44,a[1],.42,.28,trim)
    }
  }
  const landing=rectangle(x-6.3,222.28,x+6.3,226.45)
  box(x,0,224.365,12.6,.6,4.17,'#b7afa5')
  surface(landing,.6)
  steps(x,222.28,12.6,4,.4,.15,-1,'#a79080')
  box(x,4.19,223.3,12.68,.32,6.13,'#e1dfcf')
  box(x,4.34,223.3,12.74,.09,6.22,'#899695')
  for (const sign of [-1,1]) {
    const u=x+5.59*sign
    post(u,0,222.85,.26,4.24,'#c6c7bf')
    solid(rectangle(u-.3,222.55,u+.3,223.15))
    box(x+sign*4.11,.57,224.86,.68,3.62,.87,'#c0c1b9')
  }
  windows([x+3.78,224.48],[x-3.78,224.48],.61,3.45,'glass',3,1)
  for (let i=-3;i<=3;i++) box(x+i*1.24,.6,224.36,.071,3.38,.105,'#dbdfda')
  for (let i=-1;i<=1;i++) {
    for(const k of [-1,1])box(x+2.48*i+.13*k,1.38,224.22,.052,.75,.073,'#b4a587')
  }
  box(x,3.42,224.33,7.52,.087,.131,'#d1d9d9')
  finish()
}
