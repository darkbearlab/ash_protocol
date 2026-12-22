import {fullLighting} from '../src/lighting.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {Game,SIZE,makeEnemy} from '../src/engine.js';
import {cameraFrame} from '../src/camera.js';

function arena(){const g=new Game(70);g.barriers=[];g.grid=Array.from({length:SIZE},()=>Array(SIZE).fill(1));g.lighting=fullLighting(g.grid);Object.assign(g.player,{x:10,y:10});g.enemies=[];g.props=[];g.hazards=[];g.marks=[];g.items=[];g.reveal();return g;}
// 3.239.0 (user): the camera frames both by zooming out a little and sliding, instead of keeping the player in the middle.
test('square camera fits player and any visible target, sliding before it zooms far out',()=>{
  const p={x:13,y:13};for(const side of [128,200,318,388,665,1022])for(const zoom of [.65,1,1.6])for(let dx=-10;dx<=10;dx++)for(let dy=-10;dy<=10;dy++){
    const target={x:p.x+dx,y:p.y+dy},f=cameraFrame(p,target,null,side,side,zoom),usual=cameraFrame(p,null,null,side,side,zoom),label=[side,zoom,dx,dy].join();
    for(const a of [p,target])for(const k of ['x','y'])assert.ok((Math.abs(a[k]-f[k])+.9)*f.tile<side/2,label);
    assert.ok(f.tile<=usual.tile,label);
    if(f.tile<usual.tile*.799)assert.ok(f.tile*(Math.max(Math.abs(dx),Math.abs(dy))+2.8)>side-1e-6,label+': further out only when both would not fit');
  }
  const near=cameraFrame(p,{x:15,y:14},null,375,375);assert.deepEqual([near.x,near.y],[13,13],'nothing to slide for');
  const far=cameraFrame(p,{x:23,y:13},null,375,375);assert.ok(far.x>13&&far.x<18.1&&far.y===13);assert.ok(far.tile>375/12.9,'was 16.7 when the player stayed in the middle');
});
test('grenade aim and locked target fit simultaneously without changing cardinal projection',()=>{
  const p={x:13,y:13},target={x:23,y:13},aim={x:13,y:8},f=cameraFrame(p,target,aim,318,318,1.6);
  for(const a of [p,target,aim]){const x=159+(a.x-f.x)*f.tile,y=159+(a.y-f.y)*f.tile;assert.ok(x>=0&&x<=318&&y>=0&&y<=318);assert.equal(Math.round((x-159)/f.tile+f.x),a.x);assert.equal(Math.round((y-159)/f.tile+f.y),a.y);}
});
test('waiting boosts next shot, evades current enemy phase, and never stacks',()=>{
  // Isolate the waiting rule from Soldier's new consecutive-fire passive.
  const g=arena();g.player.traits=[];const e=makeEnemy('rifleman',14,10,'e');g.enemies=[e];g.props=[{x:13,y:10,type:'cover',hp:1000,maxHp:1000}];g.reveal();g.rng=()=>.76;
  assert.equal(g.accuracy(g.player,e).chance,70);g.action('wait');assert.equal(g.accuracy(g.player,e).chance,85);assert.equal(g.accuracy(e,g.player).chance,82);
  g.action('wait');assert.equal(g.accuracy(g.player,e).chance,85);
  const hp=e.hp;g.action('fire');assert.ok(e.hp<hp);assert.equal(g.player.focus,false);assert.equal(g.player.evasive,false);assert.equal(g.accuracy(g.player,e).chance,70);
});
test('focus survives invalid commands and saves, but expires after other valid actions and floors',()=>{
  const g=arena();g.action('wait');const turn=g.turn;assert.equal(g.action('reload'),false);assert.equal(g.turn,turn);assert.equal(g.player.focus,true);
  const restored=Game.restore(g.serialize());assert.equal(restored.player.focus,true);assert.equal(restored.player.evasive,true);
  restored.action('weapon');assert.equal(restored.player.focus,false);restored.action('wait');Object.assign(restored.player,restored.end);restored.action('interact');assert.equal(restored.player.focus,false);
});
test('focus improves exposed stationary shots to 99%, not guaranteed hits',()=>{
  const g=arena(),e=makeEnemy('brute',14,10,'e');g.player.focus=true;assert.equal(g.accuracy(g.player,e).chance,99);
});
