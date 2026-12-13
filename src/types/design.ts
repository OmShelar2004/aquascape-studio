export type Vec3 = [number, number, number];
export type Aquarium = { length: number; width: number; height: number; glass: number; water: number };
export type SceneObject = { id: string; assetId: string; name: string; category: 'hardscape'; position: Vec3; rotation: Vec3; scale: Vec3; dimensions: Vec3; visible: boolean; locked: boolean };
export type DesignDocument = { version: 1; name: string; aquarium: Aquarium; objects: SceneObject[] };
