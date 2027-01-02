import * as T from 'three'
import {Reflector} from 'three/addons/objects/Reflector.js'
import {lake,basin,bridge,pier,byId} from './campus.js'
import {model,rectangle} from './arch-model.js'
import {canvasTexture,nightValue} from './art.js'
import {yaw,rect,dist,interp,xy,rng,segmentSq,pointIn} from './geo.js'
import {archLevel,deck} from './navigation.js'

export function lakeWater(scene) {
  const geo=new T.ShapeGeometry([lake,basin].map(p=>new T.Shape(p.map(([x,z])=>new T.Vector2(x,-z)))))
  const size=matchMedia('(pointer:coarse)').matches?384:768
  const water=new Reflector(geo,{textureWidth:size,textureHeight:size,multisample:0,clipBias:.0004,shader:{
    uniforms:{...Reflector.ReflectorShader.uniforms,time:{value:0},night:{value:0},mirror:{value:1}},
    vertexShader:`uniform mat4 textureMatrix;
      varying vec4 vUv;
      varying vec3 pos;
      void main(){
        vUv=textureMatrix*vec4(position,1.);
        pos=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec4 vUv;
      varying vec3 pos;
      uniform sampler2D tDiffuse;
      uniform float time,night,mirror;
      float wave(vec2 p){
        return sin(p.y*7.1+p.x*1.3+sin(p.x*2.1+time)*1.4+time*1.6)*.13+
          sin(p.y*11.8-p.x*2.62+sin(p.x*3.9)*1.2-time*1.94)*.065+
          sin(p.x*7.3+p.y*19.7+sin(p.y*3.3-time*.44)*2.1+time*1.5)*.04+
          sin(p.x*16.5-p.y*35.9+sin(p.x*7.2-time)*2.8-time*2.36)*.02;
      }
      void main(){
        vec2 p=pos.xz;
        vec3 eye=normalize(cameraPosition-pos);
        float w=wave(p);
        vec3 normal=normalize(vec3(wave(p+.27)*.089,1.,w*.16));
        float glint=pow(max(0.,dot(normal,normalize(eye+normalize(vec3(-.8,.65,.6))))),195.);
        float fresnel=pow(1.-max(0.,dot(normal,eye)),3.);
        vec2 uv=vUv.xy/max(.001,vUv.w)+normal.xz*vec2(.026,.045);
        vec3 hue=mix(vec3(.043,.224,.215),vec3(.015,.057,.088),night);
        vec3 sky=mix(vec3(.25,.55,.72),vec3(.043,.095,.19),night);
        vec2 edge=min(uv,1.-uv);
        float coverage=smoothstep(0.,.025,min(edge.x,edge.y))*step(.001,vUv.w);
        vec3 reflection=mix(sky,texture2D(tDiffuse,clamp(uv,vec2(.002),vec2(.998))).rgb,mirror*coverage);
        vec3 col=mix(hue*(1.+w*.19),reflection,.32+.39*fresnel);
        col+=vec3(.99,.94,.84)*glint*.38*(1.-.7*night);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  }})
  water.userData.placeId='lake'
  water.rotation.x=-Math.PI/2
  water.position.y=-.91
  water.material.uniforms.night=nightValue
  const render=water.onBeforeRender
  const lastView=new T.Quaternion(),lastPosition=new T.Vector3(),lastProjection=new T.Matrix4()
  let nextMirror=0,lastNight=-1,lastDraw=0
  water.onBeforeRender=function(renderer,sc,camera){
    const canMirror=renderer.capabilities.isWebGL2&&renderer.extensions.has('EXT_color_buffer_float')&&camera.position.y<135&&Math.hypot(camera.position.x,camera.position.z-220)<300
    water.material.uniforms.mirror.value=canMirror?1:0
    if(!canMirror)return
    const t=performance.now(),rotation=Math.abs(lastView.dot(camera.quaternion))
    const travel=lastPosition.distanceToSquared(camera.position)
    // Ripples still animate in the shader. Reproject after ~1 degree or 40 cm of motion.
    const due=t>=nextMirror&&(rotation<.99996||travel>.16||t-lastDraw>=500)
    if(due||rotation<.9962||travel>9||lastNight!==nightValue.value||!lastProjection.equals(camera.projectionMatrix)){
      render.call(this,renderer,sc,camera)
      lastView.copy(camera.quaternion)
      lastPosition.copy(camera.position)
      lastProjection.copy(camera.projectionMatrix)
      lastNight=nightValue.value
      // Slow reflections must leave time for normal frames even if they already took 32 ms.
      const end=performance.now()
      lastDraw=end
      nextMirror=Math.max(t+32,end+Math.min(40,2*(end-t)))
    }
  }
  scene.add(water)
  return {mesh:water,update(t){water.material.uniforms.time.value=t}}
}
const ivory='#f7f5e9', trim='#cacac0', steel='#748c96'
function rail(m,a,b,y0,y1,stone=false,collision=true){
  const len=dist(a,b),n=Math.ceil(len/2.5)
  const ends=(p,y)=>[p[0],y,p[1]]
  for(let i=0;i<=n;i++){
    const [x,z]=interp(a,b,i/n),y=y0+(y1-y0)*i/n
    m.box(x,y,z,.175,1.03,.175,ivory)
    m.box(x,y+1.02,z,.225,.105,.225,trim)
    m.box(x,y+1.115,z,.15,.08,.15,ivory)
  }
  for(const h of [.14,.34,.84,.95])m.beam(ends(a,y0+h),ends(b,y1+h),.105,.105,h>.4?ivory:trim)
  if(stone)for(let i=0;i<n;i++){
    const [x,z]=interp(a,b,(i+.5)/n)
    m.box(x,(y0+y1)/2+.34,z,.12,.5,.12,ivory)
  }
  if(collision)m.solid(rect(...interp(a,b,.5),len,.19,Math.atan2(b[1]-a[1],b[0]-a[0])))
}
function pavilion(ctx){
  const m=model(ctx,'pavilion',[40,236])
  m.box(0,-.24,0,12.3,.38,12.2,'#b1a58e')
  for(const x of [-5.4,0,5.4])for(const z of [-5.4,0,5.4]){
    m.post(x,-1.24,z,.234,1.02,'#6d695f')
    m.post(x,-.53,z,.36,.36,'#817c70')
  }
  for(const s of [-1,1]){
    rail(m,[-6,s*5.94],[6,s*5.94],.14,.14,true)
    rail(m,[6,s*5.94],[6,s*1.88],.14,.14,true)
  }
  rail(m,[-6,5.94],[-6,-5.94],.14,.14,true)
  for(let i=0;i<8;i++){
    const a=(i+.5)*Math.PI/4,b=a+Math.PI/4
    const at=(angle,r,y)=>[r*Math.cos(angle),y,r*Math.sin(angle)]
    const [x,,z]=at(a,4.12,0)
    m.post(x,.14,z,.19,4.51,ivory)
    m.post(x,.14,z,.31,.52,trim)
    m.post(x,4.15,z,.29,.45,trim)
    m.solid(rect(x,z,.5,.5))
    m.beam(at(a,4.1,4.52),at(b,4.1,4.52),.3,.29,ivory)
    m.beam(at(a,4.12,3.92),at(b,4.12,3.92),.105,.095,ivory)
    for(let j=1;j<8;j++) {
      const [px,pz]=interp([x,z],[4.12*Math.cos(b),4.12*Math.sin(b)],j/8)
      m.box(px,3.9,pz,.061,.53,.061,ivory)
    }
    m.face(at(a,5.25,4.69),at(b,5.25,4.69),[0,7.44,0],null,i%2?'#a3b7bb':'#93a9af')
    m.beam(at(a,5.27,4.75),[0,7.53,0],.17,.17,ivory)
    m.beam(at(a,5.25,4.67),at(b,5.25,4.67),.16,.17,ivory)
    for(let k=1;k<6;k++)m.beam(at(a,5.25-k*.8,4.72+k*.418),at(b,5.25-k*.8,4.72+k*.418),.041,.041,steel)
    if(i!==7){
      m.beam(at(a,3.82,.58),at(b,3.82,.58),.42,.18,trim)
      const p=at(a,3.82,0),q=at(b,3.82,0)
      m.solid(rect((p[0]+q[0])/2,(p[2]+q[2])/2,2.88,.39,(a+b)/2+Math.PI/2))
    }
  }
  m.post(0,7.39,0,.105,.74,ivory)
  m.finish()
  const path=model(ctx,'pavilion',[0,0],-yaw)
  for(let i=1;i<pier.length;i++){
    const a=pier[i-1],b=pier[i],angle=Math.atan2(b[1]-a[1],b[0]-a[0])
    const [x,z]=interp(a,b,.5)
    path.box(x,-.15,z,dist(a,b)+.15,.29,3.22,'#c4beb0',angle)
    if(pointIn(lake,...a))for(const k of [-1,1])
      path.post(a[0]-Math.sin(angle)*k,-1.34,a[1]+Math.cos(angle)*k,.17,1.2,'#6d7067')
    path.post(...[a[0],-.16,a[1]],1.6,.30,'#c4beb0')
    for(const k of [-1,1]){
      const side=q=>[q[0]-k*1.51*Math.sin(angle),q[1]+k*1.51*Math.cos(angle)]
      rail(path,side(a),side(b),.14,.14,false,false)
    }
  }
  path.finish()
}
function causeway(ctx){
  const m=model(ctx,'bridge',[0,0],-yaw)
  const angle=Math.atan2(bridge[1][1]-bridge[0][1],bridge[1][0]-bridge[0][0])
  function strip(t,s){
    const a=interp(...bridge,t)
    return [a[0]-s*Math.sin(angle),a[1]+s*Math.cos(angle)]
  }
  for(let i=0;i<24;i++){
    const l=i/24,r=(i+1)/24
    const a=strip(l,0),b=strip(r,0)
    const ya=archLevel(...a),yb=archLevel(...b)
    const v=(t,y,s)=>{const [x,z]=strip(t,s);return [x,y,z]}
    m.face(v(l,ya,-2.1),v(l,ya,2.1),v(r,yb,2.1),v(r,yb,-2.1),'#c8bba4')
    for(const sign of [-1,1]){
      const soffit=t=>-1.19+2.23*Math.sqrt(Math.max(0,1-((t-.5)/.177)**2))
      const al=soffit(l),ar=soffit(r)
      m.face(v(l,ya,2.1*sign),v(l,al,2.1*sign),v(r,ar,2.1*sign),v(r,yb,2.1*sign),'#948e80')
      m.face(v(l,al,2.13*sign),v(l,al+.195,2.13*sign),v(r,ar+.195,2.13*sign),v(r,ar,2.13*sign),ivory)
      if(sign===1)m.face(v(l,al,-2.1),v(l,al,2.1),v(r,ar,2.1),v(r,ar,-2.1),'#747165')
      rail(m,strip(l,sign*2.05),strip(r,sign*2.05),ya,yb,false)
    }
  }
  m.finish()
}
function embankment(ctx){
  const m=model(ctx,'',[0,0],-yaw),random=rng(9234)
  const nearSpan=([x,z])=>segmentSq(...bridge,x,z)<10||pier.slice(1).some((p,i)=>segmentSq(pier[i],p,x,z)<6)
  for(const shore of [lake,basin])for(let i=0;i<shore.length;i++){
    const a=shore[i],b=shore[(i+1)%shore.length],l=dist(a,b)
    const angle=Math.atan2(b[1]-a[1],b[0]-a[0])
    const [x,z]=interp(a,b,.5)
    m.box(x,-1.28,z,l+.11,1.26,.23,'#696755',angle)
    const n=Math.ceil(l/1.24)
    for(let j=0;j<n;j++){
      const [u,v]=interp(a,b,(j+.5)/n)
      const col=['#958d7e','#978e7c','#8c8071','#a49882'][Math.floor(random()*4)]
      m.box(u,-.18,v,l/n-.012,.267,.36,col,angle)
      for(let r=0;r<3;r++){
        const [p,q]=interp(a,b,(j+(r%2?.26:.5))/n)
        m.box(p,-.43-r*.249,q,l/n-.023,.236,.286,['#716b5c','#9d9585','#7f7a6a','#746d5f'][Math.floor(random()*4)],angle)
      }
    }
    if(shore!==lake||i<11||i>57)continue
    const count=Math.max(1,Math.round(l/3.2))
    for(let j=0;j<count;j++){
      const p=interp(a,b,j/count)
      if(nearSpan(p)||dist(p,byId.lake.entry)<2.4)continue
      m.post(p[0],0,p[1],.088,.72,'#d6d6cb')
      m.post(p[0],.67,p[1],.101,.083,'#e4e4db')
      m.solid(rect(...p,.165,.165))
    }
  }
  m.finish()
}
function clockTower(ctx) {
  const m=model(ctx,'clock',xy(48.68,-196.31))
  m.box(0,8.7,0,5.74,7.9,5.74,'#eeece2')
  for(const k of [-1,1])for(const j of [-1,1])m.box(2.88*k,8.7,2.88*j,.62,15.06,.62,ivory)
  for(const h of [15.45,16.5,17.8,23.29])m.box(0,h,0,6.18,.42,6.18,ivory)
  for(let i=0;i<4;i++){
    const r=i*Math.PI/2,s=Math.sin(r),c=Math.cos(r)
    for(const h of [9.84,12.75]){
      m.box(2.9*s,h,2.9*c,1.29,2.01,.14,'#456078',-r)
      m.box(2.99*s,h,2.99*c,.09,2.01,.12,trim,-r)
    }
    m.box(2.72*s,18.05,2.72*c,.48,5.3,.66,'#1e4265',-r)
    m.box(2.72*s,20.39,2.72*c,5.4,.51,.66,'#1e4265',-r)
    if(typeof document==='undefined')continue
    const map=canvasTexture(256,256,g=>{
      g.translate(128,128)
      for(const [color,size] of [['#153967',126],['#faf9e6',103]]){
        g.fillStyle=color;g.beginPath();g.arc(0,0,size,0,Math.PI*2);g.fill()
      }
      g.fillStyle='#133964'
      for(let k=0;k<12;k++){
        g.rotate(Math.PI/6);g.fillRect(-5,-99,10,22)
      }
      g.rotate(-.8);g.fillRect(-6,-58,12,65)
      g.rotate(2);g.fillRect(-4,-86,8,99)
    })
    const dial=new T.Mesh(new T.PlaneGeometry(4.56,4.56),new T.MeshLambertMaterial({map,alphaTest:.45,emissive:0x181713}))
    dial.position.set(s*3.11,20.62,c*3.11);dial.rotation.y=r
    m.group.add(dial)
  }
  m.finish()
}
function signs(ctx) {
  const m=model(ctx,'')
  function sign(id,text,u,v,angle,w=3.7) {
    const x=u,z=v,y=ctx.groundHeightAt(...xy(u,v))
    m.post(x,y,z,.074,3.48,'#324849')
    m.post(x,y,z,.18,.29,'#4a5050')
    m.solid(rect(x,z,.25,.25))
    m.box(x,y+2.38,z,w,.82,.095,'#1b4941',angle)
    m.box(x,y+3.18,z,w+.06,.051,.12,'#dcc885',angle)
    const name=ctx.label(text,w-.3,.6,{color:'#fffbea',font:'"Microsoft YaHei", sans-serif'})
    name.position.set(x-.066*Math.sin(angle),y+2.8,z+.066*Math.cos(angle))
    name.rotation.y=-angle;name.userData.placeId=id
    m.group.add(name)
  }
  sign('north','北 门',-39.5,-276,Math.PI,3.2)
  sign('north','致远路',-39.5,-276,0,3.2)
  sign('admin','行政楼  →',-253,170.9,Math.PI/2,4.2)
  sign('lake','日月湖  ↑',-81,154,Math.PI/2)
  sign('library','图书馆  ↑',93,134,Math.PI/2)
  sign('teaching','教学楼  ↑',68,110,0)
  sign('gym','←  体育馆',-51,-140,0)
  sign('canteen','食 堂  →',-34,-136,0)
  sign('dorm1','学生公寓',39,-117,Math.PI,4.2)
  sign('track','田径场',-175,142,0)
  sign('pool','游泳池',-57,16,0)
  m.finish()
}
export function buildLakeside(ctx){
  pavilion(ctx);causeway(ctx);embankment(ctx);clockTower(ctx);signs(ctx)
}
