import * as THREE from 'three'
import {model,rectangle} from './arch-model.js'

const spring = 2.96, inner = 9.46, outer = 12.94, depth = 2.72
const ivory = '#f7f4eb'

function title(group) {
  if (typeof document === 'undefined') return
  const canvas=document.createElement('canvas')
  canvas.width=2048
  canvas.height=768
  const g=canvas.getContext('2d')
  g.setTransform(128,0,0,128,1024,768)
  g.textAlign='center'
  g.textBaseline='middle'
  const ink=g.createLinearGradient(0,-1,0,1)
  ink.addColorStop(0,'#ffe491')
  ink.addColorStop(.43,'#f4cd66')
  ink.addColorStop(.5,'#ffdf80')
  ink.addColorStop(1,'#bc781e')
  function curved(text,radius,spacing,font,origin=0) {
    g.font=font
    Array.from(text).forEach((ch,i)=>{
      const angle=(i-(text.length-1)/2)*spacing+origin
      g.save()
      g.translate(radius*Math.sin(angle),7-radius*Math.cos(angle))
      g.rotate(angle)
      g.fillStyle='#754814'
      g.fillText(ch,.052,.061)
      g.fillStyle='#ad721f'
      g.fillText(ch,.027,.032)
      g.fillStyle=ink
      g.fillText(ch,0,0)
      g.restore()
    })
  }
  curved('暨南大学',11.56,.233,'bold 1.39px KaiTi, STKaiti, "FangSong", serif')
  curved('JINAN UNIVERSITY',10.12,.045,'bold .64px "Times New Roman", serif')
  for (const [i,ch] of Array.from('叶剑英').entries()) {
    curved(ch,11.85-i*.35,.01,'bold .38px KaiTi, STKaiti, serif',.46)
  }
  const map=new THREE.CanvasTexture(canvas)
  map.colorSpace=THREE.SRGBColorSpace
  map.anisotropy=8
  const plaque=new THREE.Mesh(new THREE.PlaneGeometry(16,6),new THREE.MeshLambertMaterial({
    map,transparent:true,depthWrite:false,alphaTest:.045,polygonOffset:true,polygonOffsetFactor:-1
  }))
  plaque.position.set(0,spring+10,depth+.055)
  group.add(plaque)
}

export function westGate(ctx,place) {
  const {group,box,post,face,beam,solid,finish}=model(ctx,place.id,[place.x,place.z],Math.PI/2+.008)
  const arc=(a,r,z)=>[r*Math.cos(a),spring+r*Math.sin(a),z]
  const sections=96, halfWidth=18.1
  for (let i=0;i<sections;i++) {
    const a=i*Math.PI/sections, b=(i+1)*Math.PI/sections
    for (const side of [-1,1]) {
      const f=depth*side
      face(arc(a,inner,f),arc(a,outer,f),arc(b,outer,f),arc(b,inner,f),ivory)
      for (const radius of [inner+.22,inner+1.04,inner+1.12,inner+1.20,outer-.32]) {
        const edge=f+side*.017
        face(arc(a,radius,edge),arc(a,radius+.038,edge),arc(b,radius+.038,edge),arc(b,radius,edge),'#b3ad98')
      }
      face(arc(a,outer-.095,f+side*.04),arc(a,outer+.04,f+side*.04),
        arc(b,outer+.04,f+side*.04),arc(b,outer-.095,f+side*.04),'#d1cdc0')
    }
    face(arc(a,outer,-depth),arc(a,outer,depth),arc(b,outer,depth),arc(b,outer,-depth),'#d5d2c6')
    face(arc(a,inner,-depth),arc(a,inner,depth),arc(b,inner,depth),arc(b,inner,-depth),'#dfdcd0')
    if (i%3===0) {
      const line=.003
      face(arc(a,inner-.007,-depth),arc(a,inner-.007,depth),arc(a+line,inner-.007,depth),arc(a+line,inner-.007,-depth),'#bcb9ae')
      for (const z of [-1.8,0,1.8]) {
        const [x,y]=arc(a+.048,inner-.035,z)
        post(x,y,z,.092,.061,'#898175')
        post(x,y-.017,z,.065,.036,'#ffeabb')
      }
    }
    for (const z of [-2.58,-.9,.9,2.58]) {
      face(arc(a,inner-.01,z),arc(a,inner-.01,z+.028),arc(b,inner-.01,z+.028),arc(b,inner-.01,z),'#c1bcae')
    }
  }
  for (const sign of [-1,1]) {
    const x=sign*(inner+outer)/2
    box(x,0,0,outer-inner,spring,depth*2,ivory)
    solid(rectangle(sign*inner,-depth,sign*outer,depth))
    for (const r of [inner+.22,inner+1.04,inner+1.12,inner+1.2,outer-.32]) {
      box(sign*r,0,depth+.013,.035,spring,.038,'#b8b29d')
    }
    box(sign*inner,.16,-.33,.07,2.26,2.26,'#978f80')
    box(sign*(inner-.035),.22,-.33,.064,2.16,2.15,'#315361')
    for (const z of [-1.35,-.33,.69]) box(sign*(inner-.076),.16,z,.082,2.26,.048,'#dce2dc')
    for (const y of [.2,1.87,2.39]) box(sign*(inner-.07),y,-.33,.082,.056,2.25,'#dce2dc')
    const wingX=sign*(outer+halfWidth)/2, wingW=halfWidth-outer
    box(wingX,0,.4,wingW,3.77,1.45,ivory)
    box(wingX,3.55,.4,wingW+.45,.3,1.82,'#e3dfd5')
    box(wingX,3.12,.4,wingW+.08,.18,1.64,'#dbd7ce')
    box(wingX,.22,1.14,wingW-.98,2.6,.065,'#e4e0d8')
    box(wingX,.34,1.2,wingW-1.17,2.36,.1,ivory)
    for (const r of [outer+.12,halfWidth-.24]) {
      post(sign*r,0,1.16,.25,3.24,'#f4efe5')
      post(sign*r,0,1.16,.32,.21,'#d5d0c6')
      post(sign*r,3.02,1.16,.32,.17,'#ded8cd')
    }
    solid(rectangle(sign*outer,-.34,sign*halfWidth,1.48))
    // Retracted scissor gates leave the central path open.
    for (let m=0;m<8;m++) {
      const a=sign*(inner-.24-m*.16)
      box(a,.09,-1.71,.055,1.46,.46,'#a6b4b8')
      for (const dir of [-1,1]) beam([a,.21,-1.46],[a-sign*.28,1.44,-1.46+dir*.04],.042,.045,'#dce0df')
      post(a,0,-1.68,.073,.12,'#35434a')
    }
    box(sign*(inner-1.56),.06,-1.7,.43,1.66,.53,'#7b8c95')
    box(sign*(inner-1.56),.98,-1.417,.38,.23,.043,'#b64936')
    box(sign*(inner-1.56),1.28,-1.417,.38,.21,.043,'#e9d8a6')
    solid(rectangle(sign*(inner-1.8),-1.99,sign*inner,-1.39))
  }
  box(11.67,2.17,depth+.038,.68,.47,.07,'#995f27')
  box(10.2,1.47,depth+.032,.66,.89,.064,'#b94532')
  for(let k=0;k<5;k++) box(10.2,1.64+k*.115,depth+.073,.44,.019,.014,'#e7ac79')
  title(group)
  finish()
}
