import * as T from 'three'
import {nightValue} from './art.js'
import {surfaceNoise} from './paving.js'

const reflection={value:null},hasImage={value:0}

// Sample the simulated campus itself. Never sample a framebuffer while drawing to it.
export function reflectionProbe(renderer,scene,water,camera,compact){
  const maps=[0,1].map(()=>new T.WebGLCubeRenderTarget(compact?128:256,{
    colorSpace:T.SRGBColorSpace,generateMipmaps:true,minFilter:T.LinearMipMapLinearFilter
  }))
  const probe=new T.CubeCamera(1.1,3400,maps[0])
  const last=new T.Vector3(1e6,0,0)
  let target=0,face=6,priorNight=-1
  return (force,indoor)=>{
    if(indoor||camera.position.y>90){
      hasImage.value=0;return
    }
    const different=priorNight!==nightValue.value
    if(different||face===6&&last.distanceTo(camera.position)>(compact?72:44)){
      last.copy(camera.position)
      probe.position.copy(last)
      probe.position.y=Math.max(3.35,probe.position.y)
      probe.updateMatrixWorld(true)
      probe.renderTarget=maps[target]
      priorNight=nightValue.value
      face=0
    }
    hasImage.value=reflection.value?1:0
    if(face===6)return
    const dest=maps[target],before=renderer.getRenderTarget()
    const visible=water.visible,shadow=renderer.shadowMap.needsUpdate
    water.visible=false
    renderer.shadowMap.needsUpdate=false
    const end=force?6:face+1
    // WebGL cube axes and camera orientation are set by Three's CubeCamera.
    if(probe.coordinateSystem!==renderer.coordinateSystem) {
      probe.coordinateSystem=renderer.coordinateSystem
      probe.updateCoordinateSystem()
    }
    for(;face<end;face++){
      dest.texture.generateMipmaps=face===5
      renderer.setRenderTarget(dest,face)
      renderer.render(scene,probe.children[face])
    }
    renderer.setRenderTarget(before)
    renderer.shadowMap.needsUpdate=shadow
    water.visible=visible
    if(face===6){
      reflection.value=dest.texture;hasImage.value=1;target=1-target
    }
  }
}

export function finishMaterial(mat,style=''){
  mat.customProgramCacheKey=()=>style?['blue','aqua'].includes(style)?'glazing-'+style:'glazing':'stone'
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{dayPhase:nightValue,noiseTile:{value:surfaceNoise()},envPicture:reflection,hasPicture:hasImage})
    s.vertexShader='varying vec3 modelPoint;\n'+s.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      vec4 loc=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        loc=instanceMatrix*loc;
      #endif
      modelPoint=(modelMatrix*loc).xyz;`)
    s.fragmentShader=`
      varying vec3 modelPoint;
      uniform sampler2D noiseTile;
      uniform samplerCube envPicture;
      uniform float hasPicture,dayPhase;
      float seeded(vec2 p){
        vec3 f=fract(p.xyx*vec3(.103,.117,.123));
        f+=dot(f,f.yzx+19.19);
        return fract((f.x+f.y)*f.z);
      }
    `+s.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 viewRay=modelPoint-cameraPosition;
        float d=length(viewRay);
        vec3 n=inverseTransformDirection(normal,viewMatrix);
        vec2 wall=mat2(.9464,-.323,.323,.9464)*modelPoint.xz;
        vec2 coord=abs(n.y)>.74?wall:vec2(wall.x+wall.y,modelPoint.y);
        vec3 fine=texture2D(noiseTile,coord*.258).rgb-.5;
        vec3 coarse=texture2D(noiseTile,coord*.046).rgb-.5;
        float base=1.-smoothstep(-.24,1.44,modelPoint.y+.32*coarse.g);
        float plaster=1.+dot(fine,vec3(.24,.047,.019))+dot(coarse,vec3(.055,.038,.043))-.24*base;
        float vertical=texture2D(noiseTile,coord*vec2(.178,.015)).g-.5;
        plaster+=vertical*(.041+.21*base);
        outgoingLight*=plaster;
        vec3 albedo=diffuseColor.rgb;
        float glassAmount=smoothstep(.016,.059,albedo.b-albedo.r)*(1.-smoothstep(.112,.31,albedo.r));
        if(glassAmount>.01){
          vec2 bay=${style?'vMapUv*4.':'vec2(coord.x/3.,coord.y/3.54)'};
          vec2 panel=fract(bay);
          float id=seeded(floor(bay)+floor(modelPoint.xz/50.));
          vec3 direction=reflect(viewRay/d,n);
          float edge=1.-abs(dot(n,viewRay/d));
          direction.xz+=.009*(id-.5)+.006*fine.bg;
          vec3 approximate=mix(vec3(.046,.094,.065),vec3(.34,.58,.87),smoothstep(-.11,.24,direction.y));
          vec3 actual=textureCube(envPicture,direction,1.24).rgb;
          vec3 surroundings=mix(approximate*(1.-dayPhase*.94),actual,hasPicture);
          float coating=${style==='blue'?'.44':style==='aqua'?'.37':'.29'};
          vec3 baseGlass=outgoingLight*(.56+.44*id)*vec3(.68,.91,1.05);
          vec3 refl=surroundings*vec3(.57,.78,1.)*(coating+.31*edge*edge);
          vec3 pane=baseGlass*.73+refl;
          float blinds=smoothstep(.02,.16,panel.y)*smoothstep(.0,.15,1.-panel.y);
          float glow=step(.59,id)*(.16+id*.33)*(.49+blinds*.51);
          pane+=dayPhase*glow*mix(vec3(1.,.61,.27),vec3(.98,.91,.72),fract(id*8.));
          outgoingLight=mix(outgoingLight,pane,glassAmount);
        }
        #include <opaque_fragment>`)
  }
  return mat
}
