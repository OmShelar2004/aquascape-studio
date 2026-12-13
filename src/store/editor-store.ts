'use client';
import { create } from 'zustand';
import type { Aquarium, DesignDocument, SceneObject, Vec3 } from '@/types/design';import {getAsset} from '@/assets/catalogue';import {clampToAquarium} from '@/engine/aquarium/bounds';
const initialAquarium: Aquarium = { length: 60, width: 30, height: 36, glass: 0.5, water: 32 };
type EditorState = { document: DesignDocument; selectedId: string | null; view: '3d' | 'front'|'top'|'side'; history: DesignDocument[]; future: DesignDocument[]; updateAquarium: (a: Partial<Aquarium>) => void; addAsset: (assetId:string) => void; select: (id: string | null) => void; updateObject: (id: string, patch: Partial<SceneObject>) => void; duplicate: (id: string) => void; remove: (id: string) => void; undo: () => void; redo: () => void; setView: (view: '3d'|'front'|'top'|'side') => void; save: () => void; load: () => void };
const clone = (d: DesignDocument) => structuredClone(d);
const commit = (set: (s: Partial<EditorState>) => void, state: EditorState, next: DesignDocument) => set({ document: next, history: [...state.history.slice(-24), clone(state.document)], future: [] });
export const useEditorStore = create<EditorState>((set, get) => ({
 document: { version: 1, name: 'Untitled Nature Tank', aquarium: initialAquarium, objects: [] }, selectedId: null, view: '3d', history: [], future: [],
 updateAquarium: (a) => { const s=get(); commit(set,s,{...s.document,aquarium:{...s.document.aquarium,...a}}); },
 addAsset: (assetId) => { const asset=getAsset(assetId);if(!asset)return; const s=get(); const id=crypto.randomUUID(); const o: SceneObject={id,assetId,name:asset.name,category:'hardscape',position:[0,asset.dimensions[1]/2,0],rotation:[0,0,0],scale:asset.defaultScale,dimensions:asset.dimensions,visible:true,locked:false}; commit(set,s,{...s.document,objects:[...s.document.objects,o]}); set({selectedId:id}); },
 select: (id) => set({selectedId:id}), updateObject: (id,patch) => {const s=get(); const old=s.document.objects.find(o=>o.id===id);if(!old||old.locked)return;const next={...old,...patch};if(patch.position)next.position=clampToAquarium(patch.position,next,s.document.aquarium);commit(set,s,{...s.document,objects:s.document.objects.map(o=>o.id===id?next:o)});},
 duplicate: (id) => {const s=get(), o=s.document.objects.find(x=>x.id===id); if(!o)return; const copy={...o,id:crypto.randomUUID(),name:`${o.name} copy`,position:[o.position[0]+4,o.position[1],o.position[2]+3] as Vec3}; commit(set,s,{...s.document,objects:[...s.document.objects,copy]}); set({selectedId:copy.id});},
 remove: (id) => {const s=get(); commit(set,s,{...s.document,objects:s.document.objects.filter(o=>o.id!==id)}); set({selectedId:null});},
 undo:()=>{const s=get(),prev=s.history.at(-1);if(!prev)return;set({document:prev,history:s.history.slice(0,-1),future:[clone(s.document),...s.future],selectedId:null});}, redo:()=>{const s=get(),next=s.future[0];if(!next)return;set({document:next,history:[...s.history,clone(s.document)],future:s.future.slice(1),selectedId:null});}, setView:(view)=>set({view}),
 save:()=>localStorage.setItem('aquascape-demo-design',JSON.stringify(get().document)), load:()=>{const raw=localStorage.getItem('aquascape-demo-design');if(raw) set({document:JSON.parse(raw),selectedId:null});}
}));
