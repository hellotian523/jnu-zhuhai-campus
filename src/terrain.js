import {clamp,closest,segmentSq,lerp} from './geo.js'
import {roads} from './campus.js'

// User field confirmation: the west-gate approach climbs continuously toward
// the campus core. The four-metre rise is a visual estimate, not a survey.
const westRoad=roads.find(r=>r.id==='w154533948')?.points||[[-396.35,35.12],[-94.82,140.61]]
const westSegments=[]
let westLength=0
for(let i=1;i<westRoad.length;i++){
  const a=westRoad[i-1],b=westRoad[i],length=Math.hypot(b[0]-a[0],b[1]-a[1])
  westSegments.push({a,b,length,start:westLength})
  westLength+=length
}
const westRise=4.0 // User-confirmed uphill direction; vertical change is a scene estimate.
const rampHalfWidth=8 // Keeps the mapped 13.4 m road within the near-uniform road grade.
const shoulderWidth=48 // Estimated lateral blend. OSM contains no surveyed cross-section.
function westRampSample(x,z){
  let best=Infinity,station=0
  for(const s of westSegments){
    const t=closest(s.a,s.b,x,z),d=segmentSq(s.a,s.b,x,z)
    if(d<best){best=d;station=s.start+t*s.length}
  }
  return {distance:Math.sqrt(best),progress:1-station/westLength}
}
export function terrainGrade(x,z){
  const {distance,progress}=westRampSample(x,z)
  const taper=clamp((progress-.65)/.2,0,1)
  const shoulder=shoulderWidth*(1-taper*taper*(3-2*taper))
  if(distance>rampHalfWidth+shoulder)return 0
  const t=shoulder?clamp((distance-rampHalfWidth)/shoulder,0,1):0
  const lateral=1-t*t*(3-2*t)
  return lerp(0,westRise,progress)*lateral
}

// Distance and normalized position along the mapped west-gate approach.
// Position 0 is the west gate and 1 is the campus-core end of the road.
export function westRampPosition(x,z){
  return westRampSample(x,z)
}
