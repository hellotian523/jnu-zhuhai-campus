import {model,rectangle} from './arch-model.js'

export function westGate(ctx,place) {
  const {group,solid}=model(ctx,place.id,[place.x,place.z],Math.PI/2+.008)
  group.position.y=ctx.groundHeightAt(place.x,place.z)-.06
  group.add(ctx.models.gate)
  for(const sign of [-1,1]){
    solid(rectangle(sign*9.36,-2.12,sign*12.94,2.12))
    solid(rectangle(sign*12.94,-.55,sign*18.05,1.29))
    solid(rectangle(sign*7.62,-2.01,sign*9.46,-1.31))
  }
}
