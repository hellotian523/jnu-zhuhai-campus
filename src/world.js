import * as T from 'three'
import {buildLandmarks} from './landmarks.js'
import {buildBlocks} from './blocks.js'
import {buildLakeside} from './lakeside.js'
import {buildSports} from './sports.js'
import {buildExtension} from './extension.js'
import {plantPlan} from './landscape.js'
import {gardens} from './gardens.js'
import {label} from './art.js'
import {createWorld,navigatorFor} from './navigation.js'
import {features,mainPlaces,blockPlaces,extensionPlaces} from './campus.js'
import {buildBoundary} from './site.js'
import {terrainGrade} from './terrain.js'

export function buildWorld(models,scene=new T.Scene()){
  const world=createWorld()
  const ctx={scene,features,models,label,solid:world.solid,surface:world.surface,groundHeightAt:terrainGrade}
  buildBoundary(ctx)
  buildLandmarks({...ctx,places:mainPlaces})
  buildBlocks({...ctx,places:blockPlaces})
  buildExtension({...ctx,places:extensionPlaces})
  buildLakeside(ctx)
  buildSports(ctx)
  gardens(ctx)
  const plan=plantPlan(world)
  return {world,plan,scene,route:navigatorFor(world)}
}
