import * as T from 'three'
import {model,rectangle} from './arch-model.js'
import {xy,rect,yaw} from './geo.js'
import {canvasTexture,grain,plane} from './art.js'

const chalk='#faf7e6',teal='#327760',red='#ba5f4b',blue='#376a83'
function sportingSurface(ctx,id,u,v,w,d,style,angle=0) {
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
      c.fillStyle='#78a159';c.fillRect(-w/2,-d/2,w,d)
      for(const r of [45.7,36.4]){
        c.fillStyle=r>40?red:'#4e8750';c.beginPath()
        c.roundRect(-r,-r-42,r*2,84+2*r,r);c.fill()
      }
      c.lineWidth=.137
      for(let i=0;i<=8;i++){
        const r=36.4+i*1.16
        c.beginPath();c.roundRect(-r,-r-42,r*2,84+2*r,r);c.stroke()
        if(i<8){
          c.fillStyle=chalk;c.font='bold .87px sans-serif'
          c.fillText(String(i+1),-r-.8,41.3)
          line(-r,42,-r-1.16,42)
          const a=Math.PI*i*1.16/r
          line(Math.cos(a)*r,42+Math.sin(a)*r,Math.cos(a)*(r+1.16),42+Math.sin(a)*(r+1.16))
        }
      }
      c.fillStyle='#568c51';c.fillRect(-33,-52,66,104)
      for(let i=0;i<12;i+=2){c.fillStyle='#619552';c.fillRect(-33,-52+104*i/12,66,104/12)}
      c.lineWidth=.21
      c.strokeRect(-33,-52,66,104);circle(0,0,9.15);line(-33,0,33,0)
      for(const direction of [-1,1]){
        c.save();c.scale(1,direction)
        c.strokeRect(-20,35.5,40,16.5);c.strokeRect(-9.1,46.5,18.2,5.5)
        circle(0,41,9.15,Math.PI*1.21,Math.PI*1.79);circle(0,41,.28)
        c.restore()
      }
    }else if(style==='basket'){
      c.fillStyle=red;c.fillRect(-7.5,-14,15,28)
      c.strokeRect(-7.5,-14,15,28);line(-7.5,0,7.5,0);circle(0,0,1.8)
      for(const direction of [-1,1]){
        c.save();c.scale(1,direction)
        c.fillStyle='#538f76';c.fillRect(-2.45,8.2,4.9,5.8)
        c.strokeRect(-2.45,8.2,4.9,5.8);circle(0,8.2,1.8)
        circle(0,12.4,6.6,Math.PI,Math.PI*2)
        for(const sign of [-1,1])line(sign*6.6,12.4,sign*6.6,14)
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
  const mesh=plane(ctx.scene,map,...xy(u,v),w,d,.024,yaw+angle,id)
  mesh.material.polygonOffset=true
  mesh.material.polygonOffsetFactor=-1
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
  sportingSurface(ctx,'track',-184.6,21.4,94,178,'track')
  // User field check: the sports zone has tall floodlight columns around the
  // track. Keep them outside the running lanes and separate from the goalposts.
  for (const [x,z] of [[-49,-79],[-49,79],[49,-79],[49,79],[-20,-84],[20,-84],[-20,84],[20,84]]) {
    m.post(x,0,z,.14,13.2,'#86989a')
    m.box(x,13.2,z,.62,.12,.22,'#d9d2b7')
    m.box(x,13.03,z,.34,.08,.58,'#b7c1bd')
    m.solid(rect(x,z,.28,.28))
  }
  for(const sign of [-1,1]){
    for(const s of [-1,1]){
      m.post(s*3.66,0,sign*52,.072,2.44,chalk)
      m.beam([s*3.66,2.44,sign*52],[s*3.66,.04,sign*53.75],.062,.062,chalk)
      m.solid(rect(s*3.66,sign*52.86,.16,1.8))
    }
    m.box(0,2.4,sign*52,7.44,.13,.13,chalk)
    for(let k=-16;k<=16;k++)m.beam([k*.222,2.42,sign*52],[k*.222,.05,sign*53.68],.018,.017,chalk)
    for(let k=1;k<12;k++)m.box(0,2.44-.2*k,sign*(52+.14*k),7.32,.019,.02,chalk)
    m.solid(rect(0,sign*53.55,7.32,.25))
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
  const m=model(ctx,'basketball')
  for(const [u,v] of [...Array.from({length:9},(_,i)=>[-108.35+i%3*19.65,51.1+Math.floor(i/3)*33.1]),[-237,-121],[-217,-121]]){
    sportingSurface(ctx,'basketball',u,v,19.7,33.15,'basket')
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
      m.solid(rect(u,v+dir*14.76,.49,.46))
    }
  }
  // Four shared columns light the main 3×3 court block. The two west courts
  // remain on their own perimeter so the poles do not occupy court surfaces.
  for (const [x,z] of [[-127,35],[-71,35],[-127,124],[-71,124]]) {
    m.post(x,0,z,.12,11.5,'#86989a')
    m.box(x,11.5,z,.56,.1,.2,'#d9d2b7')
    m.box(x,11.36,z,.3,.07,.5,'#b7c1bd')
    m.solid(rect(x,z,.24,.24))
  }
  m.finish()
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
