import {westGate} from './arch-gate.js'
import {administration} from './arch-admin.js'
import {model,rectangle} from './arch-model.js'

const white='#f5f4ee', wall='#e4e2da', roof='#c2c4bf', shade='#bcbcb7'

function teaching(ctx,place) {
  const m=model(ctx,place.id)
  const {local,solid,slab,sides,box,post,face,windows,surface,steps,finish}=m
  const p=place.poly.map(local)
  const center=75.44
  // Leave the glazed entrance projection open on the lake side and stop at the inner doors.
  const core=[...p.slice(0,4),[67.43,35.32],...p.slice(6)]
  solid(core)
  slab(core,0,22.45,white,roof)
  const upper=core.map(([u,v])=>[u,Math.min(v,41.6)])
  slab(upper,22.45,8.3,white,roof)
  sides(core,6,'rail',3.72,[2,3,4,5,6,7],4.1)
  for(const sign of [-1,1]){
    const x=center+sign*19
    box(x,31.9,38.8,21.86,.28,.32,white)
    for(let j=0;j<6;j++)box(x+(j-2.5)*4.23,31.92,36.05,.25,.19,6.22,white)
  }
  windows([121.98,15.09],[38.8,15.09],22.53,7.8,'rail',20,2)
  for (const sign of [-1,1]) {
    const u=center+sign*7.56
    const side=rectangle(u-.45,35.23,u+.45,43.76)
    solid(side)
    box(u,0,39.495,.9,31,8.53,white)
    windows([u+sign*.45,39.5-sign*3.8],[u+sign*.45,39.5+sign*3.8],.13,30.65,'aqua',3,8,-.035)
    for (let i=0;i<3;i++) {
      const a=center+sign*(11.7+i*8.4)
      const z=sign===-1?37.5:35.55
      box(a,0,z,8.35,30.58,1.34,white)
      windows([a-2.86,z+.7],[a+2.86,z+.7],4.21,24.7,'blue',2,6)
      windows([a-2.27,z+.72],[a+2.27,z+.72],.15,4.05,'aqua',2,1)
      for (const edge of [-1,1]) {
        box(a+edge*3.18,0,z+.7,.28,29.64,.53,white)
      }
      box(a,4.1,z+.63,8.06,.47,.79,white)
      box(a,29.13,z+.63,8.34,.29,.8,white)
      for (let k=0;k<18;k++) {
        const end=t=>[a+2.7*Math.cos(t),2.72+1.25*Math.sin(t),z+1.03]
        const p=end(k*Math.PI/18),q=end((k+1)*Math.PI/18)
        face(p,q,[q[0],4.32,p[2]],[p[0],4.32,p[2]],white)
        face(p,q,[q[0],q[1],z+.74],[p[0],p[1],z+.74],shade)
      }
      for(const k of [-1,1]){
        box(a+2.99*k,0,z+.82,.58,4.12,.44,white)
        post(a+2.94*k,.12,z+1.18,.22,3.02,white)
      }
      const gap=a+sign*4.19
      for(let row=0;row<6;row++){
        const y=4.84+row*4.03
        if(row===5) {
          for(let j=0;j<16;j++){
            const t=j*Math.PI/8,f=(j+1)*Math.PI/8
            const point=(r,w)=>[gap+Math.cos(w)*r,y+1.48+Math.sin(w)*r,z+.91]
            face(point(.65,t),point(.65,f),point(.48,f),point(.48,t),'#b3babe')
            face(point(.48,t),point(.48,f),[gap,y+1.48,z+.91],null,'#233c50')
          }
        }else for(const k of [-1,1]){
          box(gap+k*.387,y+.32,z+.84,.67,2.13,.085,'#24465a')
          box(gap+k*.387,y+1.96,z+.93,.68,.062,.16,'#ccd1cf')
          box(gap+k*.387,y+.26,z+.93,.78,.095,.19,white)
        }
      }
      box(a,31.36,z,8.4,.23,1.7,white)
      box(a,30.46,z,.26,1,.28,white)
    }
    const end=center+sign*37.8,front=sign===-1?53.9:35.78
    box(end,0,front-7.55,11.9,31.25,15.1,'#edece4')
    if(sign===-1)windows([44.62,61.55],[44.62,37.15],.12,22.26,'rail',7,6)
    for (let n=0;n<8;n++) {
      const y=n*3.83
      const x=end+sign*(2.30-n*.5)
      box(x,y,front+.06,2.14,3.83,.12,'#598596')
    }
    const q=end+sign*1.85
    face([q-1.35,21,front+.27],[q+1.35,21,front+.27],[q+1.35-sign*3.46,31.24,front+.27],
      [q-1.35-sign*3.46,31.24,front+.27],'#477599','aqua',.25,.75)
    if(sign===1)windows([119.29,35.62],[122.07,35.62],.12,30.33,'grid',1,8)
    // Corners of the two blue wings are deeper than the mapped structural outline.
    solid(rectangle(sign===-1?44.6:83.4,sign===-1?37:35.22,
      sign===-1?67.43:107.97,sign===-1?38.45:36.47))
  }
  box(center,4.44,39.36,14.49,26.54,8.52,'#488696')
  for(let i=-1;i<=1;i++)for(const j of [16.3,21.9,25.93]){
    box(center+i*4.21, j,43.91,.91,.68,.07,'#234757')
    box(center+i*4.21, j+.57,44.03,.98,.105,.25,'#627e8c')
  }
  windows([68.22,43.68],[82.66,43.68],4.51,26.42,'aqua',5,7)
  for (let i=0;i<=10;i++) box(68.18+1.45*i,4.4,43.76,.069,26.64,.156,'#abc7c7')
  for (let i=0;i<=14;i++) box(center,4.4+i*1.904,43.77,14.66,.076,.14,'#92b6b9')
  for (const z of [34.82,43.64]) {
    face([center-6.67,31,z],[center+6.67,31,z],[center,34.56,z],null,'#48879b')
    for (let k=-4;k<=4;k++) {
      const extent=3.53*(1-Math.abs(k)/5)
      box(center+k*1.33,31,z+.06,.068,extent,.15,'#8db0b2')
    }
    for (const sign of [-1,1]) m.beam([center+sign*6.67,31,z],[center,34.61,z],.15,.18,'#a1bdbe')
  }
  for (const sign of [-1,1]) face([center+sign*6.67,31,34.82],[center+sign*6.67,31,43.64],
    [center,34.56,43.64],[center,34.56,34.82],'#799ca6')

  const landing=rectangle(68,35.31,82.9,45.1)
  box(center,0,40.205,14.9,.48,9.79,'#c1bfb4')
  surface(landing,.48)
  steps(center,45.1,14.9,3,.45,.16)
  windows([68.17,35.37],[82.66,35.37],.48,3.93,'aqua',6,1)
  for (let n=-5;n<=5;n++) {
    box(center+n*1.32,.48,35.54,.079,3.83,.124,'#d2d7d6')
    if (n%2===0) box(center+n*1.32,1.37,35.66,.31,.061,.15,'#c9b799')
  }
  box(center,3.54,35.56,14.2,.087,.15,'#d3d8d8')
  box(center,4.24,40.6,14.47,.25,10.6,'#dadbd4')
  box(center,4.4,44.79,13.73,.12,4.09,'#7b9fa2')
  for (let i=-4;i<=4;i++) box(center+i*1.62,4.51,44.8,.071,.079,4.15,'#d2d8d6')
  for (let j=0;j<3;j++) box(center,4.26,46.74-j*1.78,13.84,.28,.15,'#d2d8d6')
  for (const s of [-1,1]) {
    const x=center+s*5.97
    post(x,0,44.42,.167,4.4,'#8f999a')
    solid(rectangle(x-.17,44.25,x+.17,44.59))
  }
  for(let i=0;i<8;i++) box(center-5.7+i*1.63,4.17,40.36,.51,.079,.51,'#fff5d0')
  finish()
}

function laboratory(ctx,place) {
  const m=model(ctx,place.id)
  const {local,solid,slab,sides,box,post,windows,surface,steps,finish}=m
  const p=place.poly.map(local)
  const front=place.id==='labA', middle=place.id==='labB'
  const height=front?12:middle?12.34:23.2
  solid(p)
  slab(p,0,height+.21,wall,roof)
  sides(p,height/4,'rail',4,front?[6]:middle?[1,3,4,6,8,9]:[2,5],4.1)
  if (front) {
    const x=13,z=105
    // The mapped front wall runs obliquely behind the level colonnade.
    for (let i=-4;i<=5;i++) {
      const u=x+i*6.48
      const blue=Math.abs(i)<=1
      box(u,0,z-.79,6.49,12,1.5,wall)
      windows([u-3.18,z],[u+3.18,z],.12,11.71,blue?'blue':'rail',2,3)
      for (const h of blue?[.21,4.14,11.8]:[.25,4,8,11.8]) box(u,h,z+.06,6.49,.3,.69,white)
    }
    box(15.87,12,104.49,65.3,.63,3.67,white)
    box(15.87,12.64,104.49,65.52,.17,3.95,'#eae7dc')
    for(let i=0;i<5;i++) box(15.87,12.87,99.42+i*1.33,64.7,.21,.19,white)
    for(let i=-4;i<=6;i++) {
      const u=x+(i-.5)*6.48
      post(u,0,105.75,.27,12.19,white)
      post(u,0,105.75,.4,.55,'#b9b2aa')
      solid(rectangle(u-.4,105.35,u+.4,106.15))
    }
    solid(rectangle(-16.16,103.4,48.64,105.15))
    windows([x-5.29,105.21],[x+5.29,105.21],1.19,3.02,'aqua',4,1)
    for (const n of [-3,-2,-1,0,1,2,3]) box(x+n*1.61,1.24,105.34,.079,2.97,.13,white)
    box(x,0,106.52,14,1.2,3.05,'#ba9083')
    surface(rectangle(x-7,105,x+7,108.05),1.2)
    steps(x,108.05,14,8,.42,.15,1,'#ac6e58')
    for (const s of [-1,1]) {
      const u=x+s*7.2
      m.beam([u,1.24,108.05],[u,.06,111.4],.42,.31,'#c5c1b7')
      m.beam([u,2.24,108.05],[u,1.06,111.4],.081,.081,'#868e8c')
      for (let n=0;n<=4;n++) post(u,1.22-n*.292,108.05+n*.83,.052,1.03,'#899498')
      solid(rectangle(u-.22,105,u+.22,111.47))
    }
  } else {
    if (middle) {
      // The low front wing sits below the sloping roof. The upper band steps back to the courtyard.
      slab(rectangle(2.8,61.65,43.3,78.92),12.54,10.46,wall,roof)
      windows([2.8,79.04],[43.3,79.04],12.7,10.04,'rail',10,3)
      windows([-25.38,66],[-25.38,72],.08,3.53,'aqua',3,1)
      box(-26.31,3.5,69,2.62,.32,8.17,white)
      box(-26.45,0,69,2.63,.15,8.29,'#bfbeb5')
      surface(rectangle(-27.77,64.85,-25.15,73.14),.15)
      for (let k=0;k<5;k++) box(-25.52,.15,66.28+1.35*k,.11,3.29,.084,white)
      hallRoof(m,false)
    } else {
      windows([4.26,20.41],[-2.26,20.41],.18,3.53,'aqua',3,1)
      box(1,3.57,19.7,8.3,.3,2.99,white)
      box(1,0,19.78,8.3,.17,2.89,'#b3b1ad')
      surface(rectangle(-3.15,18.33,5.15,21.23),.17)
      for (let k=0;k<5;k++) box(-2+1.5*k,.14,20.24,.084,3.44,.13,white)
    }
  }
  finish()
}

// The two curved profiles are mirror images in the official lake panorama.
function hallRoof(m,right) {
  const {face,box,beam,windows,solid}=m
  // Pair the sunshades and piers with the adjoining building's picking group.
  const [cx,cz,width,h]=right?[103.86,74.48,11.74,19.8]:[52.6,72.54,12.3,20.32]
  box(cx,4.44,cz-5.83,width,h-4.44,11.62,'#dfe3e1')
  windows([cx-width*.5,cz],[cx+width*.5,cz],4.98,h-5.19,'rail',3,4)
  for(let k=0;k<4;k++){
    const y=5+k*3.81
    box(cx,y,cz+.48,width+.77,.325,1.64,white)
    for(let j=1;j<=7;j++)box(cx,y+j*.41,cz+.61,width+.36,.088,.31,'#edece3')
  }
  for(const side of [-1,1]){
    const x=cx+side*width*.49
    box(x,0,cz+.26,.35,h+1.24,.62,white)
    solid(rectangle(x-.175,cz-.05,x+.175,cz+.57))
  }
  for(let i=0;i<4;i++)box(cx,h+.22+i*.41,cz+.77,width+1.55,.195,.31,white)
  box(cx,h+1.46,cz+.77,width+2.1,.27,2.41,white)
  const sign=right?-1:1, start=right?182:-20, span=68.2, edge=right?16:13.1
  const f=right?75:81, b=right?60.9:60.3
  const at=t=>start+sign*span*t
  const height=t=>edge+(28.15-edge)*(t<.68?1-Math.pow((.68-t)/.68,1.58):Math.sqrt(1-Math.pow((t-.68)/.32,2)))
  const top=(t,z,dy=0)=>[at(t),height(t)+dy,z]
  const count=64
  for (let i=0;i<count;i++) {
    const t=i/count,q=(i+1)/count
    face(top(t,f),top(q,f),top(q,b),top(t,b),'#e2e3dc')
    face(top(t,f,-.72),top(q,f,-.72),top(q,b,-.72),top(t,b,-.72),shade)
    for(const [z,dir] of [[f,1],[b,-1]]) {
      face(top(t,z),top(q,z),top(q,z,-.72),top(t,z,-.72),white)
      face(top(t,z+.024*dir,-.13),top(q,z+.024*dir,-.13),
        top(q,z+.024*dir,-.22),top(t,z+.024*dir,-.22),'#b6b3a9')
      const base=(t,h)=>[at(t),Math.max(edge,height(t)-h),z-.79*dir]
      if(t<.94)face([at(t),edge,z-.79*dir],[at(q),edge,z-.79*dir],base(q,2.94),base(t,2.94),wall)
      if(t>.056&&q<.88){
        face(base(t,2.94),base(q,2.94),base(q,.81),base(t,.81),'#283844')
        if(i%4===0)beam(base(t,2.94),base(t,.82),.34,.38,white)
        beam(base(t,2.91),base(q,2.91),.184,.21,white)
      }
    }
    if(i%4===1) beam(top(t,b,.04),top(t,f,.04),.1,.1,shade)
  }
  const front=f-.58
  for(let j=1;j<20;j++) {
    const t=j/20,x=at(t),h=height(t)
    if(j%2===0||j>=17)box(x,edge-.17,front,.33,Math.max(.31,h-edge-.31),.4,white)
    if (h-edge>4.4) {
      if (j>10) {
        if(j%2!==0)for (const y of [edge+.82,edge+4.89,edge+8.95]) {
          if (y+2.73>h-2.03) continue
          windows([x-3.16,front],[x+3.16,front],y,2.67,'rail',2,1,.23)
          box(x,y-.14,front+.25,6.41,.17,.45,white)
        }
      } else {
        for (let k=0;k<2;k++) {
          box(x+.97-k*1.39,edge+1.41,front,.49,1.79,.13,'#49687b')
          box(x+.97-k*1.39,edge+1.35,front+.09,.65,.11,.25,white)
        }
      }
    }
  }
  for (const y of [edge,edge+4.1,edge+8.2]) {
    box(at(.691),y,f-.29,span*.311,.37,.81,white)
  }
}

export function buildLandmarks(ctx) {
  for (const place of ctx.places) {
    if (place.id==='gate') westGate(ctx,place)
    else if (place.id==='admin') administration(ctx,place)
    else if (place.id==='teaching') teaching(ctx,place)
    else if (['labA','labB','labC'].includes(place.id)) laboratory(ctx,place)
  }
  if (ctx.places.some(p=>p.id==='labB')) {
    const library=model(ctx,'library')
    hallRoof(library,true)
    library.finish()
  }
}
