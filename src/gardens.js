import * as T from 'three'
import {model,rectangle} from './arch-model.js'
import {rng,xy} from './geo.js'
import {canvasTexture} from './art.js'

function hedgeMaterial(){
  const map=canvasTexture(512,512,c=>{
    const r=rng(1279)
    c.fillStyle='#434343';c.fillRect(0,0,512,512)
    for(let i=0;i<10600;i++){
      const x=r()*512,y=r()*512,l=118+r()*135
      c.fillStyle='rgb('+l+','+l+','+l+')'
      const a=r()*Math.PI,w=2+r()*3,h=4+r()*8
      for(const u of [x,x+(x<256?512:-512)])for(const v of [y,y+(y<256?512:-512)]){
        if(u< -14||u>526||v< -14||v>526)continue
        c.beginPath();c.ellipse(u,v,w,h,a,0,Math.PI*2);c.fill()
      }
    }
  })
  map.wrapS=map.wrapT=T.RepeatWrapping
  const material=new T.MeshLambertMaterial({map})
  material.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace('#include <uv_vertex>',`
      #include <uv_vertex>
      vec3 p=(instanceMatrix*vec4(position,1.)).xyz;
      vMapUv=(abs(normal.y)>.56?p.xz:vec2(p.x+p.z,p.y))*.38;
    `)
  }
  return material
}

export function gardens(ctx){
  const m=model(ctx,''),random=rng(1681)
  const clipped=[],round=[],globes=[]
  function hedge(x,z,w,d,h=.64,c='#7ba737',base=0){
    m.solid(rectangle(x-w*.5,z-d*.5,x+w*.5,z+d*.5))
    const n=Math.max(1,Math.ceil(Math.max(w,d)/1.38))
    for(let i=0;i<n;i++){
      const t=(i+.5)/n-.5,size=.94+random()*.1
      const u=x+(w>d?t*w:0),v=z+(d>=w?t*d:0)
      const y=ctx.groundHeightAt(...xy(u,v))
      clipped.push([u,y+base+h*size*.5,v,w>d?w/n+.045:w*size,h*size+.06,d>=w?d/n+.045:d*size,c])
    }
  }
  function bush(u,v,r,base=0,color='#9dbe47'){
    base+=ctx.groundHeightAt(...xy(u,v))
    m.post(u,base,v,.09,.48,'#695b49')
    round.push([u,base+.56*r,v,r,.58*r,r,color])
    m.solid(rectangle(u-r*.78,v-r*.78,u+r*.78,v+r*.78))
  }
  function planter(x,z,w,d){
    m.box(x,0,z,w,.43,d,'#d1d1cc')
    m.box(x,.43,z,w+.08,.083,d+.08,'#f3eee2')
    m.box(x,.51,z,w-.29,.08,d-.29,'#554833')
    hedge(x,z,w-.31,d-.31,.32,'#618d36',.55)
  }
  // A02, photos 3 and 6. The trim pattern is estimated from the visible garden axes.
  for(const [x,w] of [[-203,44],[-171.8,8.3],[-161,6],[-129.9,42]]){
    hedge(x,173.6,w,1.08,.54,'#82b13b')
    hedge(x,207.6,w,1.12,.52,'#658a32')
    for(const side of [-1,1])hedge(x+side*(w-.93)/2,190.6,.92,33.14,.51)
    if(w>20){
      for(const z of [182,199])hedge(x,z,w-9.3,1.45,.59,'#874746')
      for(const side of [-1,1])hedge(x+side*(w-10.55)/2,190.5,1.26,16.3,.6,'#834542')
      for(const side of [-1,1])bush(x+side*6,190,1.72)
    }
  }
  for(const x of [-181.7,-151.8])for(const z of [179,192,204]){
    const floor=ctx.groundHeightAt(...xy(x,z))
    m.post(x,floor,z,.046,3.2,'#364448')
    m.post(x,floor,z,.144,.44,'#26323d')
    m.solid(rectangle(x-.18,z-.18,x+.18,z+.18))
    for(const sign of [-1,1]){
      const y=floor+(sign<0?2.68:3.45)
      m.beam([x,y-.42,z],[x+.46*sign,y-.13,z],.05,.055,'#353d41')
      globes.push([x+.46*sign,y,z,.153,.153,.153,'#ffe7a0'])
    }
  }
  for(const [x,z,w,d] of [[56,-184,5.2,4],[64,-181,4.9,4.6],[61,-168,4.8,8.4],[72,-164,4.6,10.8],[84,-165,4.4,10.6],[94,-167,4,13]]){
    planter(x,z,w,d)
    for(const f of [-1,1])bush(x,z+f*d*.24,1.29,.74)
  }
  for(const sign of [-1,1]){
    const x=75+sign*14.8
    for(const z of [62,100])hedge(x,z,12.75,1.21,.57)
    hedge(x+sign*5.84,81,1.02,37,.59,'#719534')
    hedge(x-sign*5.84,81,1.02,37,.49,'#84403d')
    for(let i=0;i<4;i++)bush(x,68+i*8,1.34)
    for(const center of [13,130.8]){
      const u=center+sign*(center===13?13.65:18.65)
      planter(u,center===13?112.6:115.2,8.4,3.3)
      bush(u-2.4,center===13?112.6:115.2,1.31,.63)
      bush(u+1.78,center===13?112.6:115.2,1.18,.65)
    }
    for(let j=0;j<4;j++)bush(-77+4*j,-176+sign*19,1.45,0,j%2?'#c39c51':'#8eac3e')
    // M02 w1243376544 passes across the gym forecourt at two different angles.
    const end=sign<0?-79:-77
    hedge((end-60)/2,-176+sign*15.4,-60-end,.92,.49)
  }
  for(const [x,z] of [[-321,144],[-321,180],[-314,146],[-314,177],[-331,141],[-331,182]]){
    for(let j=0;j<5;j++)bush(x+random()*5,z+random()*3-1,1+random()*.62,0,'#688940')
  }
  // Keep the two walkways in front of the compound open.
  for(const [x,z,w] of [[-4,131,18],[31,131,22],[61,129,9],[97,127,12],[156,119,13]]){
    hedge(x,z,w,1.36,.45)
    for(let j=0;j<4;j++)bush(x+w*(.26-j*.18),z-1.24,.74+random()*.54)
  }
  // B17 shows a clipped hedge on the east side, interrupted at the cross path.
  for(const [v,length] of [[-19,72],[54,55],[100,15]])hedge(-132.9,v,1.2,length,1.15,'#507b33')
  m.finish()
  if(typeof document==='undefined')return
  const mat=hedgeMaterial()
  for(const [geo,items,material] of [[new T.BoxGeometry(),clipped,mat],[new T.SphereGeometry(1,16,10),round,mat],
    [new T.SphereGeometry(1,12,8),globes,new T.MeshLambertMaterial({emissive:0x503814})]]){
    const mesh=new T.InstancedMesh(geo,material,items.length)
    const t=new T.Object3D(),c=new T.Color()
    items.forEach(([x,y,z,w,h,d,col],i)=>{
      t.position.set(x,y,z);t.scale.set(w,h,d)
      t.updateMatrix()
      mesh.setMatrixAt(i,t.matrix)
      mesh.setColorAt(i,c.set(col).multiplyScalar(.89+random()*.33))
    })
    mesh.castShadow=mesh.receiveShadow=true
    m.group.add(mesh)
  }
}
