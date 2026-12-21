import test from 'node:test';
import assert from 'node:assert/strict';
import {CHARACTERS} from '../src/characters.js';
import {classSpriteRect,CLASS_CELL} from '../src/class-art.js';
import {SPRITE_NAMES,AFTERMATH_NAMES} from '../src/enemy-visuals.js';
import {readPng,cell,spriteProblems,cellKey} from './helpers/png.mjs';

// 2026-12-21 (user: 「超嚴謹的檢測可以變寬鬆一點」): the art tests check what the game reads — the atlas cells — and what
// it depends on; colour counts, colour depth and file hashes are no longer pinned (docs/PIXEL_ART.md).
test('every playable class has its own standing and fallen cell in the class atlas, neutral grey on a clear background',()=>{
  const img=readPng(new URL('../assets/pixel/classes-v2/atlas.png',import.meta.url)),seen=new Set();
  for(const character of Object.keys(CHARACTERS))for(const dead of [false,true]){
    const r=classSpriteRect(character,dead);assert.equal(r.w,CLASS_CELL);assert.ok(r.x+r.w<=img.width&&r.y+r.h<=img.height,character);
    const px=cell(img,r.x,r.y,r.w,r.h);assert.deepEqual(spriteProblems(px,{grey:true}),[],`${dead?'dead-':''}${character}`);
    const k=cellKey(px);assert.ok(!seen.has(k),`${character}: a cell of its own`);seen.add(k);
  }
});

for(const [stem,names] of [['atlas',SPRITE_NAMES],['aftermath',AFTERMATH_NAMES]])test(`${stem}: a 32px cell for every name, each drawn on a clear background with hard edges`,()=>{
  const img=readPng(new URL(`../assets/pixel/${stem}.png`,import.meta.url)),cols=img.width/32;
  assert.ok(Number.isInteger(cols));assert.ok(Math.ceil(names.length/cols)*32<=img.height,`${stem}: room for ${names.length} cells`);
  names.forEach((name,i)=>assert.deepEqual(spriteProblems(cell(img,i%cols*32,Math.floor(i/cols)*32,32,32)),[],name));
});

// 3.234.0: the human enemies' standing art at 64px (art/units-v3); the rest stays on the 32px atlases.
test('units-v3: a 64px cell for every human enemy in UNIT_SPRITES_64, each its own, on a clear background with hard edges, cached offline',async()=>{
  const {UNIT_SPRITES_64,UNIT_CELL_64}=await import('../src/enemy-visuals.js');
  const img=readPng(new URL('../assets/pixel/units-v3/atlas.png',import.meta.url)),cols=img.width/UNIT_CELL_64,seen=new Set();
  assert.ok(Number.isInteger(cols));assert.ok(Math.ceil(UNIT_SPRITES_64.length/cols)*UNIT_CELL_64<=img.height);
  UNIT_SPRITES_64.forEach((name,i)=>{assert.ok(SPRITE_NAMES.includes(name),name);const px=cell(img,i%cols*UNIT_CELL_64,Math.floor(i/cols)*UNIT_CELL_64,UNIT_CELL_64,UNIT_CELL_64);assert.deepEqual(spriteProblems(px),[],name);const k=cellKey(px);assert.ok(!seen.has(k),`${name}: a cell of its own`);seen.add(k);});
  const {readFileSync}=await import('node:fs');assert.ok(readFileSync(new URL('../sw.js',import.meta.url),'utf8').includes("'./assets/pixel/units-v3/atlas.png'"));
});
