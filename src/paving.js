import * as T from 'three'
import {roads} from './campus.js'
import {xy,yaw,rng,dist,along} from './geo.js'
import {canvasTexture} from './art.js'
import layers from '../evidence/paving.json' with {type:'json'}
import {terrainGrade} from './terrain.js'

export const crossings=[[-231,162,13,0],[-156,163,13,0],[-57,163,13,0],[-39,24,10,1],[-40,-9,10,1],[-44,-115,10,1],[-46,-176,10,1],[-48,-227,10,1],[33,-125,6,0],[109,-122,6,0]]
let tile
// A seamless noise tile shared by stone, bitumen, plaster, bark and lawn shaders.
export function surfaceNoise(){
  if(tile)return tile
  tile=canvasTexture(512,512,(c,w,h)=>{
    const rand=rng(99445),img=c.createImageData(w,h)
    for(let i=0;i<w*h;i++){
      const a=i*4
      img.data[a]=rand()*255
      img.data[a+1]=rand()*255
      img.data[a+2]=rand()*255
      img.data[a+3]=255
    }
    for(const k of [1,2]){
      const scale=k===1?8:64,mask=w/scale-1
      const field=new Float32Array((mask+1)**2).map(()=>rand()*255)
      const at=(x,y)=>field[(x&mask)+(y&mask)*(mask+1)]
      const smooth=t=>t*t*(3-2*t)
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const i=Math.floor(x/scale),j=Math.floor(y/scale)
        const f=smooth(x/scale-i),g=smooth(y/scale-j)
        img.data[4*(x+y*w)+k]=(at(i,j)*(1-f)+at(i+1,j)*f)*(1-g)+(at(i,j+1)*(1-f)+at(i+1,j+1)*f)*g
      }
    }
    c.putImageData(img,0,0)
  })
  tile.colorSpace=T.NoColorSpace
  tile.wrapS=tile.wrapT=T.RepeatWrapping
  tile.anisotropy=8
  return tile
}

function topography(polygons,y,depth){
  const shapes=[]
  for(const [outer,...holes] of polygons){
    const ring=q=>q.map(([x,z])=>new T.Vector2(x,-z))
    const shape=new T.Shape(ring(outer))
    for(const hole of holes)shape.holes.push(new T.Path(ring(hole)))
    shapes.push(shape)
  }
  const geom=depth?new T.ExtrudeGeometry(shapes,{depth,bevelEnabled:false}):new T.ShapeGeometry(shapes)
  geom.rotateX(-Math.PI/2).translate(0,y-depth,0)
  // Long triangles spanning a bend would otherwise leave the pavement above the walk surface.
  const pos=geom.attributes.position,vertices=[]
  function split(a,b,c){
    const ab=a.distanceToSquared(b),bc=b.distanceToSquared(c),ca=c.distanceToSquared(a)
    if(Math.max(ab,bc,ca)>4 && Math.min(a.x,b.x,c.x)<-50 && Math.max(a.x,b.x,c.x)>-450 &&
        Math.min(a.z,b.z,c.z)<193 && Math.max(a.z,b.z,c.z)>-16){
      if(bc>ab&&bc>=ca)return split(b,c,a)
      if(ca>ab&&ca>bc)return split(c,a,b)
      const mid=a.clone().lerp(b,.5)
      const error=(p,q)=>Math.abs(terrainGrade((p.x+q.x)/2,(p.z+q.z)/2)-(terrainGrade(p.x,p.z)+terrainGrade(q.x,q.z))/2)
      if(ab>400||error(a,b)>.004||error(b,c)>.004||error(c,a)>.004){
        split(a,mid,c);split(mid,b,c);return
      }
    }
    for(const p of [a,b,c])vertices.push(p.x,p.y+terrainGrade(p.x,p.z),p.z)
  }
  const vertex=i=>new T.Vector3().fromBufferAttribute(pos,geom.index?geom.index.getX(i):i)
  for(let i=0;i<(geom.index?.count??pos.count);i+=3)split(vertex(i),vertex(i+1),vertex(i+2))
  const raised=new T.BufferGeometry()
  raised.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  raised.computeVertexNormals()
  return raised
}

export function paving(scene){
  for(const [name,y,depth,color] of [['asphalt',.009,0,0x717273],['paved',.049,.06,0xc9bcaa],['curbs',.075,.088,0xbdbeb5]]){
    const mat=new T.MeshLambertMaterial({color})
    mat.customProgramCacheKey=()=>name
    mat.onBeforeCompile=s=>{
      s.uniforms.grains={value:surfaceNoise()}
      s.vertexShader='varying vec3 loc;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nloc=position;')
      s.fragmentShader='varying vec3 loc;uniform sampler2D grains;\n'+s.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 uvRoad=mat2(.9464,-.323,.323,.9464)*loc.xz;
        vec3 pebble=texture2D(grains,uvRoad/4.7).rgb-.5;
        vec3 wear=texture2D(grains,uvRoad/23.4).rgb-.5;
        vec3 patina=texture2D(grains,uvRoad/70.).rgb-.5;
        float factor=1.+dot(pebble,vec3(.61,.096,.036))+dot(wear,vec3(.2,.055,.063))+dot(patina,vec3(.033,.068,.065));
        float across=abs(uvRoad.y-(164.04+uvRoad.x*.0076));
        float drive=smoothstep(-370.,-348.,uvRoad.x)*(1.-smoothstep(-62.,-46.,uvRoad.x));
        ${name==='asphalt'?`
          float gravel=smoothstep(.25,.47,pebble.x)*smoothstep(-.44,.16,wear.y);
          float edge=smoothstep(5.63,6.7,across);
          float traffic=smoothstep(.4,1.08,abs(abs(across-3.17)-.853));
          factor+=gravel*.5-.028+drive*(.058*traffic-.23*edge+.135*wear.b);
          diffuseColor.rgb*=vec3(1.01,1.0,.993)+patina.y*.08;
        `:`
          vec2 cell=uvRoad/vec2(${name==='curbs'?'1.04,1.04':'.86,.43'});
          cell.x+=mod(floor(cell.y),2.)*.5;
          vec2 gaps=abs(fract(cell+.5)-.5)*vec2(.86,.43);
          float fw=clamp(length(fwidth(uvRoad))*.45,.0008,.12);
          float d=min(gaps.x,gaps.y);
          float joint=1.-smoothstep(.004-fw,.004+fw,d);
          float lip=1.-smoothstep(.013-fw,.013+fw,d);
          factor=1.+(factor-1.)*.56+(lip*.11-joint*.62)*(1.-smoothstep(.015,.12,fw));
          factor+=.132*(texture2D(grains,(floor(cell)+.5)/512.).r-.5);
          factor*=mix(.57,1.,smoothstep(0.,.055,loc.y));
          vec2 gate=max(vec2(abs(uvRoad.x+325.67)-2.07,abs(across-11.2)-1.76),0.);
          factor*=1.-.55*exp(-length(gate)*3.62);
          factor*=1.-.31*drive*exp(-abs(across-8.5)*1.93);
        `}
        diffuseColor.rgb*=max(.22,factor);`)
    }
    const mesh=new T.Mesh(topography(layers[name],y,depth),mat)
    mesh.receiveShadow=true
    mesh.name=name
    scene.add(mesh)
  }
  const marks=[],dummy=new T.Object3D()
  function mark(x,z,w,d,angle,col='#e2dfcc',h=.015){
    const dx=Math.cos(angle)*w/2,dz=Math.sin(angle)*w/2
    const a=terrainGrade(x-dx,z-dz),b=terrainGrade(x+dx,z+dz),y=terrainGrade(x,z)
    if(w>4&&(a||b||y)){
      for(const sign of [-1,1])mark(x+sign*dx/2,z+sign*dz/2,w/2,d,angle,col,h)
      return
    }
    dummy.position.set(x,h+y,z);dummy.rotation.set(0,-angle,Math.atan2(b-a,w),'YXZ');dummy.scale.set(w,.004,d);dummy.updateMatrix()
    marks.push([dummy.matrix.clone(),new T.Color(col)])
  }
  for(const [u,v,w,a] of crossings){
    for(let k=-w/2+.8;k<w/2-.6;k+=1.08)mark(...xy(u+a*k,v+(1-a)*k),3.35,.5,yaw+a*Math.PI/2)
  }
  for(const r of roads){
    if(r.width<9||!r.id)continue
    if(r.id!=='w154533948')along(r.points,9.4,([x,z],a)=>mark(x,z,3.55,.135,a,'#dec479'),4.7)
    if(r.id==='w154533948')continue
    for(let i=1;i<r.points.length;i++){
      const a=r.points[i-1],b=r.points[i],L=dist(a,b)
      if(L<18)continue
      const angle=Math.atan2(b[1]-a[1],b[0]-a[0])
      for(const sign of [-1,1]) {
        const d=sign*(r.width*.5-.4)
        mark((a[0]+b[0])*.5-d*Math.sin(angle),(a[1]+b[1])*.5+d*Math.cos(angle),L-4,.13,angle)
      }
    }
  }
  for(let j=-8;j<=8;j++)mark(...xy(-330,161.6+j*.93),.29,.91,yaw,j%2?'#494b47':'#dcded2',.019)
  const zebra=roads.find(r=>r.id==='w538879185').points
  along(zebra.slice(1),1.05,([x,z],a)=>mark(x,z,2.45,.48,a+Math.PI/2),.6)
  const m=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),marks.length)
  marks.forEach(([x,c],i)=>{m.setMatrixAt(i,x);m.setColorAt(i,c)})
  m.receiveShadow=true
  scene.add(m)
}
