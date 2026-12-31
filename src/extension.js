import * as THREE from 'three'
import {model, rectangle} from './arch-model.js'

const stone='#eeede6', frame='#c1cfd1', slate='#303f4f', glass='#4f819a'

// Orient the local +Z axis along the last metres of the approach to each door.
function atDoor(ctx,place,outline) {
  const door=new THREE.Vector2(...place.entry)
  let distance=Infinity, center
  outline.forEach(([x,z],i)=>{
    const a=new THREE.Vector2(x,z), b=new THREE.Vector2(...outline[(i+1)%outline.length])
    const edge=b.sub(a)
    const t=THREE.MathUtils.clamp(door.clone().sub(a).dot(edge)/edge.lengthSq(),0,1)
    const foot=a.addScaledVector(edge,t)
    if (foot.distanceTo(door)<distance) {center=foot;distance=foot.distanceTo(door)}
  })
  return model(ctx,place.id,center.toArray(),Math.atan2(center.x-door.x,door.y-center.y)-18.85*Math.PI/180)
}

function shell(m,outline,h,floors,kind) {
  const poly=outline.map(m.local)
  if (!THREE.ShapeUtils.isClockWise(poly.map(p=>new THREE.Vector2(...p)))) poly.reverse()
  const tower=kind==='industry'||kind==='research'
  const low=kind==='hotelWing'
  const blue=kind==='hotel'||low
  const kids=kind==='school'||kind==='nursery'
  const dy=h/floors
  m.solid(poly)
  m.slab(poly,0,h,blue?slate:stone,'#bac2bf')
  for(let i=0;i<poly.length;i++) {
    const a=poly[i],b=poly[(i+1)%poly.length]
    const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz)
    if(length<1) continue
    const rad=Math.atan2(dz,dx), n=Math.max(1,Math.round(length/(tower?3.3:4.2)))
    function box(t,y,d,w,height,depth,color) {
      m.box(a[0]+dx*t-dz*d/length,y,a[1]+dz*t+dx*d/length,w,height,depth,color,rad)
    }
    const style=blue?'blue':tower||kind==='conference'?'aqua':kids?'rail':'office'
    if(length>2.4) m.windows(a,b,.18,h-.2,style,n,floors)
    box(.5,0,.025,length,.24,.25,slate)
    for(let j=1;j<=floors;j++) {
      const y=j*dy
      box(.5,y-.2,.115,length+.18,.22,.35,blue?frame:stone)
      if(kids||tower||blue) box(.5,y-.38,.08,length,.17,.21,kids?'#859493':slate)
      if(kind==='research'||blue) box(.5,y-.7,.1,length,.31,.37,blue?'#6585a1':frame)
      if(kids) {
        box(.5,y-.13,.34,length,.13,.74,stone)
        box(.5,y-dy+1.03,.18,length,.09,.19,kind==='nursery'?'#c58f58':'#697983')
      }
    }
    if(tower||low) {
      const base=low?h:dy*2
      box(.5,base-.54,.2,length+.6,.48,.7,frame)
      for(let k=0;k<=n*2;k++) box(k/(n*2),.13,.18,.1,base-.55,.39,low?'#8ea2b0':frame)
      if(low) for(let y=4.8;y<h;y+=.68) box(.5,y,.22,length,.085,.37,'#9aaebf')
    }
    const vertical=kind==='industry'||kind==='research'&&Math.abs(dx)<Math.abs(dz)
    const count=vertical?n*2:n
    for(let j=0;j<=count;j++) {
      if(!vertical && j>0 && j<count && (blue||j%2)) continue
      const y=tower?2*dy:0
      box(j/count,y,.18,vertical?.17:.31,h-y,.36,blue?frame:stone)
    }
    box(.5,h,.02,length+.26,.44,.3,stone)
    if(tower) {
      box(.5,h+2.2,-.14,length,.18,.45,frame)
      for(let k=0;k<=n;k++) box(k/n,h,-.14,.2,2.2,.26,stone)
      if (length>26) {
        const t=i%2?.23:.73
        box(t,dy*2,.35,length*.34,.5,.75,'#67914a')
        if(kind==='research') box(t,dy*8,.28,length*.29,.47,.64,'#809b59')
      }
    }
  }
}

function portal(ctx,m,place,park) {
  const hotel=place.id==='hotel', school=place.id==='school'
  const w=hotel?13:park||school?10:7
  const lift=park?.6:.15, top=school?6.8:hotel?5.5:4.35
  const col=park||place.id==='biomed'?slate:school?'#ba916c':stone
  const door=park?6:4.4
  m.box(0,0,.16,w,top,.21,slate)
  m.box(0,lift,.3,door,top-lift-.66,.1,glass)
  for(let i=-2;i<=2;i++) m.box(i*door/4,lift,.39,.065,top-lift-.66,.08,frame)
  for(const side of [-1,1]) {
    m.box(side*(w/2-.4),0,.34,.78,top,.55,col)
    m.box(side*.21,lift+.86,.48,.055,.59,.12,'#dac48f')
  }
  m.box(0,lift+2.75,.4,door,.11,.12,frame)
  m.box(0,top,.9,w+.6,.22,2.3,park||place.id==='biomed'?glass:col)
  for(let i=-3;i<=3;i++) m.box(i*w/6,top+.13,.97,.085,.16,2.1,slate)
  if(school) {
    for(let k=0;k<13;k++) m.box(-4.75+k*.145,0,.51,.1,top,.32,'#c9a37d')
    ;[...'暨大未来小学'].forEach((ch,i)=>{
      const glyph=ctx.label(ch,.6,.67,{color:'#fffdf3'})
      glyph.position.set(-3.9,top-1-i*.72,.705)
      m.group.add(glyph)
    })
  } else {
    const name=hotel?'珠海暨南大学希尔顿花园酒店':park?'暨南大学科技园':place.name
    const label=ctx.label(name,Math.min(w-.95,name.length*.72),.65)
    label.position.set(0,top-.38,.48)
    m.group.add(label)
  }
  m.box(0,0,1.24,w+.44,lift,2.52,'#b4b7b5')
  m.surface(rectangle(-w/2-.22,0,w/2+.22,2.5),lift)
  if(park) m.steps(0,2.5,w+.44,3,.38,.15,1,'#b7b9b7')
}

export function buildExtension(ctx) {
  const feature=id=>ctx.features.find(f=>f.id===id).points
  for(const place of ctx.places) {
    const {id,poly,height}=place
    const industry=id.startsWith('industry'),research=id.startsWith('research')
    const kind=industry?'industry':research?'research':id
    const floors={industry:15,research:20,biomed:5,hotel:12,gallery:2,conference:3,science:5,school:5,nursery:3}[kind]
    const wing=id==='hotel'?feature('w954223726'):null
    const m=atDoor(ctx,place,wing||poly)
    shell(m,poly,height,floors,kind)
    if(wing) shell(m,wing,13.5,3,'hotelWing')
    if(id==='science') shell(m,feature('w954223728'),13.5,3,'science')
    portal(ctx,m,place,industry||research)
    m.finish()
  }
}
