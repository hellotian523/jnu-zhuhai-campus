import {clamp,closest,segmentSq,lerp} from './geo.js'
import {roads} from './campus.js'

const westRoad=roads.find(r=>r.id==='w154533948').points
const westSegments=[]
let westLength=0
for(let i=1;i<westRoad.length;i++){
  const a=westRoad[i-1],b=westRoad[i],length=Math.hypot(b[0]-a[0],b[1]-a[1])
  westSegments.push({a,b,length,start:westLength})
  westLength+=length
}
const smooth=t=>t*t*(3-2*t)
function westRampSample(x,z){
  let best=Infinity,station=0
  for(const s of westSegments){
    const t=closest(s.a,s.b,x,z),d=segmentSq(s.a,s.b,x,z)
    if(d<best){best=d;station=s.start+t*s.length}
  }
  return {distance:Math.sqrt(best),progress:1-station/westLength}
}
export function terrainGrade(x,z){
  if(x< -450||x> -50||z< -16||z>193)return 0
  const {distance,progress}=westRampSample(x,z)
  // Field-confirmed climb. Blend the estimated crest into the unsurveyed lake approach.
  const shoulder=lerp(38,17,smooth(clamp((progress-.53)/.21,0,1)))
  if(distance>=8+shoulder)return 0
  const rise=progress<.6?4*progress:2.4*(1-smooth((progress-.6)/.4))
  return rise*(1-smooth(Math.max(0,distance-8)/shoulder))
}

// Distance and normalized position along the mapped west-gate approach.
// Position 0 is the west gate and 1 is the campus-core end of the road.
export function westRampPosition(x,z){
  return westRampSample(x,z)
}
