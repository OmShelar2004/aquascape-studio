import type { Vec3 } from '@/types/design';
export type AssetCategory = 'hardscape'|'driftwood'|'plants'|'substrates';
export type AssetDefinition = {id:string;name:string;category:AssetCategory;thumbnail:string;modelPath?:string;dimensions:Vec3;defaultScale:Vec3;material:string;status:'procedural'|'placeholder'|'model'};
export const assetCatalogue: AssetDefinition[] = [
 {id:'dragon-stone',name:'Dragon Stone',category:'hardscape',thumbnail:'◈',dimensions:[16,13,18],defaultScale:[1,1,1],material:'Porous calcareous rock',status:'procedural'},
 {id:'seiryu-stone',name:'Seiryu Stone',category:'hardscape',thumbnail:'◈',dimensions:[18,14,22],defaultScale:[1,1,1],material:'Layered stone',status:'placeholder'},
 {id:'ohko-stone',name:'Ohko Stone',category:'hardscape',thumbnail:'◈',dimensions:[15,12,17],defaultScale:[1,1,1],material:'Porous clay rock',status:'placeholder'},
 {id:'spider-wood',name:'Spider Wood',category:'driftwood',thumbnail:'⌁',dimensions:[28,14,20],defaultScale:[1,1,1],material:'Driftwood',status:'placeholder'},
 {id:'anubias',name:'Anubias',category:'plants',thumbnail:'✦',dimensions:[10,10,12],defaultScale:[1,1,1],material:'Live plant',status:'placeholder'},
 {id:'aquasoil',name:'Aquasoil',category:'substrates',thumbnail:'●',dimensions:[1,1,1],defaultScale:[1,1,1],material:'Nutrient soil',status:'placeholder'},
];
export const getAsset = (id:string) => assetCatalogue.find(asset => asset.id === id);
