import test from 'node:test';
import assert from 'node:assert/strict';
import {Game,SIZE,makeEnemy} from '../src/engine.js';
import {FRAME_TUNING,cameraLean,knownBounds,leanStep} from '../src/camera.js';
import {Renderer} from '../src/renderer.js';

// 3.239.0 (user): the camera slides to frame a target, can be dragged to look around, and one button brings it back.
function board(){
  const g=new Game(51);g.barriers=[];g.grid=Array.from({length:SIZE},()=>Array(SIZE).fill(1));Object.assign(g.player,{x:10,y:10});g.enemies=[];g.items=[];g.props=[];g.hazards=[];g.marks=[];g.target=null;g.reveal();
  const looks=[],r=Object.assign(Object.create(Renderer.prototype),{game:g,effects:[],time:0,w:390,h:390,dpr:2,zoom:1,targetingEnabled:true,shakes:[],gore:[],glitches:[],objectGlitches:new Map(),onLook:v=>looks.push(v)});
  const settle=()=>{for(let i=0;i<200;i++)r.updateCamera(16);};r.updateCamera(16);return {g,r,looks,settle};
}
const far=(g,x=20)=>{const e=makeEnemy('rifleman',x,10,'e');g.enemies=[e];g.reveal();g.target=e.id;return e;};

test('a target stepping about inside the view does not drag it along; leaving the view does',()=>{
  const p={x:10,y:10},at=x=>[{x,y:10}],lean=cameraLean(p,at(20),375,375,28);assert.ok(lean.x>0);
  assert.deepEqual(cameraLean(p,at(19),375,375,28,lean),lean);assert.ok(cameraLean(p,at(21),375,375,28,lean).x>lean.x);
  assert.deepEqual(cameraLean(p,at(12),375,375,28,lean),{x:0,y:0},'close enough to need no slide');
});

test('the slide eases, settles exactly, and keeps the idle rate away until it has',()=>{
  const {g,r,settle}=board();assert.deepEqual(r.camera,{x:10,y:10});far(g);r.updateCamera(16);
  assert.ok(r.camera.x>10&&r.camera.x<11);assert.equal(r.moving(),true);settle();assert.equal(r.moving(),false);
  const e=g.enemies[0];for(const a of [g.player,e])assert.ok(Math.abs(a.x-r.camera.x)*r.tile<r.w/2-r.tile);
  g.target=null;g.enemies=[];settle();assert.deepEqual(r.camera,{x:10,y:10});
  assert.deepEqual(leanStep({x:0,y:0},{x:5,y:0},{dt:16,reduceMotion:true}),{x:5,y:0});
});

test('dragging looks around within what is known, keeps the zoom, and stays until let go',()=>{
  const {g,r,looks,settle}=board();far(g);settle();const tile=r.tile,x=r.camera.x;
  r.look(-tile*2,0);r.updateCamera(16);assert.ok(Math.abs(r.camera.x-x-2)<1e-9);assert.equal(r.tile,tile);assert.equal(looks.at(-1),true);settle();assert.ok(Math.abs(r.camera.x-x-2)<1e-9);
  r.look(-99999,99999);r.updateCamera(16);const box=knownBounds(g);assert.deepEqual([r.camera.x,r.camera.y],[box.x1,box.y0]);
  r.free=null;r.updateCamera(16);assert.ok(r.camera.x<box.x1&&r.camera.x>x,'slides back');settle();assert.ok(Math.abs(r.camera.x-x)<.5);assert.equal(looks.at(-1),false);
});

test('an aim, a scene or another floor takes the view back',()=>{
  for(const [label,change] of Object.entries({aim:({r})=>{r.mode='grenade';r.aim={x:12,y:10};},scene:({r})=>{r.pace=()=>null;},floor:({g})=>{g.floor++;}})){
    const b=board();b.r.look(-60,0);b.r.updateCamera(16);assert.ok(b.r.free,label);change(b);b.r.updateCamera(16);assert.equal(b.r.free,null,label);
  }
  assert.ok(FRAME_TUNING.dragPx>=10,'a finger that shakes on a tap is not a drag');
});

// 3.240.0 (user): the camera steps off the line of the two when the target card would otherwise have no clear corner.
test('a card too tall for the framing moves the camera aside, settles, and a dragged view is left where the finger put it',()=>{
  const {g,r,settle}=board();far(g,18);settle();assert.equal(r.camera.y,10);
  r.targetUI={height:200,width:104,card:{hidden:false}};settle();const y=r.camera.y;assert.ok(y!==10&&Math.abs(y-10)<=2);assert.equal(r.moving(),false);
  r.look(0,-r.tile);r.updateCamera(16);assert.ok(Math.abs(r.camera.y-y-1)<1e-9);r.free=null;settle();assert.equal(r.camera.y,y);
  r.targetUI.card.hidden=true;settle();assert.equal(r.camera.y,10,'back on the line without a card');
});
