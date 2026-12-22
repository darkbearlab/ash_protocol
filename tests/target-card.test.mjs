import test from 'node:test';
import assert from 'node:assert/strict';
import {Game,SIZE,makeEnemy} from '../src/engine.js';
import {targetDetails,targetCardPlacement,actorObstacle,cardNudge,CARD_INSET} from '../src/target-card.js';
import {Renderer} from '../src/renderer.js';

function arena(){const g=new Game(51);g.barriers=[];g.grid=Array.from({length:SIZE},()=>Array(SIZE).fill(1));Object.assign(g.player,{x:10,y:10,plates:0});g.enemies=[];g.items=[];g.props=[];g.hazards=[];g.marks=[];g.reveal();return g;}
test('target card reports actual health, shot chance, distance, cover and target state',()=>{
  const g=arena(),e=makeEnemy('rifleman',14,10,'e');g.enemies=[e];g.props=[{x:13,y:10,type:'cover',hp:65,maxHp:65}];g.reveal();
  let details=targetDetails(g);assert.equal(details.name,'斷訊槍兵');assert.equal(details.hp,'HP 22 / 22');assert.equal(details.chance,'命中 70%');assert.equal(details.cover,'箱體掩護');assert.equal(details.distance,'距離 4 格\n射程 7 格 · 有效 3–5');
  e.moved=true;e.charge=true;details=targetDetails(g);assert.equal(details.chance,'命中 48%');assert.match(details.state,/移動中/);assert.match(details.state,/即將攻擊/);
  e.x=19;g.reveal();details=targetDetails(g);assert.equal(details.withinRange,false);assert.equal(details.chance,'無法射擊');assert.match(details.state,/超出射程/);
  g.enemies=[];g.target=null;assert.equal(targetDetails(g),null);
});
test('destructible targets show health without claiming enemy cover or movement',()=>{
  const g=arena();g.props=[{id:'barrel',type:'barrel',x:11,y:10,hp:18,maxHp:18}];g.target='barrel';const d=targetDetails(g);assert.equal(d.name,'爆裂油桶');assert.equal(d.hp,'HP 18 / 18');assert.equal(d.cover,'可破壞物');assert.equal(d.chance,'命中 99%');
});
test('target cards belong to one of three corners, stay inside viewport edges and keep the target clear',()=>{
  for(const side of [262,320,388,480])for(const target of [{x:20,y:20},{x:side-20,y:20},{x:20,y:side-20},{x:side-20,y:side-20},{x:side/2+35,y:side/2}]){
    const player={x:side/2,y:side/2},p=targetCardPlacement({target,player,tile:32,width:side,height:side,cardWidth:160,cardHeight:94});
    assert.ok(p);assert.ok(['top-right','bottom-right','bottom-left'].includes(p.corner));assert.ok(p.x>=0&&p.y>=0&&p.x+p.w<=side&&p.y+p.h<=side);
    for(const point of [target])assert.ok(!(point.x>=p.x&&point.x<=p.x+p.w&&point.y>=p.y&&point.y<=p.y+p.h),JSON.stringify({side,target,p}));
  }
});
test('waiting combines reduction, evasion and next-shot aim, without stacking or spending on invalid input',()=>{
  const g=arena(),e=makeEnemy('rifleman',14,10,'e');e.charge=true;e.windup=1;g.enemies=[e];g.reveal();g.rng=Object.assign(()=>0,{state:()=>0});
  g.action('wait');assert.equal(g.player.hp,91);/* 3.137.0: floor-1 enemy damage +1 a floor */assert.equal(g.accuracy(e,g.player).chance,82);assert.equal(g.accuracy(g.player,e).chance,99);
  const turn=g.turn;assert.equal(g.action('move',[1,1]),false);assert.equal(g.turn,turn);assert.equal(g.player.guard,true);
  g.action('wait');assert.equal(g.player.hp,82);assert.equal(g.player.guard,true);/* 3.137.0: 18 halved is 9 */
  const restored=Game.restore(g.serialize());assert.equal(restored.player.guard,true);assert.equal(restored.player.evasive,true);assert.equal(restored.player.focus,true);
  restored.action('move',[0,1]);assert.equal(restored.player.guard,false);assert.equal(restored.player.focus,false);assert.equal(restored.player.evasive,false);
});
test('waiting reduction does not carry into the next player grenade and does not protect against fire',()=>{
  const g=arena();g.action('wait');g.action('grenade',{x:10,y:10});assert.equal(g.player.hp,45);assert.equal(g.player.guard,false);
  const other=arena();other.hazards=[{x:10,y:10,type:'fire'}];other.action('wait');assert.equal(other.player.hp,88);assert.equal(other.player.guard,true);
});

test('dense layouts keep the target clear but may overlap other enemies in one of the three corners',()=>{
  const overlaps=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
  let shown=0,omitted=0;
  for(const width of [128,200,262,320,480])for(const tile of [16,32,45,72])for(let seed=0;seed<20;seed++){
    const fallbackActors=seed%2===0;
    const target={x:width*.7,y:width*.5},player={x:width/2,y:width/2};
    const blockers=Array.from({length:seed},(_,i)=>actorObstacle({x:(i*83+seed*31)%width,y:(i*47+seed*17)%width},tile,fallbackActors));
    const card=targetCardPlacement({target,player,tile,width,height:width,cardWidth:120,cardHeight:78,blockers,fallbackActors});
    if(!card){omitted++;continue;}shown++;
    assert.ok(card.x>=5&&card.y>=5&&card.x+card.w<=width-5&&card.y+card.h<=width-5);
    assert.equal(overlaps(card,actorObstacle(target,tile,fallbackActors)),false);assert.ok(['top-right','bottom-right','bottom-left'].includes(card.corner));
  }
  assert.ok(shown>0);assert.ok(omitted>0);
  assert.equal(targetCardPlacement({target:{x:64,y:64},player:{x:32,y:32},tile:32,width:128,height:128,cardWidth:120,cardHeight:200}),null,'never clamp the measured height and accidentally overflow into enemies');
});

test('renderer invalidates placement when camera moves and rounds measured card bounds outward',()=>{
  const game=arena();game.enemies=[makeEnemy('rifleman',14,10,'e')];game.reveal();
  const attributes=new Map(),link={setAttribute:(k,v)=>attributes.set(k,v),removeAttribute:k=>attributes.delete(k)};
  const card={hidden:false,style:{},classList:{toggle(){}},getBoundingClientRect:()=>({height:77.4})};
  const renderer=Object.assign(Object.create(Renderer.prototype),{game,effects:[],time:0,w:320,h:320,tile:32,camera:{x:10,y:10},sprites:{complete:true,naturalWidth:128},targetUI:{card,link,path:link,dirty:true}});
  renderer.placeTargetCard();const frame=renderer.targetUI.frame;
  assert.equal(renderer.targetUI.height,78);assert.equal(card.style.visibility,'visible');
  renderer.camera.x=11;renderer.placeTargetCard();assert.notEqual(renderer.targetUI.frame,frame);
  renderer.h=64;renderer.placeTargetCard();assert.equal(card.style.visibility,'hidden');assert.ok(attributes.has('hidden'));
  renderer.h=320;renderer.placeTargetCard();assert.equal(card.style.visibility,'visible');assert.equal(attributes.has('hidden'),false);
});

test('corner choice prioritizes clear target, then fewest enemies, then least enemy overlap',()=>{
  const args={target:{x:160,y:160},player:{x:120,y:160},tile:32,width:320,height:320,cardWidth:100,cardHeight:80};
  assert.equal(targetCardPlacement(args).corner,'top-right');
  const top={x:215,y:5,w:100,h:80},right={x:215,y:235,w:100,h:80},left={x:5,y:235,w:100,h:80};
  assert.equal(targetCardPlacement({...args,blockers:[top]}).corner,'bottom-right');
  assert.equal(targetCardPlacement({...args,blockers:[top,right]}).corner,'bottom-left');
  const crowded=targetCardPlacement({...args,blockers:[top,top,right,left]});assert.equal(crowded.corner,'bottom-right');assert.equal(crowded.rank[0],1);
  assert.equal(targetCardPlacement({...args,blockers:[top,right,{...left,w:10}]}).corner,'bottom-left');
  assert.equal(targetCardPlacement({...args,target:{x:265,y:45},blockers:[right,left]}).corner,'bottom-right','target exclusion outranks avoiding every other enemy');
});
test('equally clear corners retain previous position and bottom candidates leave room for map controls',()=>{
  const args={target:{x:160,y:160},player:{x:120,y:160},tile:32,width:320,height:320,cardWidth:100,cardHeight:80};
  assert.equal(targetCardPlacement({...args,previousCorner:'bottom-left'}).corner,'bottom-left');
  const card=targetCardPlacement({...args,previousCorner:'bottom-left',bottomInset:44});assert.equal(card.y+card.h,271);assert.ok(card.link.x>=card.x&&card.link.x<=card.x+card.w);assert.ok(card.link.y>=card.y&&card.link.y<=card.y+card.h);
});

test('equally unobstructed cards prefer the shortest connector over an old far corner',()=>{
  const args={player:{x:160,y:160},tile:32,width:320,height:400,cardWidth:100,cardHeight:80,bottomInset:44};
  for(const [target,corner]of [[{x:180,y:50},'top-right'],[{x:180,y:325},'bottom-right'],[{x:140,y:325},'bottom-left']]){
    const card=targetCardPlacement({...args,target,previousCorner:corner==='top-right'?'bottom-left':'top-right'});
    assert.equal(card.corner,corner);
  }
  const target={x:140,y:325},near={x:5,y:271,w:100,h:80};
  assert.equal(targetCardPlacement({...args,target,blockers:[near]}).corner,'bottom-right','avoiding an enemy still takes priority over a shorter line');
});

// 3.238.0: a card nothing has moved is left alone: no sight checks and no writes to the page.
test('the card is worked out again only when something it is placed by changes',()=>{
  const game=arena();game.enemies=[makeEnemy('rifleman',14,10,'e')];game.reveal();const id=game.target;assert.ok(game.targeted);
  let writes=0;const link={setAttribute:()=>writes++,removeAttribute:()=>writes++},card={hidden:false,style:{},classList:{toggle(){}},getBoundingClientRect:()=>({height:77.4})};
  const r=Object.assign(Object.create(Renderer.prototype),{game,effects:[],time:0,w:320,h:320,tile:32,camera:{x:10,y:10},sprites:{complete:true,naturalWidth:128},targetUI:{card,link,path:link,dirty:true}});
  const worked=()=>{const before=r.targetUI.last;r.placeTargetCard();return r.targetUI.last!==before;};
  assert.equal(worked(),true);writes=0;for(let i=0;i<5;i++)assert.equal(worked(),false);assert.equal(writes,0);
  for(const [label,change] of Object.entries({camera:()=>{r.camera={x:10.5,y:10};},zoom:()=>{r.tile=30;},turn:()=>{game.turn++;},update:()=>{r.targetUI.dirty=true;}})){change();assert.equal(worked(),true,label);assert.equal(worked(),false,label);}
  r.effects=[{type:'move',time:0,travel:100}];r.placeTargetCard();assert.equal(r.targetUI.last,null,'every frame while something slides');r.effects=[];assert.equal(worked(),true,'and once more when it has arrived');
  game.target=null;assert.equal(worked(),true);assert.equal(card.style.visibility,'hidden');writes=0;assert.equal(worked(),false);assert.equal(writes,0,'no target: hidden once, not every frame');
  game.target=id;assert.equal(worked(),true);assert.equal(card.style.visibility,'visible');
});

// 3.240.0 (user): the card never covers the player or the target.
const crosses=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
test('wherever the two stand, the card covers neither; it leaves its corner only when no corner is clear',()=>{
  let slid=0,cornered=0;const size={tile:30,width:375,height:375,cardWidth:104,bottomInset:CARD_INSET};
  for(const cardHeight of [110,170,230])for(let px=0;px<=375;px+=75)for(let py=0;py<=375;py+=75)for(let tx=0;tx<=375;tx+=75)for(let ty=0;ty<=375;ty+=75){
    const player={x:px,y:py},target={x:tx,y:ty},card=targetCardPlacement({...size,cardHeight,player,target});if(!card)continue;
    for(const p of [player,target])assert.ok(!crosses(card,actorObstacle(p,30)),JSON.stringify({cardHeight,player,target,card}));
    assert.ok(card.x>=5&&card.y>=5&&card.x+card.w<=370&&card.y+card.h<=331);if(card.slid)slid++;else cornered++;
  }
  assert.ok(slid>0&&cornered>slid*5,`${slid} slid, ${cornered} in a corner`);
});
test('a dragged view keeps the card where it is until it would cover one of the two, then takes the spot covering fewest others',()=>{
  const args={tile:30,width:375,height:375,cardWidth:104,cardHeight:110,bottomInset:CARD_INSET,player:{x:120,y:150},hold:true,previousCorner:'bottom-left'};
  assert.equal(targetCardPlacement({...args,target:{x:330,y:200}}).corner,'bottom-left','a nearer corner does not pull it over');
  assert.notEqual(targetCardPlacement({...args,hold:false,target:{x:330,y:200}}).corner,'bottom-left');
  assert.equal(targetCardPlacement({...args,player:{x:60,y:280},target:{x:200,y:170},blockers:[{x:300,y:20,w:40,h:40}]}).corner,'bottom-right');
  assert.equal(targetCardPlacement({...args,player:{x:60,y:280},target:{x:200,y:170},blockers:[{x:300,y:260,w:40,h:40}]}).corner,'top-right');
});
test('a tall card moves the camera a little off the line of the two, no more than it takes, and both stay in view',()=>{
  const at={player:{x:10,y:10},target:{x:18,y:10},lean:{x:4,y:0},tile:30,width:375,height:375,cardWidth:104,bottomInset:CARD_INSET};at.points=[at.target];
  assert.deepEqual(cardNudge({...at,cardHeight:120}),{x:0,y:0},'a corner is already clear');
  const step=cardNudge({...at,cardHeight:185});assert.equal(step.x,0);assert.ok(Math.abs(step.y)>0&&Math.abs(step.y)<=1.5,JSON.stringify(step));
  const seen=p=>({x:187.5+(p.x-10-4-step.x)*30,y:187.5+(p.y-10-step.y)*30}),card=targetCardPlacement({...at,cardHeight:185,player:seen(at.player),target:seen(at.target)});
  assert.ok(card&&!card.slid,'and the card has its corner');assert.deepEqual(cardNudge({...at,cardHeight:185,held:step}),step);
  assert.deepEqual(cardNudge({...at,cardHeight:400}),{x:0,y:0},'no room for the card at all: leave the view alone');
});
