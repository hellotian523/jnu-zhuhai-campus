import * as THREE from 'three'
import {finishMaterial} from './finishes.js'

const azimuth = 18.85 * Math.PI / 180
const cube = new THREE.BoxGeometry()
const round = new THREE.CylinderGeometry(1, 1, 1, 16)
const up = new THREE.Vector3(0, 1, 0)
const trim = finishMaterial(new THREE.MeshLambertMaterial())
const exterior = finishMaterial(new THREE.MeshLambertMaterial({vertexColors: true, side: THREE.DoubleSide}))
const facades = new Map()

// One repeat covers four bays on four levels. All glazing and shadows are drawn locally.
function facadeMaterial(style) {
  if (facades.has(style)) return facades.get(style)
  if (typeof document === 'undefined') return exterior
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1024
  const g = canvas.getContext('2d')
  function rect(color, x, y, w, h) {
    g.fillStyle = color
    g.fillRect(x, y, w, h)
  }
  const curtain = style === 'blue' || style === 'aqua' || style === 'glass'
  const deep = style === 'blue'
  for (let row = 0; row < 4; row++) for (let col = 0; col < 4; col++) {
    const seed = (row * 23 + col * 13 + row * col) % 11
    g.setTransform(1, 0, 0, 1, col * 256, row * 256)
    const w = curtain ? 256 : style === 'office' ? 165 : 229
    const h = curtain ? 256 : style === 'rail' ? 138 : 157
    const x = (256 - w) / 2, y = curtain ? 0 : 36
    if (!curtain) {
      rect('#efefeb', 0, 0, 256, 256)
      const shadow = g.createLinearGradient(0,0,0,50)
      shadow.addColorStop(0, '#00081740')
      shadow.addColorStop(1, '#10263700')
      rect(shadow, 0, 0, 256, 50)
      rect('#b2b9b9', x-6, y-6, w+12, h+11)
      rect('#425267', x-3, y-3, w+6, h+5)
      rect('#a2a29b', x-10, y+h+7, w+20, 7)
      rect('#fcf9ed', x-9, y+h+3, w+18, 6)
    }
    const glass = g.createLinearGradient(0,y,0,y+h)
    glass.addColorStop(0, deep ? '#417fb3' : curtain ? '#669fae' : '#1d3646')
    glass.addColorStop(0.49, deep ? '#2a608a' : curtain ? '#548892' : '#3d6070')
    glass.addColorStop(1, deep ? '#225679' : curtain ? '#346779' : '#5e8590')
    rect(glass,x,y,w,h)
    rect('rgba(5,19,38,' + seed * .021 + ')',x,y,w,h)
    if (!curtain && seed % 3 === 1) {
      rect('#b9b7ae99',x,y,w,h * (.28 + seed*.046))
      for (let j = 0; j < 10; j++) rect('#52555a40',x,y+j*4,w,1.5)
    }
    const frame = curtain ? (deep ? '#486786' : '#82a7ac') : '#d4d8d4'
    const count = curtain ? 2 : style === 'office' ? 3 : 5
    for (let i = 0; i <= count; i++) {
      const left = x + w*i/count
      rect('#13384888',left-2,y,5,h)
      rect(frame,left-2,y,curtain ? 2.5 : 4,h)
    }
    const split = y + h * (curtain ? .52 : .27)
    rect('#243847',x,split,w,6)
    rect(frame,x,split,w,3.5)
    if (curtain) {
      rect(frame,0,0,256,2.5)
      if (deep&&(seed === 9 || seed === 0)) {
        rect('#172b3d',5,93,119,38)
        rect('#314b58',5,93,119,22)
        rect('#718d95',5,114,119,2)
      }
    } else if (style === 'rail') {
      for (let i = 0; i < 6; i++) {
        rect('#34414d90',x,split+16*i,w,7)
        rect('#d5d7cf',x,split+16*i,w,4)
      }
    }
  }
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  map.anisotropy = 4
  const material = finishMaterial(new THREE.MeshLambertMaterial({map, side: THREE.DoubleSide}),style)
  facades.set(style,material)
  return material
}

export const rectangle = (l,b,r,f) => [[l,b],[r,b],[r,f],[l,f]]

// Local u runs down 求知路. v runs from the teaching block towards the lake.
export function model(ctx, id, origin = [0,0], angle = 0) {
  const yaw = azimuth + angle, c = Math.cos(yaw), s = Math.sin(yaw)
  const world = ([u,v]) => [origin[0] + u*c - v*s, origin[1] + v*c + u*s]
  const local = ([x,z]) => [(x-origin[0])*c + (z-origin[1])*s, (z-origin[1])*c - (x-origin[0])*s]
  const group = new THREE.Group()
  group.position.set(origin[0],0,origin[1])
  group.rotation.y = -yaw
  group.name = id
  group.userData.placeId = id
  ctx.scene.add(group)
  const transforms = new Map([[cube,[]],[round,[]]])
  const meshes = new Map()
  const fill = new THREE.Color()
  function instance(geometry, x,y,z, w,h,d, color, q) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),q,new THREE.Vector3(w,h,d))
    transforms.get(geometry).push([m,color])
  }
  function box(x,y,z,w,h,d,color,rad=0) {
    instance(cube,x,y+h/2,z,w,h,d,color,new THREE.Quaternion().setFromAxisAngle(up,-rad))
  }
  function post(x,y,z,r,h,color) {
    instance(round,x,y+h/2,z,r,h,r,color,new THREE.Quaternion())
  }
  function beam(a,b,w,d,color,shape=cube) {
    const dir = new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2])
    const q = new THREE.Quaternion().setFromUnitVectors(up,dir.clone().normalize())
    instance(shape,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,w,dir.length(),d,color,q)
  }
  function face(a,b,c,d,color,style='',u=1,v=1) {
    if (!meshes.has(style)) meshes.set(style,{pos:[],colors:[],uv:[],index:[]})
    const data = meshes.get(style)
    const i = data.pos.length/3
    data.pos.push(...a,...b,...c)
    data.index.push(i,i+1,i+2)
    data.uv.push(0,0,u,0,u,v)
    if (d) {
      data.pos.push(...d)
      data.index.push(i,i+2,i+3)
      data.uv.push(0,v)
    }
    fill.set(color)
    for (let n=0; n<(d?4:3); n++) data.colors.push(fill.r,fill.g,fill.b)
  }
  function slab(poly,base,height,color,top=color) {
    const bottom = poly.map(([x,z])=>[x,base,z])
    const roof = poly.map(([x,z])=>[x,base+height,z])
    for (let i=0;i<poly.length;i++) {
      const j=(i+1)%poly.length
      face(bottom[i],bottom[j],roof[j],roof[i],color)
    }
    const tris = THREE.ShapeUtils.triangulateShape(poly.map(([x,z])=>new THREE.Vector2(x,z)),[])
    for (const [a,b,c] of tris) {
      face(roof[a],roof[c],roof[b],null,top)
      if (base>0) face(bottom[a],bottom[b],bottom[c],null,color)
    }
  }
  function windows(a,b,base,h,style,bays,levels,offset=.055) {
    const dx = b[0]-a[0], dz = b[1]-a[1], length=Math.hypot(dx,dz), k = offset / length
    const point = ([x,z],y) => [x-dz*k,y,z+dx*k]
    face(point(a,base),point(b,base),point(b,base+h),point(a,base+h),
      style==='aqua' ? '#548996' : style==='blue' ? '#376a89' : '#889fa3',style,bays/4,levels/4)
    if(length<2.5||!bays||levels<1||style==='glass')return
    const angle=Math.atan2(dz,dx),w=length/bays,d=h/levels
    function profile(t,y,width,height,depth,paint,extra=0) {
      const f=k+Math.sign(k)*(depth*.42+extra)/length
      box(a[0]+dx*t-dz*f,y,a[1]+dz*t+dx*f,width,height,depth,paint,angle)
    }
    if(style==='blue'||style==='aqua'){
      const strip=style==='blue'?'#446885':'#91abad'
      for(let i=0;i<=bays*2;i++)profile(i/(bays*2),base,.052,h,.073,strip)
      for(let i=0;i<=levels*2;i++)profile(.5,base+d*i*.5-.025,length,.05,.062,strip)
    }else if(d>=2.5&&w>2.2){
      const ww=w*(style==='office'?.644:.895),rim=style==='rail'?.54:.614
      const paint='#e7e7df'
      for(let j=0;j<levels;j++){
        const y=base+d*(j+1-.14-rim)
        for(let i=0;i<bays;i++){
          const t=(i+.5)/bays
          profile(t,y-.121,ww+.26,.124,.246,paint)
          profile(t,y+d*rim,ww+.17,.102,.165,paint)
          if(j>=3||id.startsWith('dorm'))continue
          for(const s of [-1,1])profile(t+s*(ww*.5+.043)/length,y,.096,d*rim,.151,'#e1e3df')
          if(style==='rail')for(let k=0;k<4;k++)
            profile(t,y+d*rim*(.25+k*.147),ww+.075,.049,.082,'#bbc5c7',.138)
        }
      }
    }
  }
  function sides(poly,levels,style,storey=4,exclude=[],bay=4.1) {
    const reverse = !THREE.ShapeUtils.isClockWise(poly.map(([x,z]) => new THREE.Vector2(x,z)))
    for (let i=0;i<poly.length;i++) {
      if (exclude.includes(i)) continue
      let a=poly[i], b=poly[(i+1)%poly.length]
      if (reverse) [a,b] = [b,a]
      const dx=b[0]-a[0], dz=b[1]-a[1], len=Math.hypot(dx,dz)
      if (len<2.6) continue
      const n=Math.max(1, Math.round(len/bay)), rad=Math.atan2(dz,dx)
      const x=(a[0]+b[0])/2, z=(a[1]+b[1])/2
      windows(a,b,.15,levels*storey-.15,style,n,levels)
      for (let j=0;j<=levels;j++) {
        box(x,j*storey,z,len+.12,j===levels?.35:.14,j===levels?.93:.37,'#f7f6ef',rad)
      }
      for (let k=0;k<=n;k+=2) {
        box(a[0]+dx*k/n,0,a[1]+dz*k/n,.31,levels*storey,.55,'#f5f3ed',rad)
      }
    }
  }
  const solid = poly => ctx.solid(poly.map(world))
  const surface = (poly,y) => ctx.surface(poly.map(world),y)
  function steps(x,z,w,n,run,rise,direction=1,color='#b9967e') {
    for (let i=0;i<n;i++) {
      const front=z+direction*run*i
      const level=(n-i)*rise
      box(x,0,front+direction*run/2,w,level,run+.002,color)
      box(x,level-.055,front+direction*(run-.045),w+.01,.055,.099,'#dfcfb9')
      surface(rectangle(x-w/2,front,x+w/2,front+run*direction),level)
    }
  }
  function finish() {
    for (const [geo,items] of transforms) {
      if (!items.length) continue
      const mesh = new THREE.InstancedMesh(geo,trim,items.length)
      items.forEach(([m,col],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,fill.set(col))})
      mesh.receiveShadow=mesh.castShadow=true
      group.add(mesh)
    }
    for (const [style,data] of meshes) {
      const geo = new THREE.BufferGeometry()
      geo.setAttribute('position',new THREE.Float32BufferAttribute(data.pos,3))
      geo.setAttribute('color',new THREE.Float32BufferAttribute(data.colors,3))
      geo.setAttribute('uv',new THREE.Float32BufferAttribute(data.uv,2))
      geo.setIndex(data.index)
      geo.computeVertexNormals()
      const mesh = new THREE.Mesh(geo,style?facadeMaterial(style):exterior)
      mesh.castShadow=!style
      mesh.receiveShadow=true
      group.add(mesh)
    }
  }
  return {group,local,world,box,post,beam,face,slab,windows,sides,solid,surface,steps,finish}
}
