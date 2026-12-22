import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/engine.js';
import {Renderer} from '../src/renderer.js';

// 3.237.0 (user: save battery): the bare map is baked while the view holds still. That a baked frame looks the same as a
// drawn one is qa/render-snapshots.mjs's job; here: when it bakes, when it reuses, and what makes it bake again.
const context=()=>new Proxy({isContextLost:()=>false},{get:(o,k)=>k in o?o[k]:k==='createRadialGradient'?()=>({addColorStop(){}}):()=>{},set:(o,k,v)=>{o[k]=v;return true;}});
function board(run){
  const had=globalThis.document;globalThis.document={createElement:()=>{const ctx=context();return {width:0,height:0,getContext:()=>ctx};}};
  try{
    const g=new Game(7,[],0,'soldier','onyx','extraction',{facilityFaction:'loyalist'}),r=Object.create(Renderer.prototype);
    Object.assign(r,{game:g,ctx:context(),canvas:{width:780,height:780},w:390,h:390,dpr:2,tile:38,camera:{x:g.player.x,y:g.player.y},terrainImages:new Map(),effects:[],shift:null});
    let bakes=0;const bake=r.bakeMap;r.bakeMap=function(...a){bakes++;return bake.apply(this,a);};
    const frame=()=>{const before=bakes;r.mapBase();return r.mapBaked?(bakes>before?'bake':'reuse'):'draw';};
    run({g,r,frame});
  }finally{if(had===undefined)delete globalThis.document;else globalThis.document=had;}
}

test('a still view bakes once and is reused; a moving, zooming or shaking one is drawn directly',()=>board(({r,frame})=>{
  assert.deepEqual([frame(),frame(),frame(),frame()],['draw','bake','reuse','reuse']);
  for(let i=0;i<3;i++){r.camera={x:r.camera.x+.1,y:r.camera.y};assert.equal(frame(),'draw');}
  assert.equal(frame(),'bake');r.tile=30;assert.equal(frame(),'draw');assert.equal(frame(),'bake');
  r.shift={x:1,y:0,strength:1};assert.equal(frame(),'draw');r.shift=null;assert.equal(frame(),'reuse','the shake leaves the layers alone');
}));

test('light, sight, doors and loaded art each bake the map again; a unit that moves does not',()=>board(({g,r,frame})=>{
  frame();frame();const again=(label,change)=>{change();assert.equal(frame(),'bake',label);assert.equal(frame(),'reuse',label);};
  const p=g.player,e=g.enemies.find(x=>x.hp>0);
  if(e){e.x+=1;assert.equal(frame(),'reuse','an enemy without a flashlight on');}
  again('a flare',()=>g.flares.push({x:p.x,y:p.y,expires:g.turn+5}));
  again('the flashlight',()=>{p.flashlight=!p.flashlight;});
  again('a tile out of sight',()=>g.visibleTiles.delete(`${p.x},${p.y}`));
  again('a newly known tile',()=>{const y=p.y,x=[-4,-3,-2,-1,0,1,2,3,4].map(d=>p.x+d).find(x=>g.grid[y]?.[x]!==undefined);g.seen[y][x]=!g.seen[y][x];});
  again('the power',()=>{g.lighting[p.y][p.x]=g.lighting[p.y][p.x]?0:1;});
  if(g.barriers.length)again('a door',()=>{g.barriers[0].open=!g.barriers[0].open;});
  again('an image that finished loading',()=>r.terrainImages.set('late',{complete:true,naturalWidth:32}));
}));

test('a layer whose contents the browser dropped is not shown',()=>board(({r,frame})=>{
  frame();frame();r.mapCache.walls.getContext('2d').isContextLost=()=>true;assert.equal(frame(),'draw');
  r.mapCache.walls.getContext('2d').isContextLost=()=>false;assert.equal(frame(),'bake');
}));
