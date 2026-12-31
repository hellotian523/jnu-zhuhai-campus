import * as T from 'three'
import elevation from '../evidence/elevation.json' with {type:'json'}
import {areas,roads,features,water,places,geo} from './campus.js'
import {clamp,lerp,rng,dist,xy,yaw,pointIn,segmentSq} from './geo.js'
import {canvasTexture,plane,grain} from './art.js'

const verts=areas.map(p=>[...p,p[0]])
function rise(x,z){
  if(x>-490&&x<320&&z>-310&&z<560&&areas.some(p=>pointIn(p,x,z)))return 0
  let d=200**2
  for(const poly of verts)for(let i=1;i<poly.length;i++)d=Math.min(d,segmentSq(poly[i-1],poly[i],x,z))
  return clamp((Math.sqrt(d)-7)/90,0,1)
}
function elevationAt(x,z) {
  const u=clamp(100+x*3600/103068,0,199.999),i=Math.floor(u)
  const v=clamp(100+(elevation.lat-22.253+z/110734)*3600,0,199.999),j=Math.floor(v)
  const g=elevation.grid
  return lerp(lerp(g[j][i],g[j][i+1],u-i),lerp(g[j+1][i],g[j+1][i+1],u-i),v-j)
}
export function hill(x,z) {
  return Math.max(0,elevationAt(x,z)-20)*rise(x,z)
}
export function terrain(scene){
  const n=246,rand=rng(17),colors=[],pos=[],index=[]
  const color=new T.Color(),dark=new T.Color('#37684e'),light=new T.Color('#80a169')
  function coord(i){
    const sign=i<n/2?-1:1,t=Math.abs(i-n/2)
    return sign*(t*6+Math.max(0,t-88)**2*1.24)
  }
  for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
    const x=coord(i),z=coord(j),y=hill(x,z)
    pos.push(x,y-.31,z)
    color.copy(dark).lerp(light,clamp(.18+y*.0025+.1*Math.sin(z*.049+x*.017)+rand()*.23,0,1))
    colors.push(color.r,color.g,color.b)
    const k=j*(n+1)+i
    if(i<n&&j<n)index.push(k,k+n+1,k+1,k+1,k+n+1,k+n+2)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(index);g.computeVertexNormals()
  const m=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true}))
  m.receiveShadow=true
  scene.add(m)
}
function stroke(c,points,width,color,dash=[]){
  c.beginPath()
  for(const v of points)c.lineTo(...v)
  c.strokeStyle=color;c.lineWidth=width;c.setLineDash(dash);c.stroke()
  c.setLineDash([])
}
function poly(c,points,col) {
  c.beginPath()
  for(const p of points)c.lineTo(...p)
  c.closePath();c.fillStyle=col;c.fill()
}
function ao(c,x,z,rx,rz,color) {
  c.save();c.translate(x,z);c.scale(rx,rz)
  const g=c.createRadialGradient(0,0,0,0,0,1)
  g.addColorStop(0,color);g.addColorStop(1,'#18361b00')
  c.fillStyle=g;c.fillRect(-1,-1,2,2)
  c.restore()
}
export function ground(scene,plants,lights){
  const res=matchMedia('(pointer:coarse)').matches?3072:4096
  const base=canvasTexture(res,res,(c,w)=>{
    const rand=rng(1024)
    c.scale(w/1024,w/1024);c.translate(584,392)
    c.fillStyle='#83a863';c.fillRect(-584,-392,1024,1024)
    for(let i=0;i<9700;i++){
      const x=rand()*1024-584,z=rand()*1024-392
      ao(c,x,z,rand()*20+3,rand()*13+3,rand()>.45?'#cfe9934c':'#24643535')
    }
    for(const f of features){
      const t=f.tags
      if(t.landuse==='grass'||t.natural==='wood')poly(c,f.points,t.landuse?'#8db361':'#5c904b')
      if(t.highway==='pedestrian')poly(c,f.points,'#d0b795')
    }
    c.lineJoin='round';c.lineCap='round'
    for(const p of places){
      if(p.group==='site'||p.poly.length<3)continue
      stroke(c,[...p.poly,p.poly[0]],5.45,'#d4cfbd')
      poly(c,p.poly,'#cfcab6')
      for(const hole of p.holes)poly(c,hole,'#8eae68')
    }
    c.save()
    c.rotate(yaw)
    for(const [x,z,w,d] of [[-359,145,43,34],[25,-193,72,65],[26,37,92,86],[-92,-193,55,35],[-28,105,182,29],[-54,-286,15,20],[-239,-34,8,113]]){
      c.fillStyle='#c4baa7';c.fillRect(x,z,w,d)
    }
    c.fillStyle='#bca189'
    for(let i=0;i<4;i++){
      c.beginPath();c.arc(46,-176,15-i*3.5,0,6.29);c.fillStyle=i%2?'#d9ccae':'#b8a48b';c.fill()
    }
    c.fillStyle='#94b568'
    for(const [u,v,w,d] of [[32,53,29,47],[84,51,24,50],[57,-177,4,25],[70,-174,5,23],[86,-168,7,20]]){
      c.fillRect(u,v,w,d)
    }
    c.restore()
    for(const points of water.slice(0,2)){
      const closed=[...points,points[0]]
      stroke(c,closed,4.2,'#677e56')
      stroke(c,closed,1.65,'#d1c2a8')
    }
    const vehicle=roads.filter(r=>r.width>=6.6)
    for(const r of roads)stroke(c,r.points,r.width+(r.width>=6.6?4.6:.7),'#aaa490')
    for(const r of roads)stroke(c,r.points,r.width+(r.width>=6.6?4:0),r.width>=6.6?'#c0b6a4':'#d8cfbe')
    for(const r of vehicle)stroke(c,r.points,r.width+.4,'#f2ead8')
    for(const r of vehicle)stroke(c,r.points,r.width,r.kind==='residential'||r.width>9?'#7e8182':'#93958e')
    c.lineCap='butt'
    for(const r of vehicle){
      if(r.width<9)continue
      if(r.id!=='w154533948')stroke(c,r.points,.19,'#ded2a4',[3.6,5.8])
      for(let i=1;i<r.points.length;i++){
        const a=r.points[i-1],b=r.points[i]
        if(dist(a,b)<18)continue
        c.save();c.translate(...a);c.rotate(Math.atan2(b[1]-a[1],b[0]-a[0]))
        for(const sign of [-1,1])stroke(c,[[1,sign*(r.width*.5-.45)],[dist(a,b)-1,sign*(r.width*.5-.45)]],.16,'#eee7d8')
        c.restore()
      }
    }
    c.save();c.rotate(yaw)
    for(const [u,v,w,a] of [[-231,162,13,0],[-156,163,13,0],[-57,163,13,0],[-39,24,10,Math.PI/2],[-40,-9,10,Math.PI/2],[-44,-115,10,Math.PI/2],[-46,-176,10,Math.PI/2],[-48,-227,10,Math.PI/2],[33,-123,6,0],[109,-123,6,0]]){
      c.save();c.translate(u,v);c.rotate(a);c.fillStyle='#f7f4df'
      for(let k=-w/2+.8;k<w/2-.6;k+=1.08)c.fillRect(-1.65,k,3.3,.52)
      c.restore()
    }
    c.restore()
    for(const p of places){
      if(p.group==='site'||p.poly.length<3)continue
      for(let i=1;i<=4;i++)stroke(c,[...p.poly,p.poly[0]],i*1.15,'#2634251c')
    }
    for(const {x,z,size} of plants)ao(c,x,z,2.9*size,2.9*size,'#13361b96')
    for(const [x,z] of lights)ao(c,x,z,1.3,1.3,'#32302583')
  })
  const ground=plane(scene,base,-72,120,1024,1024,0)
  const grit=canvasTexture(512,512,(c,w,h)=>{
    c.fillStyle='#c0c0c0';c.fillRect(0,0,w,h)
    grain(c,w,h,123,52)
    c.fillStyle='#56565655'
    const rand=rng(54)
    for(let i=0;i<4800;i++)c.fillRect(rand()*512,rand()*512,1+rand()*2,1+rand())
  })
  grit.wrapS=grit.wrapT=T.RepeatWrapping
  ground.material.onBeforeCompile=shader=>{
    shader.uniforms.grit={value:grit}
    shader.fragmentShader='uniform sampler2D grit;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec3 tint=texture2D(grit,vMapUv*128.).rgb;
      diffuseColor.rgb*=.58+tint*.85;
      vec2 pos=(vMapUv-.5)*1024.;
      vec2 q=mat2(.9464,-.323,.323,.9464)*vec2(pos.x-72.,120.-pos.y);
      if(diffuseColor.r>.435&&diffuseColor.g>.37){
        vec2 g=abs(fract(q/vec2(1.2,.6)+.5)-.5)/max(fwidth(q/vec2(1.2,.6)),vec2(.0001));
        diffuseColor.rgb*=1.-.14*(1.-min(1.,min(g.x,g.y)))*smoothstep(0.,.12,.12-fwidth(q.x));
      }`)
  }
}
