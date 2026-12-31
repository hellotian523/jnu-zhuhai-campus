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
  slab(core,0,30.75,white,roof)
  sides(core,8,'rail',3.82,[2,3,4,5],4.1)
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
      windows([a-3.06,z+.7],[a+3.06,z+.7],4.64,24.21,'blue',2,6)
      windows([a-2.27,z+.72],[a+2.27,z+.72],.15,3.57,'aqua',2,1)
      for (const edge of [-1,1]) {
        box(a+edge*3.18,0,z+.7,.28,29.64,.53,white)
      }
      box(a,4.1,z+.63,8.06,.47,.79,white)
      box(a,29.13,z+.63,8.34,.29,.8,white)
      for (let k=0;k<10;k++) {
        const q=(k-4.5)*.72
        const y=3.22+.89*Math.sqrt(1-(q/3.7)**2)
        box(a+q,y,z+.8,.75,4.3-y,.43,white)
      }
      box(a,31.36,z,8.4,.23,1.7,white)
      box(a,30.46,z,.26,1,.28,white)
    }
    const end=center+sign*34.15, depth=sign===-1?24.4:19.7
    box(end,0,sign===-1?49:25.57,10,31.25,depth,'#edece4')
    if (sign===-1) {
      windows([36.74,61.24],[46.15,61.24],.12,30.32,'rail',3,8)
      windows([46.53,61.1],[46.53,37.25],.12,30.26,'rail',7,8)
      solid(rectangle(44.44,37,46.62,61.45))
    }
    for (let n=0;n<8;n++) {
      const y=n*3.83
      const x=end+sign*(2.30-n*.5)
      box(x,y,sign===-1?61.42:35.55,2.14,3.83,.12,'#598596')
    }
    if (sign===1) windows([114.58,35.62],[122.07,35.62],.12,30.33,'grid',2,8)
    // Corners of the two blue wings are deeper than the mapped structural outline.
    solid(rectangle(sign===-1?44.6:83.4,sign===-1?37:35.22,
      sign===-1?67.43:107.97,sign===-1?38.45:36.47))
  }
  box(center,4.44,39.36,14.49,26.54,8.52,'#488696')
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
  const height=front?12:24
  solid(p)
  slab(p,0,height+.21,wall,roof)
  sides(p,height/4,'rail',4,front?[6]:middle?[1,3,4,6,8,9]:[2,5],4.1)
  if (front) {
    const x=13,z=104.84
    for (let i=-4;i<=4;i++) {
      const u=x+i*6.48
      const blue=Math.abs(i)<=1
      windows([u-3.18,z],[u+3.18,z],.12,11.71,blue?'blue':'rail',2,3)
      for (const h of blue?[.21,4.14,11.8]:[.25,4,8,11.8]) box(u,h,z+.06,6.49,.3,.39,white)
    }
    box(15.87,12,104.49,65.3,.63,3.67,white)
    box(15.87,12.64,104.49,65.52,.17,3.95,'#eae7dc')
    for(let i=0;i<5;i++) box(15.87,12.87,99.42+i*1.33,64.7,.21,.19,white)
    for(let i=-4;i<=5;i++) {
      const u=x+(i-.5)*6.48
      post(u,0,105.75,.27,12.19,white)
      post(u,0,105.75,.4,.55,'#b9b2aa')
      solid(rectangle(u-.4,105.35,u+.4,106.15))
    }
    solid(rectangle(-16,103.4,47.95,104.98))
    windows([x-5.29,105.06],[x+5.29,105.06],1.19,3.02,'aqua',4,1)
    for (const n of [-3,-2,-1,0,1,2,3]) box(x+n*1.61,1.24,105.2,.079,2.97,.13,white)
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
  const {face,box,beam,windows}=m
  const sign=right?-1:1, start=right?182:-20, span=68.2, edge=right?16:13.1
  const f=right?75:81, b=right?60.9:60.3
  const at=t=>start+sign*span*t
  const height=t=>edge+(30.35-edge)*(t<.68?1-Math.pow((.68-t)/.68,1.58):Math.sqrt(1-Math.pow((t-.68)/.32,2)))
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
      face([at(t),edge,z-.69*dir],[at(q),edge,z-.69*dir],
        top(q,z-.69*dir,-.67),top(t,z-.69*dir,-.67),wall)
    }
    if(i%4===1) beam(top(t,b,.04),top(t,f,.04),.1,.1,shade)
  }
  const front=f-.58
  for(let j=1;j<20;j++) {
    const t=j/20,x=at(t),h=height(t)
    box(x,edge-.17,front,.33,Math.max(.31,h-edge-.31),.4,white)
    if (h-edge>4.4) {
      if (j>11) {
        for (const y of [edge+1.22,edge+5.29,edge+9.35]) {
          if (y+2.3>h-.74) continue
          windows([x-1.48,front],[x+1.48,front],y,2.08,'rail',1,1,.23)
        }
      } else {
        for (let k=0;k<2;k++) box(x+.97-k*1.39,edge+1.41,front,.49,1.79,.13,'#49687b')
      }
      const y=h-2.73
      const y2=height(t+.021)
      if(y2-edge>3) box(x,y,front,2.51,1.38,.13,'#344b57')
    }
  }
  for (const y of [edge,edge+4.1,edge+8.2]) {
    box(at(.703),y,f-.29,span*.279,.37,.81,white)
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
