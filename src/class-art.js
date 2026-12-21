// Visual IDs only; never reorder gameplay character or weapon data for atlas layout.
export const CLASS_ART_IDS=['soldier','recon','engineer','druid','necromancer','bulwark','berserker','ninja'];
// 3.233.0 (user, 2026-12-21: "用64的吧"): 64px cells, Nano Banana v2 (art/classes-v2). Draw code reads the cell size
// from these rects, so the battlefield size (one tile) does not change.
export const CLASS_CELL=64;
export const CLASS_ATLAS=new URL('../assets/pixel/classes-v2/atlas.png',import.meta.url).href;
export function classSpriteRect(character,dead=false){
  const found=CLASS_ART_IDS.indexOf(character),index=(found<0?0:found)+(dead?8:0);
  return {x:index%4*CLASS_CELL,y:Math.floor(index/4)*CLASS_CELL,w:CLASS_CELL,h:CLASS_CELL};
}
