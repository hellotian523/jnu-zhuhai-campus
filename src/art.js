import * as T from 'three'
import {rng,clamp} from './geo.js'

export function canvasTexture(w,h,draw) {
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  draw(canvas.getContext('2d'),w,h)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  return map
}
export function label(text,width,height,opts={}) {
  if(typeof document==='undefined')return new T.Object3D()
  const w=clamp(Math.ceil(width/height*128),256,2048)
  const map=canvasTexture(w,128,(c,w,h)=>{
    if(opts.bg){c.fillStyle=opts.bg;c.fillRect(0,0,w,h)}
    c.textAlign='center'; c.textBaseline='middle'
    c.font=(opts.weight||700)+' 102px '+(opts.font||'KaiTi, STKaiti, "Microsoft YaHei", sans-serif')
    c.shadowColor='#311d1370';c.shadowBlur=2;c.shadowOffsetY=3
    c.fillStyle=opts.color||'#f9d780'
    c.fillText(text,w/2,68,w*.97)
  })
  const mesh=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshLambertMaterial({
    map,alphaTest:.14,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2
  }))
  return mesh
}

export function plane(scene,map,x,z,w,d,y,angle=0,id='') {
  const mesh=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshLambertMaterial({map}))
  mesh.rotation.order='YXZ'
  mesh.rotation.set(-Math.PI/2,-angle,0)
  mesh.position.set(x,y,z)
  mesh.receiveShadow=true
  mesh.userData.placeId=id
  scene.add(mesh)
  return mesh
}
export function shape(poly) {
  const geo=new T.ShapeGeometry(new T.Shape(poly.map(([x,z])=>new T.Vector2(x,-z))))
  return geo.rotateX(-Math.PI/2)
}
export function grain(c,w,h,seed=31,amount=9){
  const r=rng(seed)
  const data=c.getImageData(0,0,w,h)
  for(let i=0;i<data.data.length;i+=4){
    const v=(r()-.5)*amount
    data.data[i]+=v;data.data[i+1]+=v;data.data[i+2]+=v
  }
  c.putImageData(data,0,0)
}
export const nightValue={value:0}
export function daylight(scene,renderer){
  const hemi=new T.HemisphereLight(0xf0f7ff,0xe1d9cf,1.56)
  const sun=new T.DirectionalLight(0xfff1d4,2.2)
  sun.castShadow=true
  const compact=window.matchMedia('(pointer:coarse)').matches
  sun.shadow.mapSize.setScalar(compact?1536:3072)
  const sc=sun.shadow.camera
  Object.assign(sc,{near:1,far:550,left:-115,right:115,top:115,bottom:-115})
  sc.updateProjectionMatrix()
  sun.shadow.bias=-.00018
  sun.shadow.normalBias=.06
  sun.shadow.radius=2
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate=false
  const focus=sun.target
  scene.add(hemi,sun,focus)
  scene.fog=new T.FogExp2(0xddeeff,.00142)
  const stars=new T.BufferGeometry()
  const points=[],rand=rng(414)
  for(let i=0;i<1650;i++){
    const h=rand(),a=rand()*Math.PI*2,r=1850*Math.sqrt(1-h*h)
    points.push(Math.cos(a)*r,h*1850,Math.sin(a)*r)
  }
  stars.setAttribute('position',new T.Float32BufferAttribute(points,3))
  const sparkle=new T.Points(stars,new T.PointsMaterial({size:1.15,sizeAttenuation:false,fog:false,color:0xc5ebff}))
  scene.add(sparkle)
  const sky=new T.Mesh(new T.SphereGeometry(2600,48,24),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:{night:nightValue},
    vertexShader:`varying vec3 vDir;
      void main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 vDir;
      uniform float night;
      float hash(vec2 p){
        vec3 p3=fract(p.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);
      }
      float n(vec2 p){
        vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      void main(){
        vec3 d=normalize(vDir);
        float v=clamp(d.y,0.,1.);
        vec3 sun=normalize(vec3(-.89,1.07,.28));
        float s=max(dot(sun,d),0.);
        vec3 base=mix(vec3(.655,.801,.939),vec3(.016,.143,.587),pow(v,.29));
        base+=vec3(.36,.30,.22)*pow(s,14.);
        vec2 p=d.xz/max(.06,d.y+.04)*1.35+vec2(3.2,5.);
        float f=n(p)*.48+n(p*2.3)*.23+n(p*4.8)*.13+n(p*10.8)*.079+n(p*22.)*.044+n(p*43.)*.025+n(p*94.)*.012;
        float cloud=smoothstep(.618,.749,f)*smoothstep(.05,.22,v);
        base=mix(base,mix(vec3(.69,.793,.89),vec3(1.,.99,.963),smoothstep(.54,.77,f)),cloud);
        base+=vec3(1.,.97,.91)*(smoothstep(.9996,.9998,s)+.42*pow(s,160.));
        vec3 deep=mix(vec3(.062,.14,.224),vec3(.003,.011,.052),pow(v,.37));
        deep+=vec3(.018,.024,.03)*cloud;
        deep+=vec3(.84,.93,1.)*(smoothstep(.99967,.99979,s)+.13*pow(s,195.));
        gl_FragColor=vec4(mix(base,deep,night),1.);
        #include <colorspace_fragment>
      }`
  }))
  sky.renderOrder=-100
  scene.add(sky)
  const last=new T.Vector3(1e5,0,1e5)
  function update(camera,night,force=false){
    sky.position.copy(camera.position);sparkle.position.copy(camera.position)
    if(nightValue.value!==Number(night)||force){
      nightValue.value=Number(night)
      hemi.intensity=night?.43:1.67
      hemi.color.set(night?0x9dbcec:0xdcecfe)
      hemi.groundColor.set(night?0x5b779c:0xd9e1ed)
      sun.color.set(night?0x87acee:0xfff8ee)
      sun.intensity=night?.45:3.63
      scene.fog.color.set(night?0x254565:0xddeeff)
      sparkle.visible=night
    }
    const high=camera.position.y>110
    scene.fog.density=high?.00036:night?.00215:.00068
    if(force||last.distanceTo(camera.position)>36){
      last.copy(camera.position)
      focus.position.copy(camera.position);focus.position.y=0
      sun.position.copy(focus.position).add(new T.Vector3(-178,214,56))
      const r=high?550:92
      Object.assign(sc,{left:-r,right:r,top:r,bottom:-r,far:high?1100:550,near:high?-300:1})
      sc.updateProjectionMatrix()
      renderer.shadowMap.needsUpdate=true
    }
  }
  return update
}
