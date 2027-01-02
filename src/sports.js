import * as T from 'three'
import {model,rectangle} from './arch-model.js'
import {xy,uv,rect,yaw,clamp} from './geo.js'
import {canvasTexture,grain,plane} from './art.js'

const chalk='#faf7e6',teal='#50836d',red='#c95b52',blue='#287475'
const basketballRise=1.0
function groundY(ctx,u,v) {
  if(typeof ctx.groundHeightAt!=='function')return 0
  const y=ctx.groundHeightAt(...xy(u,v))
  if(!Number.isFinite(y))throw new Error(`Invalid ground height at ${u}, ${v}`)
  return y
}
function sportingSurface(ctx,id,u,v,w,d,style,angle=0,surfaceY=null) {
  const [x,z]=xy(u,v)
  if(surfaceY!==null)ctx.surface(rect(x,z,w,d,yaw+angle),surfaceY)
  if(typeof document==='undefined')return
  const sx=w>=80?1024:512,sy=d>=120?2048:512
  const map=canvasTexture(sx,sy,(c,width,height)=>{
    c.scale(width/w,height/d);c.translate(w/2,d/2)
    c.fillStyle=teal;c.fillRect(-w/2,-d/2,w,d)
    c.strokeStyle=chalk;c.lineWidth=.11
    function circle(x,z,r,start=0,end=Math.PI*2) {
      c.beginPath();c.arc(x,z,r,start,end);c.stroke()
    }
    function line(x1,z1,x2,z2){
      c.beginPath();c.moveTo(x1,z1);c.lineTo(x2,z2);c.stroke()
    }
    if(style==='track'){
      c.fillStyle='#8d9f68';c.fillRect(-w/2,-d/2,w,d)
      for(const r of [45.7,36.4]){
        c.fillStyle=r>40?'#bc493a':'#8c985f';c.beginPath()
        c.roundRect(-r,-r-42,r*2,84+2*r,r);c.fill()
      }
      c.fillStyle='#bc493a';c.fillRect(-45.7,-70,9.3,138)
      c.lineWidth=.085
      for(let i=0;i<=8;i++){
        const r=36.4+i*1.16
        c.beginPath();c.roundRect(-r,-r-42,r*2,84+2*r,r);c.stroke()
        line(-r,-70,-r,68)
        if(i<8){
          c.fillStyle=chalk;c.font='bold .87px sans-serif'
          c.fillText(String(i+1),-r-.8,41.3)
          line(-r,42,-r-1.16,42)
          const a=Math.PI*i*1.16/r
          line(Math.cos(a)*r,42+Math.sin(a)*r,Math.cos(a)*(r+1.16),42+Math.sin(a)*(r+1.16))
        }
      }
      line(-45.7,-58,-36.4,-58)
      c.fillStyle='#85945f';c.fillRect(-33,-52,66,104)
      c.lineWidth=.11
      c.strokeRect(-33,-52,66,104);circle(0,0,9.15);line(-33,0,33,0)
      for(const direction of [-1,1]){
        c.save();c.scale(1,direction)
        c.strokeRect(-20,35.5,40,16.5);c.strokeRect(-9.1,46.5,18.2,5.5)
        const arc=Math.asin(5.5/9.15)
        circle(0,41,9.15,Math.PI+arc,Math.PI*2-arc);circle(0,41,.22)
        circle(-33,52,1,Math.PI*1.5,Math.PI*2);circle(33,52,1,Math.PI,Math.PI*1.5)
        c.restore()
      }
    }else if(style==='basket'){
      c.fillStyle=red;c.fillRect(-w/2,-d/2,w,d)
      c.fillStyle=teal;c.fillRect(-7.5,-14,15,28)
      c.fillStyle=red;circle(0,0,1.8);c.fill()
      c.strokeRect(-7.5,-14,15,28);line(-7.5,0,7.5,0)
      for(const direction of [-1,1]){
        c.save();c.scale(1,direction)
        c.fillStyle=red;c.fillRect(-2.45,8.2,4.9,5.8)
        c.strokeRect(-2.45,8.2,4.9,5.8);circle(0,8.2,1.8)
        const arc=Math.acos(6.6/6.75),corner=12.425-6.75*Math.sin(arc)
        circle(0,12.425,6.75,Math.PI+arc,Math.PI*2-arc)
        for(const sign of [-1,1])line(sign*6.6,corner,sign*6.6,14)
        c.restore()
      }
    }else if(style==='pool'){
      c.fillStyle='#b7c8c0';c.fillRect(-20.5,-32,41,64)
      c.fillStyle='#399bb9';c.fillRect(-12.5,-25,25,50)
      for(let i=-3.5;i<=3.5;i++){
        c.strokeStyle='#226888';c.lineWidth=.25
        line(3.125*i,-23,3.125*i,23)
        for(const z of [-23,23])line(3.125*i-.53,z,3.125*i+.53,z)
      }
      c.strokeStyle='#f4fff8';c.lineWidth=.1;c.strokeRect(-12.5,-25,25,50)
      for(let i=0;i<500;i++){
        c.strokeStyle='rgba(241,255,254,.17)';c.lineWidth=.042
        line(12*Math.sin(i*45),-24.6+i*.098,12.4*Math.sin(i*45)+.11,-24.3+i*.098)
      }
    }else if(style==='tennis'){
      c.fillStyle='#407f92';c.fillRect(-5.5,-11.89,11,23.78)
      c.strokeRect(-5.5,-11.89,11,23.78)
      c.strokeRect(-4.11,-11.89,8.22,23.78)
      c.strokeRect(-4.11,-6.4,8.22,12.8);line(0,-6.4,0,6.4)
    }else{
      c.fillStyle='#cd885d';c.fillRect(-4.5,-9,9,18);c.strokeRect(-4.5,-9,9,18)
      for(const row of [-3,0,3])line(-4.5,row,4.5,row)
    }
    grain(c,width,height,13,15)
  })
  const mesh=plane(ctx.scene,map,x,z,w,d,surfaceY===null?.024:surfaceY+.024,yaw+angle,id)
  mesh.material.polygonOffset=true
  mesh.material.polygonOffsetFactor=-1
}
function accessRamp(ctx,u0,u1,v,width=4.2) {
  const points=[[u0,v-width/2],[u1,v-width/2],[u1,v+width/2],[u0,v+width/2]].map(([u,w])=>xy(u,w))
  const start=groundY(ctx,u0,v),end=groundY(ctx,u1,v)+basketballRise
  const level=(x,z)=>start+(end-start)*clamp((uv(x,z)[0]-u0)/(u1-u0),0,1)
  ctx.surface(points,level)
  const ramp=model(ctx,'basketball')
  const edge=(u,y,sign)=>[u,y+.035,v+sign*width/2]
  ramp.face(edge(u0,start,-1),edge(u0,start,1),edge(u1,end,1),edge(u1,end,-1),'#b7ae9d')
  for(const side of [-1,1]){
    ramp.face(edge(u0,start,side),edge(u1,end,side),edge(u1,-.06,side),edge(u0,-.06,side),'#918b80')
    ramp.beam(edge(u0,start+.045,side),edge(u1,end+.045,side),.1,.105,'#ded8c9')
    ramp.solid(rect((u0+u1)/2,v+side*width/2,Math.abs(u1-u0),.105))
  }
  ramp.group.name='Inferred_Basketball_Access_Ramp'
  ramp.finish()
}
function net(m,x,z,w,h,depth,angle=0){
  const c=Math.cos(angle),s=Math.sin(angle)
  for(let i=0;i<=w*3;i++){
    const dx=i/3-w/2
    m.box(x+c*dx,h-depth,z+s*dx,.015,depth,.015,'#bac9c2')
  }
  for(let i=0;i<=depth*4;i++)m.box(x,h-i/4,z,w,.019,.018,'#bccbc4',angle)
  m.box(x,h,z,w,.07,.034,chalk,angle)
  for(const sign of [-1,1]){
    m.post(x+sign*w/2*c,0,z+sign*w/2*s,.075,h+.14,blue)
  }
  m.solid(rect(x,z,w,.06,angle))
}
function football(ctx) {
  const m=model(ctx,'track',xy(-184.6,21.4))
  const trackBase=groundY(ctx,-184.6,21.4)
  m.group.position.y=trackBase
  sportingSurface(ctx,'track',-184.6,21.4,94,178,'track',0,trackBase)
  // User field check: the sports zone has tall floodlight columns around the
  // track. Keep them outside the running lanes and separate from the goalposts.
  for (const [x,z] of [[-53,-79],[-53,79],[49,-79],[49,79],[-20,-84],[20,-84],[-20,84],[20,84]]) {
    m.post(x,0,z,.14,13.2,'#86989a')
    m.box(x,13.2,z,.62,.12,.22,'#d9d2b7')
    m.box(x,13.03,z,.34,.08,.58,'#b7c1bd')
    m.solid(rect(x,z,.28,.28))
  }
  function goal(x,z,width,height,depth,angle=0){
    const c=Math.cos(angle),s=Math.sin(angle)
    const point=(side,y,back=0)=>[x+side*c+back*s,y,z+side*s-back*c]
    const half=width/2
    for(const side of [-half,half]){
      m.post(...point(side,0),.072,height,chalk)
      m.beam(point(side,height),point(side,.04,-depth),.062,.062,chalk)
      const [px,,pz]=point(side,0,-depth/2)
      m.solid(rect(px,pz,.16,depth,angle))
    }
    m.beam(point(-half,height),point(half,height),.065,.065,chalk)
    for(let i=0;i<=Math.round(width*4);i++){
      const side=width*i/Math.round(width*4)-half
      m.beam(point(side,height-.02),point(side,.05,-depth),.018,.018,chalk)
    }
    for(let i=1;i<Math.round(depth*6);i++){
      const back=-depth*i/Math.round(depth*6)
      const y=.05+(height-.07)*(1+back/depth)
      m.beam(point(-half,y,back),point(half,y,back),.018,.018,chalk)
    }
  }
  for(const sign of [-1,1]){
    goal(0,sign*52,7.32,2.44,1.68,sign<0?Math.PI:0)
    // B17 shows two opposing small-sided pairs along the touchlines.
    for(const z of [-26,26])goal(sign*33,z,3.66,1.83,1.2,-sign*Math.PI/2)
  }
  for(const z of [-8,44]){
    const rail=-47.55 // Keep the mapped footway clear between the stands and track.
    for(let i=-10;i<=10;i++)m.post(rail,0,z+1.1*i,.035,1.04,'#929e9f')
    for(const y of [.23,.52,.81,1.03])m.box(rail,y,z,.054,.045,22,'#b6bfc0')
    m.solid(rect(rail,z,.09,22))
  }
  for(let i=0;i<7;i++){
    const x=-53.2-i*.94
    m.box(x,0,18,.94,.245*(i+1),75,'#b5b5a9')
    m.surface(rect(x,18,.94,75),.245*(i+1))
    for(let j=-3;j<=3;j++)m.box(x,.245*(i+1),18+j*10.46,.57,.061,8.55,i%3===1?'#7c9eb4':'#c0c5b8')
  }
  m.finish()
}
function basketball(ctx) {
  const courts=[...Array.from({length:9},(_,i)=>[-108.35+i%3*19.65,51.1+Math.floor(i/3)*33.1]),[-237,-121],[-217,-121]]
  if(courts.length!==11)throw new Error(`Expected 11 outdoor courts, got ${courts.length}`)
  // The mapped footway reaches the west side of the main court block. The
  // continuous 1 m access ramp is inferred from that line and the user's
  // confirmed level difference. The west pair uses the existing service path.
  accessRamp(ctx,-141.5,-117.8,88.7,5.6)
  accessRamp(ctx,-187,-208,-121)
  const base=model(ctx,'basketball')
  base.box(-88.7,-.04,84.2,59,1.04,99.35,'#aba798')
  base.box(-227,-.04,-121,39.7,1.04,33.15,'#aba798')
  // Scene estimate at the south approach in M01. No surveyed step count.
  base.steps(-89.3,133.875,4.4,6,.36,basketballRise/6)
  base.finish()
  for(const [u,v] of courts){
    const m=model(ctx,'basketball')
    const courtBase=groundY(ctx,u,v)+basketballRise
    m.group.position.y=courtBase
    sportingSurface(ctx,'basketball',u,v,19.7,33.15,'basket',0,courtBase)
    for(const dir of [-1,1]){
      m.box(u,0,v+dir*14.76,.27,3.27,.22,blue)
      m.box(u,0,v+dir*14.76,.46,1.46,.4,'#457580')
      m.box(u,3.17,v+dir*13.82,.205,.14,2.16,blue)
      m.beam([u,2.13,v+dir*14.76],[u,3.2,v+dir*13.04],.14,.14,blue)
      m.box(u,2.95,v+dir*12.83,1.87,1.11,.093,'#c7dfdb')
      for(const h of [3.1,3.56])m.box(u,h,v+dir*12.77,.67,.044,.022,red)
      for(const sign of [-1,1])m.box(u+.31*sign,3.1,v+dir*12.77,.035,.45,.022,red)
      for(let i=0;i<10;i++){
        const a=2*Math.PI*i/10,b=2*Math.PI*(i+1)/10
        m.beam([u+.225*Math.cos(a),3.05,v+dir*12.5+.225*Math.sin(a)],[u+.225*Math.cos(b),3.05,v+dir*12.5+.225*Math.sin(b)],.041,.041,'#bb5029')
      }
      for(let i=0;i<10;i++){
        const a=2*Math.PI*i/10,b=2*Math.PI*(i+1)/10
        const upper=[u+.215*Math.cos(a),3.03,v+dir*12.5+.215*Math.sin(a)]
        const lower=[u+.12*Math.cos(a),2.62,v+dir*12.5+.12*Math.sin(a)]
        m.beam(upper,lower,.014,.014,'#f4f1e8')
        for(const t of [.34,.67]){
          const radius=.215*(1-t)+.12*t,y=3.03-.41*t
          m.beam([u+radius*Math.cos(a),y,v+dir*12.5+radius*Math.sin(a)],[u+radius*Math.cos(b),y,v+dir*12.5+radius*Math.sin(b)],.012,.012,'#f4f1e8')
        }
      }
      m.solid(rect(u,v+dir*14.76,.49,.46))
    }
    m.finish()
  }
  // The west pair is separated by only 0.3 m. This narrow raised connector
  // preserves walkable continuity between the two court surfaces.
  const connector=model(ctx,'basketball')
  const connectorY=groundY(ctx,-227,-121)+basketballRise
  connector.group.position.y=connectorY
  connector.box(-227,0,-121,.8,.06,33.15,'#b9b5aa')
  connector.surface(rect(-227,-121,.8,33.15),connectorY)
  connector.finish()
  // Four shared columns light the main 3×3 court block. The two west courts
  // remain on their own perimeter so the poles do not occupy court surfaces.
  for (const [x,z] of [[-117,35],[-60.4,35],[-117,124],[-60.4,124]]) {
    const m=model(ctx,'basketball')
    m.group.position.y=groundY(ctx,x,z)+basketballRise
    m.post(x,0,z,.12,9,'#86989a')
    const dir=x< -90?1:-1
    m.beam([x,8.8,z],[x+dir*.92,8.8,z],.09,.09,'#4e5555')
    m.box(x+dir*.94,8.8,z,.42,.11,.18,'#d9d2b7')
    m.box(x+dir*.94,8.66,z,.24,.065,.4,'#b7c1bd')
    m.solid(rect(x,z,.24,.24))
    m.finish()
  }
}
function pool(ctx) {
  const m=model(ctx,'pool',xy(-71,-20))
  sportingSurface(ctx,'pool',-71,-20,41,64,'pool')
  for(const sign of [-1,1]){
    m.box(12.63*sign,0,0,.27,.14,50.5,chalk)
    m.box(0,0,25.12*sign,25.2,.14,.25,chalk)
  }
  for(let i=-4;i<=4;i++){
    const u=i*3.125
    for(let j=-25;j<25;j++)m.box(u,.04,j+.5,.1,.084,1,j%2===0?'#dd6552':chalk)
    if(i===4)continue
    m.box(u+1.56,0,-25.67,.63,.43,.53,'#efeddb')
    m.box(u+1.56,.41,-25.67,.68,.054,.58,'#335e86')
    m.solid(rect(u+1.56,-25.67,.68,.58))
  }
  const locker=rectangle(-38,-46,17,-33)
  m.slab(locker,0,3.8,'#dddbc6','#a4aeab');m.solid(locker)
  m.windows([-37,-33],[16,-33],1.54,1.67,'regular',13,1)
  m.box(-10,.02,-32.83,4,2.68,.3,'#345761')
  const sign=ctx.label('更衣室',2.7,.52,{color:'#f8edd6'})
  sign.position.set(-10,2.2,-32.64);m.group.add(sign)
  m.finish()
}
export function buildSports(ctx){
  basketball(ctx); football(ctx); pool(ctx)
  const t=model(ctx,'tennis'),v=model(ctx,'volleyball')
  for(let i=0;i<3;i++){
    const x=-130+i*20,z=-33+i*19.25
    sportingSurface(ctx,'tennis',x,-95,19.92,37.24,'tennis')
    net(t,x,-95,12.7,1.02,1.02)
    sportingSurface(ctx,'tennis',-110.6,z,19.25,36.8,'tennis',Math.PI/2)
    net(t,-110.6,z,12.7,1.02,1.02,Math.PI/2)
  }
  for(const [x,z,w,a] of [[-110,-114,59,0],[-140,-95,37,Math.PI/2],[-80,-95,37,Math.PI/2],[-129,-14,57,Math.PI/2],[-110,-42.7,37,0],[-110,15,37,0]]){
    const d=Math.ceil(w/5)
    for(let i=0;i<=d;i++)t.post(x+(i/d-.5)*w*Math.cos(a),0,z+(i/d-.5)*w*Math.sin(a),.055,3.45,'#426055')
    for(let i=0;i<10;i++)t.box(x,.31+i*.34,z,w,.024,.025,'#668675',a)
    t.solid(rect(x,z,w,.12,a))
  }
  t.finish()
  for(let i=0;i<4;i++){
    const x=-228+i*23.35
    sportingSurface(ctx,'volleyball',x,-90,23.35,25.77,'volley')
    net(v,x,-90,10.2,2.43,1)
  }
  v.finish()
}
