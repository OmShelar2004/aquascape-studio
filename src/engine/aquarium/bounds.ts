import type { Aquarium, SceneObject, Vec3 } from '@/types/design';
/** Keeps an object's centre and its scaled physical extents inside the usable tank volume. */
export function clampToAquarium(position:Vec3, object:SceneObject, aquarium:Aquarium):Vec3 { const half=object.dimensions.map((d,i)=>d*object.scale[i]/2) as Vec3; return [
 Math.max(-aquarium.length/2+half[0],Math.min(aquarium.length/2-half[0],position[0])),
 Math.max(half[1],Math.min(aquarium.height-half[1],position[1])),
 Math.max(-aquarium.width/2+half[2],Math.min(aquarium.width/2-half[2],position[2])),
 ]; }
