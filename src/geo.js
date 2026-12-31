export const yaw = Math.PI*18.85/180
const cos = Math.cos(yaw), sin = Math.sin(yaw)
export const xy = (u,v) => [cos*u-sin*v,sin*u+cos*v]
export const uv = (x,z) => [cos*x+sin*z,cos*z-sin*x]
export const dist = (a,b) => Math.hypot(a[0]-b[0],a[1]-b[1])
export const clamp = (v,lo,hi) => Math.max(lo,Math.min(hi,v))
export const lerp = (a,b,t) => a+(b-a)*t
export const interp = (a,b,t) => [lerp(a[0],b[0],t),lerp(a[1],b[1],t)]
export function rng(seed) {
  return () => ((seed = (Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
}
export function rect(x,z,w,d,a=0) {
  const c=Math.cos(a), s=Math.sin(a)
  return [[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]].map(([u,v])=>[x+u*c-v*s,z+v*c+u*s])
}
export function pointIn(p,x,z) {
  let hit=false
  for(let i=0,j=p.length-1;i<p.length;j=i++){
    const a=p[i], b=p[j]
    if ((a[1]>z)!==(b[1]>z) && x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0]) hit=!hit
  }
  return hit
}
export function closest(a,b,x,z){
  const dx=b[0]-a[0],dz=b[1]-a[1]
  return clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1),0,1)
}
export function segmentSq(a,b,x,z){
  const t=closest(a,b,x,z)
  return (lerp(a[0],b[0],t)-x)**2+(lerp(a[1],b[1],t)-z)**2
}
export function touches(p,x,z,r=0){
  if(pointIn(p,x,z)) return true
  for(let i=0,j=p.length-1;i<p.length;j=i++) if(segmentSq(p[i],p[j],x,z)<=r*r) return true
  return false
}
export function box(p){
  const xs=p.map(q=>q[0]), zs=p.map(q=>q[1])
  return [Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)]
}
export function along(points,spacing,fn,offset=0) {
  let d=offset
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],len=dist(a,b),angle=Math.atan2(b[1]-a[1],b[0]-a[0])
    for(;d<len;d+=spacing)fn(interp(a,b,d/len),angle)
    d-=len
  }
}
