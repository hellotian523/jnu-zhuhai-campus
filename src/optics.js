import * as T from 'three'

// Reconstruct the surface from the same frame's depth. Avoid halos behind silhouettes.
export function optics(renderer,scene,camera,compact){
  const screen=new T.Vector2()
  const buffer=new T.WebGLRenderTarget(1,1,{
    samples:Math.min(compact?0:4,renderer.capabilities.maxSamples),
    colorSpace:T.SRGBColorSpace,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)
  })
  const finalScene=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const uniforms={
    color:{value:buffer.texture},depth:{value:buffer.depthTexture},
    inverse:{value:camera.projectionMatrixInverse},screen:{value:screen},strength:{value:1}
  }
  finalScene.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    depthTest:false,depthWrite:false,uniforms,
    vertexShader:`varying vec2 coord;
      void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`varying vec2 coord;
      uniform sampler2D color,depth;
      uniform mat4 inverse;
      uniform vec2 screen;
      uniform float strength;
      vec3 pointAt(vec2 uv){
        vec4 pos=inverse*vec4(uv*2.-1.,texture2D(depth,uv).r*2.-1.,1.);
        return pos.xyz/pos.w;
      }
      void main(){
        vec3 pixel=texture2D(color,coord).rgb;
        vec3 p=pointAt(coord);
        vec3 n=normalize(cross(dFdx(p),dFdy(p)));
        float shade=0.;
        if(p.z> -140.){
          float reach=clamp(-.057*p.z,.39,3.85);
          float radius=clamp(.51*reach*screen.y/(-p.z*inverse[1][1]),3.,46.);
          float spin=6.2831853*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
          vec2 v=vec2(cos(spin),sin(spin));
          const int count=${compact?6:14};
          for(int i=0;i<count;i++){
            float s=(float(i)+.53)/float(count);
            v=mat2(-.7374,.67549,-.67549,-.7374)*v;
            vec3 diff=pointAt(coord+(1.35+s*s*radius)*v/screen)-p;
            float r=length(diff);
            float falloff=1.-smoothstep(.16*reach,reach*1.55,r);
            shade+=max(dot(n,diff)/max(r,.0001)-.095,0.)*falloff;
          }
          shade=min(shade*1.85/float(count),.62)*(1.-smoothstep(65.,140.,-p.z));
        }
        pixel*=1.-shade;
        pixel=mix(pixel,pixel*(1.15-.135*pixel),strength);
        pixel=pow(max(pixel,vec3(0.)),vec3(1.065));
        float corner=dot(coord-.5,coord-.5);
        gl_FragColor=vec4(pixel*(1.-.24*corner*corner),1.);
        #include <colorspace_fragment>
      }`
  })))
  const render=night=>{
    if(camera.position.y>120||compact){
      renderer.render(scene,camera)
      return
    }
    uniforms.strength.value=night?.1:1
    renderer.getDrawingBufferSize(screen)
    if(buffer.width!==screen.x||buffer.height!==screen.y)buffer.setSize(screen.x,screen.y)
    renderer.setRenderTarget(buffer)
    renderer.render(scene,camera)
    const calls=renderer.info.render.calls,triangles=renderer.info.render.triangles
    renderer.setRenderTarget(null)
    renderer.render(finalScene,ortho)
    renderer.info.render.calls+=calls
    renderer.info.render.triangles+=triangles
  }
  // Desktop shades into a linear target. Warm exactly that variant while terrain is built.
  render.prepare=()=>{
    if(!compact)renderer.setRenderTarget(buffer)
    try{return renderer.compileAsync(scene,camera)}
    finally{renderer.setRenderTarget(null)}
  }
  return render
}
