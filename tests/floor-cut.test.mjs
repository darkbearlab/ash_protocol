import test from 'node:test';
import assert from 'node:assert/strict';
import {BEGIN_BEATS,DARK_BEATS,FLOOR_CUT,cutArrived,cutPhase,darkBeat,linkBlocks} from '../src/floor-cut.js';
import {sourceFamily} from './helpers/source.mjs';

// 3.243.0 (user): between floors the signal cuts out and comes back on the new floor.
test('the cut runs break, collapse, dark, recover; the new floor shows only once the dark is over',()=>{
  const T=FLOOR_CUT,dark=T.breakMs+T.collapseMs+T.darkMs,total=dark+T.recoverMs;
  assert.deepEqual([0,T.breakMs,T.breakMs+T.collapseMs,dark,total].map(ms=>cutPhase(ms).name),['break','collapse','dark','recover','done']);
  assert.equal(cutArrived(dark-1),false);assert.equal(cutArrived(dark),true);assert.ok(total<=4000,'the user asked for longer beats (3.244.0); not longer than this on every floor');
  for(let ms=0,last=0;ms<total;ms+=7){const {p}=cutPhase(ms);assert.ok(p>=0&&p<1);last=p;}
});
test('the dark says lost, reconnecting, online, then the floor, each long enough to read',()=>{
  const seen=[];for(let p=0;p<1;p+=.002){const {name,q}=darkBeat(p);assert.ok(q>=0&&q<=1);if(seen.at(-1)!==name)seen.push(name);}
  assert.deepEqual(seen,['lost','again','online','place']);assert.ok(DARK_BEATS.every(([,ms])=>ms>=240));assert.equal(DARK_BEATS.reduce((a,b)=>b[1]>a[1]?b:a)[0],'place');
});
test('a mission starts in the dark, held behind its briefing: establishing, established, the floor, then the picture',()=>{
  const seen=[];for(let p=0;p<1;p+=.002){const {name}=darkBeat(p,true);if(seen.at(-1)!==name)seen.push(name);}assert.deepEqual(seen,['link','up','place']);
  const dark=BEGIN_BEATS.reduce((n,[,ms])=>n+ms,0);assert.equal(cutPhase(0,{begin:true}).name,'dark');assert.equal(cutPhase(dark,{begin:true}).name,'recover');assert.equal(cutPhase(dark,{begin:true,calm:true}).name,'fade-in');
  assert.equal(cutArrived(1e9,{begin:true,held:true}),false,'however long the briefing is read');
  const source=sourceFamily('controller');assert.ok(source.includes('startMissionCut(()=>{floorToast();update();});showBriefing();'));assert.ok(source.includes("if(floorCut?.held&&!$('#modal').open){floorCut.held=false;"));
});
test('reduced motion and interference off get a plain fade with no tearing or static',()=>{
  const names=new Set();for(let ms=0;ms<8000;ms+=5)names.add(cutPhase(ms,{calm:true}).name);
  assert.deepEqual([...names],['fade-out','dark','fade-in','done']);assert.equal(cutArrived(FLOOR_CUT.calmOutMs+FLOOR_CUT.calmDarkMs,{calm:true}),true);
});
test('the turn is saved before the cut, arrival waits behind it, and nothing can be done until it ends',()=>{
  const source=sourceFamily('controller'),renderer=sourceFamily('renderer'),act=source.slice(source.indexOf('function act(type,arg) {'));
  assert.ok(act.indexOf('persist();')<act.indexOf('startFloorCut(floorBefore'));
  assert.ok(act.includes("startFloorCut(floorBefore,()=>{if(steps.length)present();else notifyLatest();update();});return success;"));
  assert.ok(act.includes('if(playback||floorCut||'));assert.ok(source.includes('calmCut=()=>renderer.reduceMotion||!renderer.glitchEnabled'));
  assert.ok(renderer.includes('if(cut&&!cutArrived(ms,cut)){paintCut(this.canvas,cut,ms,this.dpr);return;}'),'the new floor is not drawn early');
});
// 3.246.0 (user): the link bar's blocks come up in a shuffled order, some amber first.
test('the link blocks light one by one out of order, some through amber, and all are linked by the end',()=>{
  const orders=new Set();let amber=0,blocks=0;
  for(let seed=0;seed<200;seed++){
    const done=[],wait=new Set();let last=linkBlocks(0,seed);assert.ok(last.every(v=>v<2));
    for(let q=0;q<=1;q+=.002){const now=linkBlocks(q,seed);now.forEach((v,i)=>{assert.ok(v>=last[i],'never goes back');if(v===1)wait.add(i);if(v===2&&last[i]<2)done.push(i);});last=now;}
    assert.ok(linkBlocks(.95,seed).every(v=>v===2));assert.equal(new Set(done).size,14);orders.add(done.join());amber+=wait.size;blocks+=14;
  }
  assert.equal(orders.size,200);assert.ok(amber/blocks>.25&&amber/blocks<.5,'some, not most');
});
