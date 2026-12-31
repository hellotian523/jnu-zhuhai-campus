import * as T from 'three'
import {rng,clamp} from './geo.js'
import {canvasTexture} from './art.js'
import {surfaceNoise} from './paving.js'

// A branch texture covers one spray of leaves. Trunks, branches and palm pinnae are separate geometry.
function foliageAtlas(){
  const rand=rng(3289)
  const spray=canvasTexture(512,512,g=>{
    function leaf(x,y,a,r,t){
      g.save();g.translate(x,y);g.rotate(a)
      const w=r*(.23+rand()*.15),curve=(rand()-.5)*w
      g.beginPath();g.moveTo(0,0)
      g.bezierCurveTo(w,-r*.22,w*.78,-r*.64,curve,-r)
      g.bezierCurveTo(-w*.44,-r*.71,-w*1.34,-r*.34,0,0)
      const grad=g.createLinearGradient(-w,0,w,0)
      const hue=73+rand()*33
      const color=n=>'hsl('+hue+' 39% '+n+'%)'
      grad.addColorStop(0,color(t-12));grad.addColorStop(.47,color(t-3))
      grad.addColorStop(.51,color(t+11));grad.addColorStop(1,color(t+3))
      g.fillStyle=grad;g.fill()
      g.strokeStyle='#e1e6ad69';g.lineWidth=.8
      g.beginPath();g.moveTo(0,1);g.lineTo(curve,-r*.87);g.stroke()
      g.restore()
    }
    function twig(x,y,a,len,d){
      const u=x+Math.sin(a)*len,v=y-Math.cos(a)*len
      g.strokeStyle=d?'#594632':'#65713e';g.lineWidth=1+d*1.4
      g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()
      if(d)for(let j=0;j<6;j++){
        const t=.22+.156*j
        twig(x+(u-x)*t,y+(v-y)*t,a+(j===5?0:(j%2?1:-1)*(.41+rand()*.88)),len*(.39+rand()*.37),d-1)
      }
      else for(let i=0;i<8;i++){
        const t=.1+i*.124
        leaf(x+(u-x)*t,y+(v-y)*t,a+(rand()-.5)*3.06,26+rand()*36,
          clamp(20+(440-y)*.04+rand()*26,20,60))
      }
    }
    twig(258,510,-.12,214,2)
    twig(255,506,.59,174,2)
    twig(257,507,-.74,147,1)
  })
  const atlas=canvasTexture(1024,512,g=>{
    g.drawImage(spray.image,0,0)
    g.save();g.beginPath();g.rect(512,0,512,512);g.clip()
    for(let i=0;i<68;i++){
      const a=i*2.4,r=Math.sqrt(rand())*(145+31*Math.cos(a*4)),s=130+rand()*92
      g.save()
      g.translate(762+Math.cos(a)*r,257+Math.sin(a)*r*.82)
      g.rotate(a+1.57+rand()-.5)
      g.drawImage(spray.image,-s*.5,-s*.54,s,s);g.restore()
    }
    g.globalCompositeOperation='source-atop'
    const grad=g.createLinearGradient(0,38,0,490)
    grad.addColorStop(0,'#d0de8821');grad.addColorStop(.5,'#12352230');grad.addColorStop(1,'#031b16db')
    g.fillStyle=grad;g.fillRect(512,0,512,512)
    g.restore()
  })
  return atlas
}
function tree(kind,detail){
  const rand=rng(kind==='palm'?421:715),up=new T.Vector3(0,1,0)
  const pos=[],norm=[],uv=[],tint=[],indices=[],color=new T.Color()
  const palm=kind==='palm',shrub=kind==='shrub',near=detail===0
  function vertex(p,n,u,v,c,l=1){
    pos.push(...p);norm.push(...n);uv.push(u,v)
    color.set(c).multiplyScalar(l);tint.push(color.r,color.g,color.b)
    return pos.length/3-1
  }
  const quad=(a,b,c,d)=>indices.push(a,b,c,a,c,d)
  function branch(a,b,ra,rb,c,segments=6) {
    const axis=new T.Vector3(...b).sub(new T.Vector3(...a)).normalize()
    const rot=new T.Quaternion().setFromUnitVectors(up,axis)
    let i=pos.length/3
    for(let k=0;k<=segments;k++){
      const t=k*Math.PI*2/segments
      const n=new T.Vector3(Math.cos(t),0,Math.sin(t)).applyQuaternion(rot)
      const m=n.toArray(),l=.84+rand()*.24
      vertex(a.map((x,j)=>x+m[j]*ra),m,-2,0,c,l)
      vertex(b.map((x,j)=>x+m[j]*rb),m,-2,0,c,l*1.1)
      if(k)quad(i-2,i-1,i+1,i)
      i+=2
    }
  }
  function spray(x,y,z,angle,tilt,w,h,l,cluster=false){
    const u=Math.cos(angle),v=Math.sin(angle),s=Math.sin(tilt),c=Math.cos(tilt)
    const base=pos.length/3,offset=cluster?.501:.001
    const bent=detail===2?1:2
    const turn=detail===2?0:(rand()-.5)*1.05
    for(const j of [0,1])for(let k=0;k<=bent;k++){
      const t=k/bent-.5,side=t*w,cupping=(1-4*t*t)*.19*w
      const normal=new T.Vector3(u*.52+t*v,.79+s*.25,v*.52-t*u).normalize()
      vertex([x+side*v+(j*h*s+cupping)*u,y+j*h*c+side*turn,z-side*u+(j*h*s+cupping)*v],
        normal.toArray(),offset+.248+t*.49,.006+.988*j,'#f5fff4',l*(.41+j*.72))
      if(j&&k)quad(base+k-1,base+k,base+k+1+bent,base+k+bent)
    }
  }
  if(palm){
    const spine=y=>[.031*y-.018*Math.sin(y),y,.12*Math.sin(y*.39)]
    const height=7.44,count=near?39:detail===1?8:2
    const rad=t=>.285-.074*t+.068*Math.sin(t*Math.PI)**2+.12*Math.exp(-27*t)
    for(let i=0;i<count;i++){
      const t=i/count,f=(i+1)/count
      branch(spine(height*t),spine(height*f),rad(t),rad(f),t<.075?'#bcb9a6':t>.8?'#788355':i%4===0?'#837965':'#948774',near?11:6)
      if(near)branch(spine(height*f-.016),spine(height*f),rad(f)+.002,rad(f)+.004,'#6d6756',11)
    }
    branch(spine(height),spine(8.73),.229,.144,'#859a41',8)
    const n=detail===2?11:17
    for(let i=0;i<n;i++){
      const a=i*2.39996+rand()*.18,dx=Math.cos(a),dz=Math.sin(a)
      const k=i/n,len=(2.25+rand()*.98+1.92*k)*(k>.72?.8:1)
      const end=3.12-k*6.49,drop=.85+rand()*.84
      const at=(t,d=0,bend=0)=>[.24+dx*t*len-dz*d,8.65-.58*k+end*t+drop*4*t*(1-t)-bend,-.02+dz*t*len+dx*d]
      const green=k<.22?'#80a448':k<.51?'#548039':k<.84?'#30632f':'#576938'
      const steps=near?9:detail===1?6:3
      for(let j=0;j<steps;j++){
        const t=j/steps,f=(j+1)/steps
        branch(at(t),at(f),.049-.041*t,.049-.041*f,'#78883f',3)
      }
      const segments=near?54:detail===1?26:8
      for(let j=0;j<segments;j++)for(const side of [-1,1]){
        const t=.09+.9*j/segments+rand()*.005
        const fan=(.17+.71*Math.pow(Math.max(0,Math.sin(Math.PI*t)),.75))*(.78+rand()*.32)
        const fall=(.47+k*.51+rand()*.46)*fan
        const angle=.075+rand()*.105
        const half=near?.011:detail===1?.022:.075
        const index=pos.length/3
        const light=(.72+rand()*.48)*(1.18-.29*k)
        const normal=new T.Vector3(dx*(t-.4)-dz*side*.63,1, dz*(t-.4)+dx*side*.63).normalize().toArray()
        for(const f of near?[0,.48,1]:[0,1]){
          const d=fan*side*f
          for(const dir of [-1,1]){
            const v=t+angle*f+dir*half*(1-.88*f*f)
            vertex(at(v,d,fall*f*f-.065*Math.sin(Math.PI*f)),normal,-1,0,green,light*(.77+f*.35))
          }
        }
        quad(index,index+1,index+3,index+2)
        if(near)quad(index+2,index+3,index+5,index+4)
      }
    }
  }else{
    if(!shrub){
      branch([0,-.06,0],[.073,2.6,.12],.35,.23,'#68614e',near?12:6)
      branch([.073,2.6,.12],[-.14,5,.23],.24,.093,'#615947')
      if(near)for(let i=0;i<8;i++)branch([0,.53,0],[Math.cos(i)*.61,-.03,Math.sin(i)*.6],.161,.053,'#635948')
    }
    if(detail===2){
      const s=shrub?.31:1
      for(const a of [0,1.57,2.36])spray(-Math.cos(a)*s,shrub?-.26:1.12,-Math.sin(a)*s,a,.22,s*10.3,s*8.85,.92,true)
      if(!shrub)spray(-3.87,5.4,0,0,1.49,10,8.5,1,true)
    }else for(let i=0;i<(shrub?9:19);i++){
      const a=2.399*i,dx=Math.cos(a),dz=Math.sin(a)
      const r=shrub?rand()*.9:i<13?1.58+rand()*1.38:rand()*1.81
      const x=dx*r,y=shrub?.29+rand()*.44:4.37+rand()*1.9+(i>=13?1.41:0),z=dz*r
      const s=shrub?.38:.75+rand()*.32
      const light=(shrub?1.13:.69+(y-3.5)*.142)*(.7+rand()*.48)
      if(!shrub){
        const elbow=[x*.64,2.41+(y-2.36)*.36,z*.46]
        branch([.06,2.34+rand()*.82,.1],elbow,.148,.096,'#68604c')
        branch(elbow,[x,y,z],.1,.044,'#5e5845')
      }
      // Short shoots carry smaller fans. Random bank and a crease avoid a stack of flat discs.
      for(let j=0;j<(near?8:5);j++){
        const angle=a+j*2.4,ux=Math.cos(angle),uz=Math.sin(angle),dy=rand()*1.94-.91
        const xx=x+s*ux,yy=y+s*dy,zz=z+s*uz
        if(!shrub&&near)branch([x,y,z],[xx,yy,zz],.037,.011,'#66583f',4)
        const lum=light*(.86+dy*.24)
        spray(x-s*ux*.36,y-1.08*s,z-s*uz*.36,angle,.16+rand()*.92,3.17*s,2.94*s,lum*.83,true)
        if(near||j%2===1)for(let k=0;k<(near?3:1);k++){
          const dir=angle+.94*(k-1)+rand()-.5
          spray(xx,yy,zz,dir,.41+rand()*1.86,s*(1.57+.91*rand()),s*(1.41+.64*rand()),lum*(.91+rand()*.37))
        }
      }
    }
  }
  const g=new T.BufferGeometry()
  for(const [k,a,n] of [['position',pos,3],['normal',norm,3],['uv',uv,2],['color',tint,3]])g.setAttribute(k,new T.Float32BufferAttribute(a,n))
  g.setIndex(indices)
  return g
}

export function groves(scene,plants){
  const atlas=foliageAtlas()
  const leaves=new T.MeshLambertMaterial({map:atlas,vertexColors:true,side:T.DoubleSide,alphaTest:.44})
  const wood=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  function withBark(material){
    material.onBeforeCompile=s=>{
      s.uniforms.grit={value:surfaceNoise()}
      s.vertexShader='varying vec4 sprig;\n'+s.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nsprig=vec4(position,uv.x);')
      s.fragmentShader='uniform sampler2D grit; varying vec4 sprig;\n'+s.fragmentShader
      s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',
        `#ifdef USE_MAP
          if(sprig.w>=0.)diffuseColor*=texture2D(map,vMapUv);
         #endif
         if(sprig.w< -1.5){
          vec2 bark=vec2(sprig.x+sprig.z*.64,sprig.y);
          vec3 grain=texture2D(grit,bark*vec2(1.16,.161)).rgb-.5;
          vec3 marks=texture2D(grit,bark*vec2(.121,.21)).rgb-.5;
          diffuseColor.rgb*=.91+dot(grain,vec3(.44,.28,.26))+dot(marks,vec3(.17,.25,.39));
         }`)
      s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',
        '#include <normal_fragment_begin>\nif(sprig.w>=-1.)normal*=faceDirection;')
    }
    return material
  }
  withBark(leaves)
  withBark(wood)
  const depth=withBark(new T.MeshDepthMaterial({map:atlas,alphaTest:.44,depthPacking:T.RGBADepthPacking,side:T.DoubleSide}))
  const dummy=new T.Object3D(),col=new T.Color(),groups=[]
  for(const kind of ['palm','canopy','shrub']){
    const items=plants.filter(t=>t.kind===kind)
    for(const t of items){
      dummy.position.set(t.x,t.y,t.z);dummy.rotation.y=t.angle
      const vary=kind==='canopy'?.19:kind==='shrub'?.12:0
      dummy.scale.set(t.size*(1+vary*Math.sin(t.x)),t.size*(1+vary*Math.cos(t.z)),t.size*(1+vary*Math.sin(t.z*2)))
      dummy.updateMatrix();t.matrix=dummy.matrix.clone()
    }
    const meshes=[0,1,2].map(detail=>{
      const mesh=new T.InstancedMesh(tree(kind,detail),kind==='palm'?wood:leaves,items.length)
      mesh.frustumCulled=false;mesh.castShadow=detail<2;mesh.receiveShadow=detail<2
      if(kind!=='palm')mesh.customDepthMaterial=depth
      mesh.name=kind+' · LOD '+detail
      scene.add(mesh)
      return mesh
    })
    groups.push({kind,items,meshes})
  }
  const last=new T.Vector3(1e6,0,0)
  function updateTrees(camera){
    if(last.distanceTo(camera.position)<6)return
    last.copy(camera.position)
    for(const {kind,items,meshes} of groups){
      for(const m of meshes)m.count=0
      for(const t of items){
        const d2=(t.x-last.x)**2+(t.z-last.z)**2+last.y**2
        const m=meshes[d2<(kind==='palm'?62:41)**2?0:d2<(kind==='palm'?165:104)**2?1:2]
        const index=m.count++
        m.setMatrixAt(index,t.matrix)
        m.setColorAt(index,col.setRGB(t.tone,t.tone,t.tone))
      }
      for(const mesh of meshes){
        mesh.instanceMatrix.needsUpdate=true
        if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
      }
    }
  }
  return {updateTrees,atlas}
}

export function forestCanopy(count,map){
  const pos=[],uv=[],idx=[],norm=[]
  for(const angle of [.1,1.7,3.08]){
    const dx=Math.cos(angle)*.5,dz=Math.sin(angle)*.5,flat=angle>3
    const i=pos.length/3
    for(const t of [0,1])for(const k of [-1,1]){
      pos.push(k*dx,flat?.54:t,k*dz+(flat?t-.5:0))
      uv.push(k===-1?.506:.994,t)
      norm.push(k*dx,.85,k*dz)
    }
    idx.push(i,i+1,i+3,i,i+3,i+2)
  }
  const g=new T.BufferGeometry()
  for(const [k,a,n] of [['position',pos,3],['normal',norm,3],['uv',uv,2]])g.setAttribute(k,new T.Float32BufferAttribute(a,n))
  g.setIndex(idx)
  const m=new T.MeshLambertMaterial({side:T.DoubleSide,map,alphaTest:.38})
  m.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal *= faceDirection;')
  }
  return new T.InstancedMesh(g,m,count)
}
