import test from 'node:test';
import assert from 'node:assert/strict';
import {sourceFamily} from './helpers/source.mjs';
import {readFile} from 'node:fs/promises';
import {FRAME_RATES,FRAME_RATE_DEFAULT,frameRate,nextFrameRate,frameDue,nextDue,IDLE_TUNING,activeRate,wakeLast} from '../src/frame-rate.js';

// 3.119.0 (user request): phones ran hot because the battlefield redrew at the screen's full rate even when nothing
// moved; the player now picks the rate, one for the whole game.
const read=async path=>(await readFile(new URL(path,import.meta.url),'utf8')).replace(/\r\n/g,'\n');
// Draws per second over ten seconds of requestAnimationFrame ticks at a refresh rate, the way Renderer.frame runs them.
function drawsPerSecond(rate,refresh,jitter=0){
  let due=null,previous=null,draws=0;
  for(let i=1;i<=refresh*10;i++){
    const t=i*1000/refresh+(i%2?jitter:-jitter),tick=t-(previous??t);previous=t;
    if(!frameDue(t,due??t,tick))continue;
    due=nextDue(due??t,t,rate);draws++;
  }
  return Math.round(draws/10);
}

test('the saved rate falls back to 60, and the button steps down 60, 30, 15',()=>{
  assert.deepEqual(FRAME_RATES,[15,30,60],'15 for old phones (user request)');assert.equal(FRAME_RATE_DEFAULT,60,'nothing changes until the player picks it');
  for(const value of [null,undefined,'','45','abc',0,120])assert.equal(frameRate(value),60,String(value));
  assert.equal(frameRate('30'),30);assert.equal(frameRate(30),30);assert.equal(frameRate('15'),15);
  assert.equal(nextFrameRate(60),30);assert.equal(nextFrameRate(30),15);assert.equal(nextFrameRate(15),60);assert.equal(nextFrameRate('junk'),30);
});

test('the canvas draws at the chosen rate on 60, 90, 120 and 144 Hz screens, and jitter never drops a frame',()=>{
  assert.equal(drawsPerSecond(60,60),60);
  assert.equal(drawsPerSecond(30,60),30);
  assert.equal(drawsPerSecond(60,120),60);
  assert.equal(drawsPerSecond(30,120),30);
  assert.equal(drawsPerSecond(30,60,1.2),30,'vsync jitter');
  assert.equal(drawsPerSecond(60,60,1.2),60);
  assert.equal(drawsPerSecond(60,120,1),60);assert.equal(drawsPerSecond(30,120,1),30);
  for(const refresh of [60,90,120,144])assert.equal(drawsPerSecond(15,refresh),15,`15 on ${refresh} Hz`);
  assert.equal(drawsPerSecond(15,60,1.2),15);
  for(const refresh of [90,144])for(const rate of [30,60])assert.equal(drawsPerSecond(rate,refresh),rate,`${rate} on ${refresh} Hz`);
  assert.equal(drawsPerSecond(60,50),50,'a slower screen simply draws every tick');
  assert.equal(nextDue(100,5000,30),5000+1000/30,'after a stall the schedule restarts instead of racing to catch up');
});

test('the renderer skips frames between draws and draws nothing under a full-page menu; the setting is saved',async()=>{
  const renderer=sourceFamily('renderer'),source=sourceFamily('controller');
  assert.ok(renderer.includes('const tick=t-(this.lastTick??t);this.lastTick=t;'));
  assert.ok(renderer.includes('if(!frameDue(t,this.due??t,tick)){requestAnimationFrame(v=>this.frame(v));return;}\n    this.due=nextDue(this.due??t,t,rate);'));
  // 3.147.0: the screen shake's offset is taken just before the draw; 3.149.0: the signal interference right after.
  assert.ok(renderer.includes('this.updateCamera(dt*1000);if(!this.isCovered?.()){this.shift=this.shakes.length?shakeOffset(this.shakes=liveImpulses(this.shakes,this.time),this.time):null;this.draw(this.time);if(this.glitchEnabled)this.glitchFrame();this.placeTargetCard();}'),'the clock and playback keep running while the battlefield is hidden');
  assert.ok(source.includes("renderer.frameRate=frameRate(read('ash-frame-rate'));"));
  // 3.177.0: the dark screen at the end of a run (src/outro.js) covers the field too.
  assert.ok(source.includes("renderer.isCovered=()=>$('#modal').open&&$('#modal').matches('.title,.standalone,.outro');"));
  assert.ok(source.includes("case 'frameRate':renderer.frameRate=nextFrameRate(renderer.frameRate);write('ash-frame-rate',String(renderer.frameRate));settings();break;"));
  // Only menus on an opaque backdrop may stop the drawing; a smaller dialog shows the battlefield behind its veil.
  const css=await read('../expansion.css');
  assert.ok(css.includes('#modal.title::backdrop{background:#0d1211}'));
  assert.ok(css.includes('#modal.standalone:not(.title)::backdrop{background:#0d1211}'));
});

// 3.236.0 (user: phones drain): a still field redraws at the idle rate; motion or input brings the chosen rate back.
test('idle: 12 a second when nothing moves, never above the chosen rate, and waking skips no more than one frame of the clock',()=>{
  assert.equal(activeRate(60,false,IDLE_TUNING.afterMs),12);assert.equal(activeRate(60,true,99999),60);assert.equal(activeRate(30,false,200),30);
  for(const rate of FRAME_RATES)assert.ok(activeRate(rate,false,99999)<=rate);
  assert.ok(1000/IDLE_TUNING.rate<100,'under the renderer\'s 100 ms cap on one step, so the clock keeps time while idle');
  for(const refresh of [60,90,120,144])assert.equal(drawsPerSecond(12,refresh),12,`${refresh} Hz`);
  assert.equal(wakeLast(1000,1080,50),1060);assert.equal(wakeLast(1070,1080,50),1070);
});

test('idle: every kind of motion on the field holds the chosen rate, and finished motion lets it go',async()=>{
  const {Renderer}=await import('../src/renderer.js'),{EXTRACTION_BEAM}=await import('../src/renderer-effects.js');
  const still=()=>({time:5000,effects:[],shakes:[],gore:[],glitches:[],objectGlitches:new Map(),callouts:{items:[]},zoomState:{tile:38,goal:38},extraction:null,rangeFlash:null,pace:null});
  const moving=extra=>Renderer.prototype.moving.call({...still(),...extra});
  assert.equal(moving({}),false);
  const live={start:4900,duration:200},over={start:1000,duration:200};
  for(const [name,extra] of Object.entries({playback:{isBusy:()=>true},scene:{pace:()=>null},effects:{effects:[{}]},shake:{shakes:[{}]},gore:{gore:[{}]},range:{rangeFlash:{}},zoom:{zoomState:{tile:38,goal:30}},
    beam:{extraction:{start:4900}},bubble:{callouts:{items:[{expires:5100}]}},glitch:{glitches:[live]},object:{objectGlitches:new Map([['a',live]])}}))assert.equal(moving(extra),true,name);
  // Leftovers that are only cleared by a later draw must not keep the field awake.
  for(const [name,extra] of Object.entries({beam:{extraction:{start:5000-EXTRACTION_BEAM.total-1}},bubble:{callouts:{items:[{expires:4000}]}},glitch:{glitches:[over]},object:{objectGlitches:new Map([['a',over]])}}))assert.equal(moving(extra),false,name);
});

// 3.248.0 (user): the deck acts when the finger goes down. The long-press buttons wait for the release, and the click that
// the release brings is dropped once, but never a click made by a key or a script.
test('deck buttons act on the press, except the ones with a long press',()=>{
  const source=sourceFamily('controller');
  assert.ok(source.includes("PRESS_WAITS=['grenade','item','skill']"));
  assert.ok(source.includes("e.target.closest('.control-deck button');"));
  assert.ok(source.includes('PRESS_WAITS.includes(b.dataset.action)'));
  assert.ok(source.includes('if(pressActed&&e.isTrusted&&e.detail>0){pressActed=false;return;}'));
});
