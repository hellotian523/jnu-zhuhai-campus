import * as T from 'three'
import elevation from '../evidence/elevation.json' with {type:'json'}
import {areas,features,water,places} from './campus.js'
import {box,clamp,lerp,rng,yaw,xy,pointIn,segmentSq,touches} from './geo.js'
import {canvasTexture,plane} from './art.js'
import {surfaceNoise,paving} from './paving.js'
import {terrainGrade} from './terrain.js'

const skirts=areas.map(poly=>({poly,bounds:box(poly)}))
function rise(x,z){
  const inside=x>-490&&x<320&&z>-310&&z<560
  const reach=7+90 // Beyond the transition strip the elevation is unchanged.
  let d=reach**2
  for(const {poly,bounds:[w,n,e,s]} of skirts){
    if(x<w-reach||x>e+reach||z<n-reach||z>s+reach)continue
    if(inside&&pointIn(poly,x,z))return 0
    for(let i=0,j=poly.length-1;i<poly.length;j=i++)d=Math.min(d,segmentSq(poly[j],poly[i],x,z))
  }
  return clamp((Math.sqrt(d)-7)/90,0,1)
}
function elevationAt(x,z) {
  const u=clamp(100+x*3600/103068,0,199.999),i=Math.floor(u)
  const v=clamp(100+(elevation.lat-22.253+z/110734)*3600,0,199.999),j=Math.floor(v)
  const g=elevation.grid
  return lerp(lerp(g[j][i],g[j][i+1],u-i),lerp(g[j+1][i],g[j+1][i+1],u-i),v-j)
}
export function hillside(x,z) {
  const h=Math.max(0,elevationAt(x,z)-20)
  return h===0?0:h*rise(x,z)
}
export const hill=(x,z)=>Math.max(hillside(x,z),terrainGrade(x,z))
export function terrain(scene){
  const n=246,rand=rng(17),colors=[],pos=[],index=[]
  const color=new T.Color(),dark=new T.Color('#204533'),light=new T.Color('#547837')
  function coord(i){
    const sign=i<n/2?-1:1,t=Math.abs(i-n/2)
    return sign*(t*6+Math.max(0,t-88)**2*1.24)
  }
  for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
    const x=coord(i),z=coord(j),y=hillside(x,z)
    const shore=x>-110&&x<180&&z>116&&z<400&&water.slice(0,2).some(p=>touches(p,x,z,10))
    pos.push(x,shore?-2.5:y-.31,z)
    color.copy(dark).lerp(light,clamp(.19+y*.001+.12*Math.sin(z*.049+x*.017)+rand()*.28,0,1))
    if(y<1.5)color.lerp(light,.52)
    colors.push(color.r,color.g,color.b)
    const k=j*(n+1)+i
    if(i<n&&j<n)index.push(k,k+n+1,k+1,k+1,k+n+1,k+n+2)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(index);g.computeVertexNormals()
  const m=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true}))
  m.material.onBeforeCompile=s=>{
    s.uniforms.grit={value:surfaceNoise()}
    s.vertexShader='varying vec2 groundPos;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ngroundPos=position.xz;')
    s.fragmentShader='uniform sampler2D grit; varying vec2 groundPos;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 cells=texture2D(grit,groundPos/185.).rgb-.5;
      vec3 slopes=texture2D(grit,groundPos/85.).rgb-.5;
      diffuseColor.rgb*=.89+dot(cells,vec3(.36,.63,.39))+dot(slopes,vec3(.39,.42,.45));`)
  }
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
    for(const p of places){
      if(p.group==='site'||p.poly.length<3)continue
      for(let i=1;i<=4;i++)stroke(c,[...p.poly,p.poly[0]],i*1.15,'#2634251c')
    }
    for(const {x,z,size} of plants)ao(c,x,z,2.9*size,2.9*size,'#13361b96')
    for(const [x,z] of lights)ao(c,x,z,1.3,1.3,'#32302583')
  })
  paving(scene)
  const ground=plane(scene,base,-72,120,1024,1024,-.004)
  const patch=new T.Shape([[-512,-512],[512,-512],[512,512],[-512,512]].map(p=>new T.Vector2(...p)))
  for(const lake of water.slice(0,2))patch.holes.push(new T.Path(lake.map(([x,z])=>new T.Vector2(x+72,120-z))))
  ground.geometry.dispose()
  ground.geometry=new T.ShapeGeometry(patch)
  const uv=ground.geometry.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/1024+.5,uv.getY(i)/1024+.5)
  // Only the west drive needs a dense lawn mesh. Keep its UVs aligned to the campus map.
  const bank=new T.PlaneGeometry(328,100,164,100).rotateX(-Math.PI/2)
  const pos=bank.attributes.position
  for(let i=0;i<pos.count;i++){
    const [x,z]=xy(pos.getX(i)-204,pos.getZ(i)+163)
    pos.setXYZ(i,x,terrainGrade(x,z)-.014,z)
    bank.attributes.uv.setXY(i,(x+584)/1024,(632-z)/1024)
  }
  bank.computeVertexNormals()
  const slope=new T.Mesh(bank,ground.material)
  slope.receiveShadow=true
  scene.add(slope)
  ground.material.onBeforeCompile=shader=>{
    shader.uniforms.grit={value:surfaceNoise()}
    shader.fragmentShader='uniform sampler2D grit;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec2 p=(vMapUv-.5)*1024.;
      vec3 detail=texture2D(grit,p/4.2).rgb-.5;
      vec3 tuft=texture2D(grit,p/16.).rgb-.5;
      vec3 patchy=texture2D(grit,p/76.).rgb-.5;
      float grass=smoothstep(.0,.105,diffuseColor.g-diffuseColor.r);
      float lawn=1.+dot(detail,vec3(1.05,.21,.13))+dot(tuft,vec3(.38,.15,.15))+dot(patchy,vec3(.15,.14,.23));
      float edge=smoothstep(379.,509.,max(abs(p.x),abs(p.y))+patchy.b*16.);
      diffuseColor.rgb*=mix(.98+.24*detail.r,max(.32,lawn)*.74,grass);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.057,.125,.038)*(.91+patchy.g*.29),edge);`)
  }
}
