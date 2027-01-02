import * as THREE from 'three'
import {model, rectangle as rect} from './arch-model.js'
import {rng} from './geo.js'

const porcelain='#f3f0e6', frame='#d6ddda', floor=2.08

function bookMaterial() {
  if (typeof document==='undefined') return new THREE.MeshLambertMaterial({color:'#7d8888',side:THREE.DoubleSide})
  const canvas=document.createElement('canvas'), random=rng(471)
  canvas.width=1600
  canvas.height=400
  const g=canvas.getContext('2d')
  g.fillStyle='#504a42'
  g.fillRect(0,0,1600,400)
  const palette=['#85969f','#8c5652','#ceb083','#4d7082','#d0ceb9','#858674','#49494a','#baa488','#e8e3dc','#994d41','#e6e2dc','#dddfe1','#c9ccd6']
  for(let y=0;y<400;y+=100) {
    for(let x=1;x<1595;) {
      const w=5+Math.floor(8*random()),h=64+Math.floor(29*random())
      const frameY=y+98-h
      g.fillStyle=palette[Math.floor(palette.length*random())]
      g.fillRect(x,frameY,w,h)
      g.fillStyle='#ffffff46'
      g.fillRect(x,frameY,2,h)
      g.fillStyle='#f2ebcd'
      g.fillRect(x+1,y+76,w-2,12)
      g.fillStyle='#29303da8'
      g.fillRect(x+2,y+80,w-4,2)
      for(let i=0;i<7;i++)g.fillRect(x+w*.34,frameY+4+i*3,w*.37,1.5)
      x+=w+1
    }
  }
  const map=new THREE.CanvasTexture(canvas)
  map.colorSpace=THREE.SRGBColorSpace
  map.anisotropy=4
  return new THREE.MeshLambertMaterial({map,side:THREE.DoubleSide})
}

// B02, 1/F. The garden corners fix the two circulation axes. The measured unit is the model metre.
export function buildLibrary(ctx,p) {
  const m=model(ctx,p.id)
  const {box,post,beam,face,slab,windows,solid,surface}=m
  const poly=p.poly.map(m.local), garden=p.holes[0].map(m.local)
  function wall(x1,z1,x2,z2,colour=porcelain,height=4.09) {
    box((x1+x2)/2,floor,(z1+z2)/2,x2-x1,height,z2-z1,colour)
    solid(rect(x1,z1,x2,z2))
  }
  function sign(title,x,y,z,w,h,angle=0,colour='#254e64',bg) {
    const plate = ctx.label(title,w,h,{color:colour,weight:700,bg})
    plate.rotation.y=angle
    plate.position.set(x,y,z)
    m.group.add(plate)
  }
  function closedRoom(x1,z1,x2,z2) {
    wall(x1,z1,x2,z2,'#e1dfd6')
    const x=(x1+x2)/2
    box(x,floor,z2+.04,1.85,2.62,.08,'#647e89')
    box(x,floor+2.21,z2+.1,1.85,.07,.08,frame)
    box(x,floor,z2+.1,.06,2.29,.06,frame)
  }
  const rear=[...poly.slice(16,24),garden[0],garden[3],poly[14],poly[15]]
  const left=[poly[23],...poly.slice(24,28),garden[1],garden[0]]
  const right=[garden[2],poly[13],poly[14],garden[3]]
  const front=[poly[0],poly[1],[108.4,91.2],poly[10],poly[11],poly[12],poly[13],garden[2],garden[1],poly[27],poly[28]]
  for(const region of [rear,left,right,front]) {
    slab(region,0,floor,'#b8aea4','#e2dccc')
    surface(region,floor)
    slab(region,6.12,.24,'#e1dfd2')
  }
  // Only the ground floor has a public route. Upper wings match the different roof heights.
  function upper(region,roof,sides) {
    slab(region,6.33,roof-6.33,'#e5e3dc','#cdd3d0')
    for(const i of sides){
      let a=region[i],b=region[(i+1)%region.length]
      const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)
      if(len<1.9)continue
      const n=Math.max(1,Math.round((roof-6.33)/4)), count=Math.max(1,Math.round(len/4.3))
      const angle=Math.atan2(dz,dx)
      windows(a,b,6.34,roof-6.36,'regular',count,n)
      for(let j=0;j<=n;j++){
        const y=6.31+j*(roof-6.31)/n
        box((a[0]+b[0])/2,y,(a[1]+b[1])/2,len+.11,j===n?.28:.15,j===n?.73:.34,porcelain,angle)
      }
      for(let j=0;j<=count;j+=2)box(a[0]+dx*j/count,6.25,a[1]+dz*j/count,.28,roof-6.21,.47,porcelain,angle)
    }
  }
  upper(rear,24,[0,1,3,4,8,10,11])
  upper(left,13.52,[1,2,3,5])
  upper(right,13.52,[1,3])
  upper(front,16,[0,1,3,4,5,7,9,10])
  const arc=(i,r)=>[130.94+r*Math.sin(i*Math.PI/32),90.98+r*Math.cos(i*Math.PI/32)]
  const semi=Array.from({length:33},(_,i)=>arc(i-16,22.25))
  const xy=([x,z],y)=>[x,y,z]
  const edge=(a,b,y,h,w,col)=>box((a[0]+b[0])/2,y,(a[1]+b[1])/2,Math.hypot(a[0]-b[0],a[1]-b[1])+.015,h,w,col,Math.atan2(b[1]-a[1],b[0]-a[0]))
  slab(semi,0,floor,'#ae9b8e','#dcd4c3')
  surface(semi,floor)
  for(let i=-16;i<16;i++) {
    const outer=arc(i,22.25),next=arc(i+1,22.25),inner=arc(i,11.63),inside=arc(i+1,11.63)
    const ring=[outer,next,inside,inner]
    slab(ring,6.09,.35,porcelain)
    slab(ring,10.42,.45,porcelain,'#d6d9d6')
    edge(outer,next,6.13,1.77,.46,porcelain)
    edge(outer,next,7.89,2.54,.16,['#295b8c','#2c648c','#326b91'][Math.abs(i)%3])
    edge(outer,next,9.04,.092,.21,porcelain)
    edge(outer,next,10.34,.88,1.32,porcelain)
    edge(inner,inside,6.42,.82,.18,'#c8d5d4')
    edge(inner,inside,7.27,.09,.19,'#876c53')
    const [fx,fz]=arc(i,22.36), [mx,mz]=arc(i+.5,22.36)
    post(fx,7.82,fz,.067,2.65,porcelain)
    post(mx,7.88,mz,.051,1.21,porcelain)
    edge(arc(i,22.39),arc(i+1,22.39),9.04,.082,.1,porcelain)
    edge(arc(i,22.39),arc(i+1,22.39),7.89,.082,.1,porcelain)
    edge(arc(i,22.39),arc(i+1,22.39),10.29,.082,.12,porcelain)
    const outside=arc(i,14.38), end=arc(i+1,14.38),roof=arc(i,10.1), roofEnd=arc(i+1,10.1)
    face(xy(outside,10.85),xy(end,10.85),xy(roofEnd,15.33),xy(roof,15.33),'#648e9a')
    beam(xy(outside,10.9),xy(roof,15.39),.13,.12,porcelain)
    if(i%4===2 || i%4===-2) {
      const [x,z]=arc(i,22.43)
      post(x,floor,z,.34,8.36,porcelain)
      solid(rect(x-.34,z-.34,x+.34,z+.34))
    }
    if(i>=-2 && i<2) continue
    const a=arc(i,20.32),b=arc(i+1,20.32)
    edge(a,b,floor,4.11,.23,['#36586c','#416475','#305169'][Math.abs(i)%3])
    edge(a,b,floor,.29,.34,porcelain)
    edge(a,b,5.28,.07,.27,frame)
    const [wx,wz]=arc(i,20.46)
    post(wx,floor,wz,.07,4.1,frame)
    edge(arc(i,20.48),arc(i+1,20.48),3.21,.04,.06,'#949faa')
    solid([a,b,arc(i+1,12),arc(i,12)])
    edge(arc(i,12),arc(i+1,12),floor,4.05,.21,'#dfded6')
    edge(arc(i,11.84),arc(i+1,11.84),2.22,2.96,.1,'#879c9e')
    edge(arc(i,11.84),arc(i+1,11.84),5.27,.26,.17,'#d4cdba')
    const [xx2,zz2]=arc(i,11.72)
    post(xx2,floor,zz2,.093,3.79,porcelain)
  }
  for(const i of [-2,2]) {
    const [x,z]=arc(i,20.32)
    edge([x,z],arc(i,12),floor,4.06,.24,'#b2c5c9')
    box(x,floor,z,.42,4.04,.48,porcelain)
    solid(rect(x-.2,z-.25,x+.2,z+.25))
  }
  slab(Array.from({length:33},(_,i)=>arc(i-16,10.12)),15.3,.32,'#d5e6e5')
  const center=130.94
  box(center,5.02,110.91,8.18,1.08,.2,'#365a65')
  box(center,4.97,110.91,8.18,.08,.32,frame)
  for(const side of [-1,1]) {
    const x=center+side*3
    box(x,floor,110.91,1.98,2.89,.15,'#487082')
    box(center+side*2,floor,110.91,.085,2.93,.19,frame)
    box(x,3.27,111.04,2,.075,.09,frame)
    box(center+side*2.19,2.82,111.08,.073,1.17,.085,'#e1cea8')
    solid(rect(x-1,110.81,x+1,111.02))
    for(let j=0;j<4;j++) {
      const [a,b]=arc(side*2,13+j*2)
      box(a,floor,b,.085,4,.09,frame)
    }
  }
  box(center,6.19,113.29,7.99,1.61,.42,porcelain)
  sign('图 书 馆',center,7.02,113.53,4.32,1.27,0,'#b58837')
  box(center,0,111.85,25.45,floor,6.19,'#ba9586')
  surface(rect(center-12.725,108.755,center+12.725,114.945),floor)
  m.steps(center,114.94,25.45,13,.344,.16,1,'#9d6250')
  for(const side of [-1,1]){
    const x=center+side*13.23
    box(x,0,112.09,1,2.55,6.39,'#baad98')
    box(x,2.55,112.09,1,.47,6.39,'#769154')
    solid(rect(x-.5,108.9,x+.5,115.28))
  }
  // A continuous aisle links the south lobby, the east computer room and the rear reading room.
  wall(99,60.37,118.7,74.21)
  wall(108.4,73.81,117.92,91.17)
  wall(143.65,87.24,153.87,91.17)
  wall(153.67,87.24,179.66,91.31)
  wall(178.55,61.46,179.15,87.34)
  wall(155.87,60.59,178.9,61.52)
  wall(155.92,42.72,169.67,61.4)
  wall(118.36,40.6,124.48,60.46)
  wall(122.38,15.7,127.44,40.68)
  wall(127,20.89,186.28,21.43)
  wall(185.45,21.02,186.25,42.97)
  wall(129.12,42.34,185.65,43.08)
  wall(129.02,42.95,129.54,60.34,'#658b95')
  wall(129.03,59.87,156.12,60.46,'#72959c')
  wall(129.08,21.4,129.49,33.41)
  wall(129.08,36.87,129.49,42.38)
  wall(144,67.97,144.35,77.31)
  wall(144,80.72,144.35,87.41)
  wall(144,67.57,157.64,68.07)
  for (const [x,z,x2,z2] of [[129.5,60.4,134.98,65.61],[135.03,60.46,141.72,65.61],[141.78,60.46,147.92,65.61],[148,60.46,155.9,65.61]])closedRoom(x,z,x2,z2)
  for (const [x,z,w,d] of [[143,42.18,27.32,.21],[157,21.64,55,.17],[178.39,74.65,.16,24.9],[161.75,87.09,33.54,.15]]) {
    box(x,2.86,z,w,2.71,d,'#b5d6e4')
    box(x,4.98,z,w+.04,.074,d+.04,porcelain)
    const count=Math.ceil(Math.max(w,d)/2.27)
    for(let i=0;i<=count;i++) {
      const xx=w>d?x+w*(i/count-.5):x, zz=d>w?z+d*(i/count-.5):z
      box(xx,2.79,zz,.19,2.94,.19,frame)
    }
  }
  for(const [x0,z,count] of [[130.17,41.97,6],[131.1,21.84,11],[147.5,86.83,7]]){
    for(let j=0;j<count;j++){
      const x=x0+j*5.04
      for(let i=0;i<8;i++){
        const pleat=(k,y,w)=>[x+(k-4)*w,y,z+(k%2)*.105]
        face(pleat(i,2.55,.109),pleat(i+1,2.55,.109),pleat(i+1,5.91,.073),pleat(i,5.91,.073),i%2?'#2f5797':'#537ab7')
      }
    }
  }
  for(const [start,end] of [[129.2,185.8],[154,179.4]]) {
    const z=start===154?91.42:43.14
    windows([start,z],[end,z],floor+.23,3.33,'regular',Math.round((end-start)/4),1)
  }
  windows([185.9,20.88],[131.5,20.88],2.3,3.35,'regular',14,1)
  windows([186.36,42.75],[186.36,21.3],2.3,3.35,'regular',5,1)
  windows([179.74,91.22],[179.74,61.72],2.3,3.35,'regular',7,1)
  windows([99,74.25],[108.46,74.25],2.3,3.37,'regular',3,1)
  windows([98.95,60.42],[98.95,74.23],2.3,3.37,'regular',4,1)
  windows([108.34,74.19],[108.34,90.98],2.3,3.37,'regular',4,1)
  for(const [x,z] of [[111,73],[151,91],[160,91.6],[169,91.6],[178,91.6]]) {
    post(x,0,z,.32,16,porcelain)
    solid(rect(x-.32,z-.32,x+.32,z+.32))
  }
  // The rear and front reading areas are deliberately distinct, as in B02 and B03.
  const wood='#c28b53', warm='#dfbc90', seat='#aa713f'
  const positions=[],uvs=[]
  function shelf(x,z,width,depth,rows=6,angle=0) {
    const y=floor
    const h=rows*.365+.15
    const c=Math.cos(angle),s=Math.sin(angle)
    const point=(u,v)=>[x+u*c-v*s,z+u*s+v*c]
    const board=(u,v,base,w,t,d,col)=>{
      const [xx,zz]=point(u,v)
      box(xx,base,zz,w,t,d,col,angle)
    }
    const edge=rows===3?porcelain:warm
    board(0,0,y,width,h,depth,'#a7a39b')
    board(0,0,y+h,width+.02,.032,depth+.14,edge)
    for(const side of [-1,1]) {
      board(side*width/2,0,y,.043,h,depth+.12,edge)
      for(let j=0;j<rows;j++){
        board(0,side*depth*.52,y+.09+j*.365,width,.047,.16,frame)
        const yy=y+.14+j*.365,v=side*(depth/2+.033)
        const [a,za]=point(-width/2+.04,v),[b,zb]=point(width/2-.04,v)
        const lo=(j%4)*.25,hi=lo+.25
        const u=width/5.28
        positions.push(a,yy,za,b,yy,zb,b,yy+.31,zb,a,yy,za,b,yy+.31,zb,a,yy+.31,za)
        uvs.push(0,lo,u,lo,u,hi,0,lo,u,hi,0,hi)
      }
      const bays=Math.round(width/.9)
      for(let j=0;j<=bays;j++)board(-width/2+.032+(width-.064)*j/bays,side*(depth/2+.047),y,.046,h,.073,porcelain)
    }
    solid(rect(-width/2-.02,-depth/2-.08,width/2+.02,depth/2+.08).map(([u,v])=>point(u,v)))
  }
  function table(x,z,pc=false) {
    const w=3.43,d=1.39
    solid(rect(x-w/2,z-1.32,x+w/2,z+1.32))
    if(pc && x===149.36 && z===71.82 && ctx.models?.libraryBay) {
      const bay=ctx.models.libraryBay.clone(true)
      bay.name='Library_PhotoComputerBay'
      bay.position.set(x,0,z)
      m.group.add(bay)
      return
    }
    box(x,floor+.739,z,w,.086,d,pc?'#d1d6dd':warm)
    box(x,floor+.37,z,w-.32,.37,.04,'#bcbcb2')
    for(const side of [-1,1]){
      box(x+side*1.51,floor,z,.11,.74,.21,'#c4c4b8')
      box(x+side*1.51,floor,z,.11,.04,1.23,'#c4c4b8')
      for(const sx of [-1,1]) {
        const xx=x+.81*sx,zz=z+1.05*side
        box(xx,floor+.42,zz,.5,.051,.46,seat)
        box(xx,floor+.761,zz+.237*side,.44,.112,.048,wood)
        for(const u of [-1,1]){
          const leg=xx+.208*u
          box(leg,floor,zz-.19*side,.045,.43,.046,seat)
          box(leg,floor,zz+.19*side,.045,.66,.046,seat)
          box(leg,floor+.65,zz+.08*side,.057,.038,.31,wood)
          beam([xx+.097*u,floor+.46,zz+.192*side],[xx+.134*u,floor+.8,zz+.237*side],.052,.037,wood)
        }
        if(pc) {
          box(xx+sx*.49,floor,z+side*.32,.32,.73,.65,frame)
          box(xx+sx*.49,floor+.055,z+side*.653,.236,.48,.02,'#282931')
          box(xx,floor+.825,z+side*.3,.33,.024,.21,'#32393d')
          box(xx,floor+.849,z+side*.3,.17,.21,.085,'#32393d')
          box(xx,floor+.991,z+side*.31,.59,.38,.052,'#273844')
          box(xx,floor+1.017,z+side*.344,.54,.32,.015,'#739cae')
          box(xx,floor+.825,z+side*.56,.43,.018,.14,'#4c5054')
        }
      }
    }
    if(pc) {
      box(x,floor+.75,z,w,.71,.065,'#35539f')
      box(x,floor+.75,z,.067,.71,d,'#375aa9')
      box(x,floor+1.46,z,w,.028,.076,frame)
      box(x,floor+1.46,z,.076,.028,d,frame)
    }
  }
  box(131.2,floor,79.51,13.22,.98,1.67,'#b18f69')
  box(131.2,floor+.96,79.51,13.56,.095,1.78,'#ede0bd')
  solid(rect(124.42,78.62,137.98,80.4))
  sign('借阅台',131.2,2.64,80.38,2.56,.49,0,'#f8f3d9')
  for(let i=0;i<3;i++){
    box(126.9+4.22*i,floor+1.055,79.36,.16,.24,.08,'#4b4d50')
    box(126.9+4.22*i,3.28,79.39,.67,.41,.09,'#3b474b')
  }
  sign('电子阅览室',143.75,5.04,79,2.71,.51,-Math.PI/2,'#f0f5ed','#326a86')
  sign('社会科学图书阅览室',128.84,5.04,35.08,3.38,.51,-Math.PI/2,'#f0f5ed','#326a86')
  // B03-5: a shallow arc of three-tier displays and a low green ottoman beside the through aisle.
  const displayX=135.9,displayZ=86.5
  for(let i=-3;i<=3;i++){
    const a=i*.4
    shelf(displayX+3.64*Math.sin(a),displayZ-3.64*Math.cos(a),1.29,.44,3,a)
  }
  post(displayX,floor,displayZ,.73,.12,'#34322d')
  post(displayX,floor+.12,displayZ,.92,.36,'#87c34d')
  solid(rect(displayX-.92,displayZ-.92,displayX+.92,displayZ+.92))
  for(const x of [127.2,135.2]){
    for(const side of [-1,1])post(x+side*.56,4.9,79.54,.012,1.22,frame)
    sign('服 务 台',x,4.67,79.54,1.56,.49,0,'#f1f3eb','#24618c')
  }
  for(let r=0;r<5;r++)for(let j=0;j<4;j++)shelf(135.4+j*8.43,24.77+r*3.04,5.28,.72)
  for(let j=0;j<3;j++)for(let k=0;k<4;k++)table(167.4+6.4*j,25+k*4.41)
  for(let j=0;j<5;j++)for(let k=0;k<3;k++)table(149.36+j*6.1,71.82+5.6*k,true)
  const books=new THREE.BufferGeometry()
  books.setAttribute('position',new THREE.Float32BufferAttribute(positions,3))
  books.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2))
  books.computeVertexNormals()
  m.group.add(new THREE.Mesh(books,bookMaterial()))
  for(const side of [-1,1]){
    const x=center+side*7.14
    box(x,6.05,90.96,.39,4.39,.46,porcelain)
  }
  for(let j=0;j<31;j++) {
    const v=109.66-j*1.23
    const w=v>102 ? 4.2 : Math.min(20.39,2*Math.sqrt(Math.max(0,133.3-(v-91)**2)))
    box(center,floor+.002,v,v>=91?w:20.39,.003,.017,'#b3a998')
  }
  for(let i=-7;i<=7;i++){
    const x=center+i*1.31, z=i>=-1&&i<=1?110.4:91+Math.sqrt(131-(i*1.31)**2)
    box(x,floor+.002,(72.5+z)/2,.015,.003,z-72.5,'#b3a998')
  }
  for(const [x0,z0,n,r] of [[132,24,10,4],[147,69,6,4],[121,65,4,3]]){
    for(let j=0;j<n;j++)for(let k=0;k<r;k++){
      const x=x0+j*5.45,z=z0+k*4.83
      box(x,6.02,z,2.39,.086,.45,'#929498')
      box(x,6.01,z,2.28,.015,.24,'#fffdf3')
    }
  }
  for(const [x,z,w,d] of [[129.55,61.85,17.74,15.42],[157.89,32.2,55.1,19.43],[161.53,77.5,33.81,18.59]]){
    for(let i=1;i<w;i+=1.3)box(x-w/2+i,floor+.002,z,.011,.003,d,'#baa992')
    for(let i=1;i<d;i+=1.3)box(x,floor+.002,z-d/2+i,w,.003,.011,'#baa992')
  }
  m.finish()
}
