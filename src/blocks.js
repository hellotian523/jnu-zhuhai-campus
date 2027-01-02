import {model, rectangle as rect} from './arch-model.js'
import {campusPoint} from './block-data.js'
import {buildLibrary} from './block-library.js'
import {buildGym} from './block-gym.js'
import {rng} from './geo.js'
import dining from '../modeling/dining.json' with {type:'json'}

const ivory = '#f5f2e9', plaster = '#e7e5dc', trim = '#bcc7c2'

function plaque(ctx, m, title, x,y,z, w,h, angle=0) {
  const sign = ctx.label(title,w,h,{color:'#ffdf87',weight:700})
  sign.position.set(x,y,z)
  sign.rotation.y = angle
  m.group.add(sign)
}

function entrance(ctx,m,title,x,z,w,base=.16) {
  m.box(x,0,z+.9,w+2,base,1.84,'#b9aba0')
  m.surface(rect(x-w/2-1,z,x+w/2+1,z+1.82),base)
  m.box(x,base,z+.22,w,3,.35,'#2d535f')
  m.windows([x-w/2,z+.39],[x+w/2,z+.39],base,2.8,'glass',2,1,.016)
  for(let i=-2;i<=2;i++)m.box(x+w*i/4,base,z+.43,.065,2.72,.09,trim)
  m.box(x,base+2.32,z+.43,w,.09,.1,trim)
  for (const a of [-1,1]) m.box(x+a*.18,base+.74,z+.55,.047,.6,.08,'#efd293')
  m.box(x,base+2.85,z+1,w+2,.27,2.32,ivory)
  m.box(x,base+2.79,z+2.11,w+2,.67,.16,'#204958')
  plaque(ctx,m,title,x,base+3.12,z+2.22,Math.min(w,title.length*.57),.49)
  m.solid(rect(x-w/2,z-.18,x+w/2,z+.43))
}

function dormitory(ctx,p) {
  const reverse = p.id==='dorm2' || p.id==='dorm4'
  const rand=rng(44+97*Number(p.id.slice(4)))
  const m = model(ctx,p.id,[p.x,p.z],reverse ? Math.PI : 0)
  const a = p.poly.map(m.local), b = p.holes[0].map(m.local)
  const high = 3.2*p.floors
  for(const wing of [
    [...a.slice(0,4),b[7],b[0]], [...a.slice(3,7),...b.slice(2)],
    [...a.slice(6),b[1],b[2]], [a[9],a[0],b[0],b[1]]
  ]) {
    m.slab(wing,0,high,'#b3d4c4','#c5cbc4')
    m.solid(wing)
  }
  for(let k=0;k<b.length;k++) {
    const start=b[k],end=b[(k+1)%b.length]
    const width=Math.hypot(end[0]-start[0],end[1]-start[1])
    m.windows(end,start,.16,high-.21,'rail',Math.round(width/3.7),p.floors)
  }
  for(const side of [1,-1]) {
    const z = side>0 ? Math.max(a[2][1],a[3][1]) : Math.min(a[6][1],a[7][1])
    const x = (a[3][0]+a[2][0])/2
    const width = a[2][0]-a[3][0], bay = width/13
    const line = d => z+side*d
    m.windows([x-side*width/2,line(.04)],[x+side*width/2,line(.04)],0,high,'office',13,p.floors)
    for(let i=0;i<=13;i++) {
      const xx=x-width/2+bay*i
      m.box(xx,0,line(.72),.2,high+1.25,1.55,ivory)
      m.box(xx,high+1.1,line(-1.8),.19,.2,6.8,ivory)
    }
    for(let k=0;k<p.floors;k++) {
      const y=k*3.2
      m.box(x,y,line(.76),width+.3,.19,1.69,k===2||k===3?'#a1d6bc':ivory)
      for(let j=0;j<=3;j++)m.box(x,y+.37+j*.245,line(1.52),width,.05,.065,'#b3b6b0')
      for(let i=0;i<13;i++) {
        const xx=x-width/2+bay*(i+.5)
        m.box(xx+.92,y+.17,line(1.52),1.59,.99,.17,(k===2||k===3)?'#afd6c6':ivory)
        if((k+i)%3!==0) {
          m.box(xx+1.43,y+1.87,line(.32),.78,.57,.46,'#d4d6cb')
          m.box(xx+1.43,y+1.97,line(.57),.66,.37,.03,'#809496')
        }
        if (rand()>.4) {
          m.box(xx-.58,y+2.61,line(.98),2.25,.035,.04,trim)
          const count=2+Math.floor(rand()*4)
          for(let n=0;n<count;n++){
            const hue=['#b7cada','#2d3748','#dad5c5','#813e49','#7b6551','#f4f3eb','#213548','#667a87'][Math.floor(rand()*8)]
            const x=xx-1.5+n*.374,h=.62+rand()*.58
            m.box(x,y+2.55-h,line(1.02+rand()*.12),.26+rand()*.17,h,.092,hue,(rand()-.5)*.51)
          }
        }
      }
    }
    m.box(x,high-.12,line(.75),width+.5,.85,1.77,ivory)
    m.box(x,high+1.14,line(1.34),width+.7,.22,.56,ivory)
    m.box(x,high+1.14,line(-4.9),width+.7,.22,.56,ivory)
    m.solid(rect(x-width/2,Math.min(z,line(1.6)),x+width/2,Math.max(z,line(1.6))))
    m.box(24.3,0,side*12.45,7.6,high+.64,9.2,'#96c6b7')
  }
  m.windows(a[4],a[5],.2,high-.3,'rail',3,p.floors,-.15)
  m.windows(a[0],a[9],0,high,'rail',4,p.floors)
  const front = (a[4][0]+a[5][0])/2
  for(const sign of [-1,1]) {
    m.box(front-.12,0,1.08+sign*5.51,.88,high+1.26,.58,ivory)
    m.box(front+1.48,0,1.08+sign*11.8,.27,high+.65,10.3,'#84c7ae',-.28*sign)
    for(let k=1;k<=p.floors;k++){
      const y=k*3.2-.06
      m.box(front+1.48,y,1.08+sign*11.8,.315,.081,10.4,'#c1d7cd',-.28*sign)
    }
  }
  m.box(front-.08,high-.16,1.08,2,.82,13.1,ivory)
  m.box(front-.22,high+1.02,1.08,2.8,.28,13.9,ivory)
  m.box(front-.47,.1,1.08,.54,3.06,5.5,'#305562')
  m.windows([front-.74,-1.6],[front-.74,3.76],.15,2.65,'glass',2,1,.016)
  for(const side of [-1,1])m.box(front-.92,.85,1.08+side*.19,.066,.85,.059,'#c5b596')
  for(let k=-2;k<=2;k++)m.box(front-.77,.1,1.08+1.34*k,.09,2.7,.065,trim)
  m.box(front-1.2,3.03,1.08,2.7,.31,7.4,ivory)
  m.box(front-2.45,2.86,1.08,.24,.76,7.5,'#23554d')
  plaque(ctx,m,p.name,front-2.6,3.24,1.08,3.9,.49,-Math.PI/2)
  m.box(front-1.53,0,1.08,3.2,.15,7.5,'#b9b5ad')
  m.surface(rect(front-3.13,-2.67,front,4.83),.15)
  m.solid(rect(front-.77,-1.7,front+.12,3.83))
  m.finish()
}

function fitness(ctx,p) {
  const m = model(ctx,p.id,campusPoint(-237.65,-19),-Math.PI/2)
  const poly = p.poly.map(m.local)
  m.slab(poly,0,4.16,'#e5c584')
  m.solid(poly)
  m.box(0,4.06,-5,39.7,.35,11.31,'#9c7c64')
  for(const side of [-1,1])for(let j=1;j<6;j++){
    const x = side*(j*2.78+1.5)
    m.box(x,1.01,.17,2.35,1.96,.22,'#34576b')
    m.box(x,1,.32,.059,1.95,.08,ivory)
    m.box(x,2.42,.32,2.4,.06,.08,ivory)
    m.box(x,.89,.32,2.52,.12,.41,ivory)
  }
  entrance(ctx,m,'健身房 · 乒乓球室',0,.21,4.1)
  m.finish()
}

function canteen(ctx,p) {
  const m=model(ctx,p.id)
  const poly=p.poly.map(m.local)
  // Two-storey east wing and the blue open gallery on the square side of the clock.
  const {u,v,front,width,steps,run,rise,back,floor}=dining
  const main=[poly[0],[20.9,-211.2],...poly.slice(5,15),
    [u+9,-147.2],[u+9,v+back],[u-9,v+back],[u-9,-148],...poly.slice(18)]
  m.slab(main,0,12.3,plaster,'#c3c7c1')
  m.sides(main,3,'regular',4.1,[12,13,14])
  m.solid(main)
  const upper=rect(20.9,-211.2,51.4,-193.1)
  m.slab(upper,0,8.57,plaster,'#c3c7c1')
  m.sides(upper,2,'regular',4.18,[3])
  m.solid(upper)
  for(const x of [-20.8,17.62]) {
    m.box(x,0,-155.6,6.5,13.9,10.7,ivory)
    m.solid(rect(x-3.25,-160.95,x+3.25,-150.25))
    for(let i=0;i<3;i++) {
      m.box(x,1.23+i*4.1,-150.19,2.77,2.11,.16,'#38566c')
      for(const dx of [-.65,.65])m.box(x+dx,1.23+i*4.1,-150.08,.09,2.11,.1,ivory)
    }
    m.box(x,13.84,-155.6,7.15,.29,11.66,trim)
  }
  const hall=ctx.models.dining
  hall.position.set(u,0,v)
  m.group.add(hall)
  for(const s of [-1,1]){
    m.solid(rect(u+s*1.59,v-.38,u+s*9.03,v+.39))
    m.solid(rect(u+s*1.57,v+.35,u+s*1.7,v+1.28))
    m.solid(rect(u+s*8.81,v+back,u+s*9.04,v+.13))
    m.solid(rect(u+s*1.66,v+back,u+s*8.92,v-3.13))
  }
  m.solid(rect(u-9,v+back-.14,u+9,v+back+.18))
  m.surface(rect(u-9,v+back,u+9,v+1.32),floor)
  for(let i=0;i<steps;i++){
    const z=v+front-i*run
    m.surface(rect(u-width/2,z-run-.001,u+width/2,z),floor+rise*(i+1))
  }
  m.surface(rect(u-width/2,v+back,u+width/2,v+front-steps*run),floor+steps*rise)
  m.box(48.68,0,-196.31,7.8,8.7,7.8,ivory)
  m.solid(rect(44.78,-200.21,52.58,-192.41))
  m.box(56.7,4.22,-206.38,11.4,.37,10.18,'#6190b3')
  m.box(56.7,8.04,-206.38,11.4,.56,10.2,'#5683ab')
  m.windows([51.4,-205.3],[62,-205.3],4.6,3.5,'office',3,1)
  for(let i=0;i<=3;i++)for(const z of [-210.94,-201.64]){
    const x=51.54+3.38*i
    m.box(x,0,z,.44,8.45,.44,'#5683ab')
    m.solid(rect(x-.22,z-.22,x+.22,z+.22))
  }
  m.finish()
}

function center(ctx,p) {
  const m=model(ctx,p.id)
  const poly=p.poly.map(m.local)
  m.slab(poly,0,9.08,'#366571','#c7c8c0')
  m.solid(poly)
  for(let j=0;j<poly.length;j++){
    const a=poly[j],b=poly[(j+1)%poly.length],dx=b[0]-a[0],dz=b[1]-a[1]
    const len=Math.hypot(dx,dz), angle=Math.atan2(dz,dx)
    const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2
    m.windows(a,b,.17,8.14,'aqua',Math.round(len/2.88),2)
    m.box(x,8.29,z,len+.31,1.71,1.32,ivory,angle)
    m.box(x,4.09,z,len+.14,.28,.38,trim,angle)
    m.post(a[0],0,a[1],.18,8.42,trim)
  }
  m.box(77.6,.18,-185.43,5.81,2.86,.79,'#304d5a')
  for(let k=-2;k<=2;k++)m.box(77.6+k*1.41,.18,-184.97,.08,2.77,.09,ivory)
  m.box(77.6,3.16,-185.27,11.2,.21,1.64,trim)
  plaque(ctx,m,'学生活动中心',77.6,4.08,-184.5,8.81,.99)
  m.solid(rect(74.7,-186.4,80.6,-184.98))
  m.box(77.6,0,-184.77,9.1,.17,2.35,'#c3b4a4')
  m.surface(rect(73.05,-185.95,82.15,-183.59),.17)
  m.finish()
}

export function buildBlocks(ctx) {
  for(const p of ctx.places) {
    if (p.id.startsWith('dorm')) dormitory(ctx,p)
    else if (p.id==='library') buildLibrary(ctx,p)
    else if (p.id==='gym') buildGym(ctx,p)
    else if (p.id==='fitness') fitness(ctx,p)
    else if (p.id==='canteen') canteen(ctx,p)
    else if (p.id==='center') center(ctx,p)
  }
}
