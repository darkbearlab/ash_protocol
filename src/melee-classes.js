import {t} from './i18n.js';
import {isBossClass} from './enemy-data.js';
import {interruptEnemyIntent} from './enemy-intents.js';
import {pinned} from './suppression.js';
import {classPerkRank,CLASS_PERK_TUNING} from './class-perks.js';
import {activeTrait,healActor} from './traits.js';
import {DIRECTIONS,distance,lineOfSight} from './world.js';
import {disguised} from './concealed.js';   // 3.217.0 埋伏
import {sweptGrid,sweptClear} from './line-move.js';
import {WEAPONS,ENEMY_TYPES} from './data.js';
import {isDark} from './lighting.js';
import {presentStep} from './presentation.js';
import {enemyDisplayName as enemyName} from './enemy-affixes.js';
import {playerCallout} from './callouts.js';
// camoMelee (3.210.0): the ninja's melee damage while its camouflage is on, multiplied with the ambush's.
export const MELEE_TUNING={bloodlust:.2,spiritMax:5,spiritReduction:.05,spiritDelay:5,spiritInterval:2,bladeDamage:.1,bladeReduction:.1,ambush:1.5,ambushCooldown:1,duelist:15,camoEvasion:30,camoMelee:1.5,strikeEvasion:20,tenchuReduction:.5,strikeTurns:2};
export const GRAPPLE_RANGE=5,GRAPPLE_COOLDOWN=4,CAMO_DURATION=5,CAMO_COOLDOWN=10;
// 3.210.0 (user decisions 2026-10-01, docs/MELEE_CLASSES.md 迷彩中的連斬). The numbers are Claude's starting points.
// - 穩刃 sure_blade: the ninja's own melee (blade, bump, hook blade) lands at a fixed SURE_BLADE percent, whatever the
//   modifiers (evasion, darkness, suppression, a blind swing).
// - 天誅 Tenchu (3.211.0; 3.210.0's 鉤刃 hook blade, renamed by the user — the code keeps the hookBlade ids, which run logs
//   and replays store): while the camouflage is on, the blade carries a short line that pulls only the ninja, then
//   strikes, all in one action; the ninja shouts 「天誅！」 every time. See hookBladePlan below for the line and the landing.
export const SURE_BLADE=99,HOOK_BLADE_RANGE=4;
// 3.249.0 (user): a melee hit of the ninja's own (sure_blade) on an enemy makes it harder to hit, ranged and melee, by
// strikeEvasion; a Tenchu that lands also cuts the direct damage it takes by tenchuReduction. Both last strikeTurns enemy
// phases, the one right after the blow included; another hit starts the count again, it never adds up. The state
// (`strikeGuard`: turns left of each) is only on a player that has some left. The numbers are Claude's starting points.
export function strikeGuard(p,tenchu=false){if(!activeTrait(p,'sure_blade'))return;const s=p.strikeGuard||{evasion:0,armor:0};p.strikeGuard={evasion:MELEE_TUNING.strikeTurns,armor:tenchu?MELEE_TUNING.strikeTurns:s.armor};}
export function tickStrikeGuard(p){const s=p.strikeGuard;if(!s)return;const next={evasion:Math.max(0,s.evasion-1),armor:Math.max(0,s.armor-1)};if(next.evasion||next.armor)p.strikeGuard=next;else delete p.strikeGuard;}
export const strikeDefense=(p,damage)=>p.strikeGuard?.armor>0?Math.max(1,Math.ceil(damage*(1-MELEE_TUNING.tenchuReduction))):damage;
export const validStrikeGuard=s=>s===undefined||Boolean(s)&&typeof s==='object'&&!Array.isArray(s)&&Object.keys(s).length===2&&['evasion','armor'].every(k=>Number.isInteger(s[k])&&s[k]>=0)&&s.evasion+s.armor>0;
export const camoActive=p=>(p?.skillState?.camouflage?.remaining||0)>0;
// The camouflage's own multiplier on a melee hit of yours (never on a bare-handed one, like the ambush).
export const camoMultiplier=(p,w)=>camoActive(p)&&!w?.unarmed?MELEE_TUNING.camoMelee:1;
export const spiritLimit=p=>MELEE_TUNING.spiritMax+classPerkRank(p,'berserker_fury')*CLASS_PERK_TUNING.fury;
export const freshSpirit=()=>({stacks:0,lastKill:null});
export const bladeCount=p=>activeTrait(p,'blade_stash')?p.owned.filter(slot=>WEAPONS[p.weaponBases[slot]]?.melee).length:0;
export const bladeMultiplier=p=>1+bladeCount(p)*MELEE_TUNING.bladeDamage;
export function meleeDefense(p,damage){const spirit=activeTrait(p,'battle_spirit')?(p.battleSpirit?.stacks||0):0;return Math.max(1,Math.ceil(damage*Math.max(0,1-bladeCount(p)*MELEE_TUNING.bladeReduction)*(1-spirit*MELEE_TUNING.spiritReduction)));}
export function tickSpirit(g){const p=g.player,s=p.battleSpirit;if(!s?.stacks||s.lastKill===null)return;const rank=classPerkRank(p,'berserker_endure'),delay=MELEE_TUNING.spiritDelay+rank*CLASS_PERK_TUNING.endureDelay,interval=MELEE_TUNING.spiritInterval+rank*CLASS_PERK_TUNING.endureInterval,elapsed=g.turn-s.lastKill;if(elapsed>=delay&&(elapsed-delay)%interval===0)s.stacks--;}
// Ambush (3.48.2, user call): target disabled, target or ninja standing in smoke, target not yet alert, or the ninja in the dark.
// Smoke is checked by position: adjacent units always see each other, so the old "target cannot see you" test never fired in melee reach.
export const inSmoke=(g,pos)=>Boolean(g.smoke?.some(s=>!['toxic','haze','steam'].includes(s.kind)&&s.cells.some(q=>q.x===pos.x&&q.y===pos.y)));   // mist is not smoke (3.134.0); nor are light smoke and steam, which hide no one (3.202.0)
export function ambushReady(g,target){const p=g.player;return Boolean(target&&g.enemies.includes(target)&&activeTrait(p,'ambush')&&(target.control?.disabled>0||inSmoke(g,target)||inSmoke(g,p)||!target.alert||isDark(g,p)));}
export const ambushMultiplier=p=>MELEE_TUNING.ambush+classPerkRank(p,'ninja_ambush')*CLASS_PERK_TUNING.ambush;
export function shortenCamo(p){const s=p.skillState?.camouflage;if(s&&!s.remaining)s.cooldown=Math.max(0,s.cooldown-MELEE_TUNING.ambushCooldown);}
export function meleeReward(g,target,before){const p=g.player,actual=Math.max(0,before-Math.max(0,target.hp));if(actual<=0)return;
 if(p.hp>0&&activeTrait(p,'bloodlust'))healActor(p,Math.floor(actual*(MELEE_TUNING.bloodlust+classPerkRank(p,'berserker_thirst')*CLASS_PERK_TUNING.thirst)));
 if(target.hp<=0&&activeTrait(p,'battle_spirit'))p.battleSpirit={stacks:Math.min(spiritLimit(p),p.battleSpirit.stacks+1),lastKill:g.turn};
}
// Duel: exactly one alert enemy within its sensing range can see the ninja right now. Shared with the status line.
export const duelActive=g=>{const p=g.player;return activeTrait(p,'duelist')&&g.enemies.filter(e=>e.hp>0&&e.alert&&!e.concealed&&distance(e,p)<=Math.max(10,ENEMY_TYPES[e.type].range)&&g.sight(e,p)).length===1;};   // concealed: 3.217.0
export function defensiveEvasion(g,attacker,target){
 if(target!==g.player||!g.enemies.includes(attacker))return 0;
 const p=g.player;let bonus=p.skillState?.camouflage?.remaining>0?MELEE_TUNING.camoEvasion:0;
 if(p.strikeGuard?.evasion>0)bonus+=MELEE_TUNING.strikeEvasion;
 if(duelActive(g))bonus+=MELEE_TUNING.duelist;
 return bonus;
}
export function grapplePlan(g,id=g.target){
 const p=g.player,e=g.enemies.find(e=>e.id===id&&e.hp>0),slot=g.bumpMeleeSlot();

 if(!e||disguised(e)||distance(p,e)>GRAPPLE_RANGE||(!g.visible(e)||!g.shotClear(p,e)))return {reason:t('melee-classes.grappleTarget',{range:GRAPPLE_RANGE}),why:'target'};
 const dash=activeTrait(e,'large')||isBossClass(e),mover=dash?p:e,anchor=dash?e:p;
 if(dash&&(pinned(p)||p.skillState?.anchor?.remaining))return {reason:t('melee-classes.grappleFixed'),why:'fixed'};
 const point=pullLanding(g,mover,anchor);
 if(!point)return {reason:t('melee-classes.grappleLanding'),why:'landing'};
 return {enemy:e,mover,point,dash,slot};
}
export function useGrapple(g,id){
 const plan=grapplePlan(g,id);if(plan.reason)return g.fail(plan.reason);
 const {enemy,mover,point,dash,slot}=plan,p=g.player;
 const state=p.skillState.grapple;if(!state||state.cooldown)return false;
 state.remaining=0;state.cooldown=GRAPPLE_COOLDOWN;
 presentStep(g,()=>{const from={x:mover.x,y:mover.y};Object.assign(mover,point);mover.moved=distance(from,point)>0;mover.moveDelta=[0,0];
  if(!dash&&mover.moved){interruptEnemyIntent(mover,'displaced');mover.charge=false;mover.windup=0;mover.aim=null;mover.focusTarget=null;mover.fireChain=null;}
  g.effects.push({type:'pulse',from,to:{...point},radius:.5,color:'#d9bd7b',damage:0});g.reveal();
 });
 g.target=enemy.id;return g.strike({id:enemy.id,x:enemy.x,y:enemy.y},slot);
}
// 3.211.0 天誅 Tenchu (user decisions 2026-10-01, docs/MELEE_CLASSES.md 下一版：天誅): what a strike at the locked (or
// named) enemy would do. A reason (why: camo, blade, target, line, fixed, room) or {enemy, point, slot, from, swap};
// `point` is the ninja's own tile when it strikes in place. `slot` is the melee weapon that strikes: the one in hand if
// it is a blade (not a spear's thrust), else the bump weapon.
// - The line (tenchuLine) passes through units and cover — crates, solid props, low partitions — but not walls; a
//   closed door or a full partition counts as a wall. The target is its end.
// - 2 to HOOK_BLADE_RANGE tiles away: the ninja lands on a free tile beside the target on its own side (tenchuLanding);
//   with none, it cannot be used and costs nothing.
// - Next to the target: through it to the tile on its far side when the ninja can stand there and strike from there
//   (`swap`), else a strike where it stands.
// Pure: no RNG and no state change, so the button, the map preview and the target card can all read it.
export function hookBladePlan(g,id=g.target,slot=hookSlot(g)){
 const p=g.player,e=g.enemies.find(e=>e.id===id&&e.hp>0),from={x:p.x,y:p.y};
 if(!camoActive(p))return {reason:t('melee-classes.hookCamo'),why:'camo'};
 if(slot===undefined||!g.weaponAt(slot)?.melee||g.weaponAt(slot).thrust)return {reason:t('melee-classes.hookBlade'),why:'blade'};
 if(!e||disguised(e)||distance(p,e)>HOOK_BLADE_RANGE||!g.visible(e))return {reason:t('melee-classes.hookTarget',{range:HOOK_BLADE_RANGE}),why:'target'};
 if(!tenchuLine(g,p,e))return {reason:t('melee-classes.hookLine'),why:'line'};
 const fixed=pinned(p)||p.skillState?.anchor?.remaining>0;
 if(distance(p,e)===1){
  const far={x:2*e.x-p.x,y:2*e.y-p.y};
  if(!fixed&&tenchuStand(g,far)&&g.canCross(far,e)&&tenchuLine(g,p,far))return {enemy:e,point:far,slot,from,swap:true};
  if(g.canCross(p,e))return {enemy:e,point:from,slot,from};
  return fixed?{reason:t('melee-classes.hookFixed'),why:'fixed'}:{reason:t('melee-classes.hookRoom'),why:'room'};
 }
 if(fixed)return {reason:t('melee-classes.hookFixed'),why:'fixed'};
 const point=tenchuLanding(g,p,e);
 if(!point)return {reason:t('melee-classes.hookRoom'),why:'room'};
 return {enemy:e,point,slot,from};
}
const hookSlot=g=>{const w=g.weapon;return w?.melee&&!w.thrust?g.player.weapon:g.bumpMeleeSlot();};
// The Tenchu line from `a` to `b`: walls stop it, and so do the edges that stop sight (a closed door, a full partition);
// units, props and low partitions do not.
export const tenchuLine=(g,a,b)=>lineOfSight(g.grid,a,b,g.barriers,'sight');
// A tile the ninja can land on: floor it may stand on (no pit, no solid prop) with no living unit on it, brood included.
const tenchuStand=(g,q)=>g.passable(q.x,q.y)&&![g.player,...g.enemies.filter(o=>o.hp>0),...g.activeAllies].some(o=>o.x===q.x&&o.y===q.y);
// The landing for a target 2+ tiles away: a neighbour of the target on the ninja's side, the one the line enters it from
// first (along the longer axis; the horizontal one on an exact diagonal), from which the blade can reach it.
export function tenchuLanding(g,p,e){
 const dx=e.x-p.x,dy=e.y-p.y,across=dx?{x:e.x-Math.sign(dx),y:e.y}:null,down=dy?{x:e.x,y:e.y-Math.sign(dy)}:null;
 return (Math.abs(dy)>Math.abs(dx)?[down,across]:[across,down]).filter(Boolean).find(q=>tenchuStand(g,q)&&g.canCross(q,e)&&tenchuLine(g,p,q))||null;
}
// The Tenchu itself (one paid action, from Game.fire or the skill button while camouflaged): the plan is drawn again
// when the ninja's turn comes, so a target that moved but is still in reach is struck where it stands now; one that is
// gone, out of reach or boxed in costs the action and nothing happens (as the grapple). When it goes, the ninja shouts.
export function useHookBlade(g,id,slot){
 const plan=hookBladePlan(g,id,slot);if(plan.reason)return g.fail(plan.reason);
 const {enemy,point,from}=plan,p=g.player;
 playerCallout(g,'tenchu');
 if(point.x!==from.x||point.y!==from.y)presentStep(g,()=>{
  Object.assign(p,point);p.moved=true;p.moveDelta=[0,0];p.facing=[Math.sign(enemy.x-p.x),Math.sign(enemy.y-p.y)];
  // The grapple lines' own pull, in the grapple's steel: the line bites beside the target (or, through it, behind it)
  // and reels the ninja in.
  g.effects.push({type:'tonguePull',sourceId:'player',grapple:true,from,to:{...point},origin:plan.swap?{...point}:{x:enemy.x,y:enemy.y},damage:0});
  g.log(t(plan.swap?'melee-classes.hookThrough':'melee-classes.hookPulled',{target:enemyName(enemy)}));g.reveal();
 });
 g.target=enemy.id;return g.strike({id:enemy.id,x:enemy.x,y:enemy.y},plan.slot,true);
}
export function validMeleeState(p,turn){const s=p.battleSpirit;return s&&typeof s==='object'&&!Array.isArray(s)&&Object.keys(s).length===2&&Number.isInteger(s.stacks)&&s.stacks>=0&&s.stacks<=spiritLimit(p)&&(s.lastKill===null?s.stacks===0:Number.isSafeInteger(s.lastKill)&&s.lastKill>=1&&s.lastKill<=turn);}

// Shared swept pull geometry; preserves grapple candidate and tie order.
export function pullLanding(g,mover,anchor){
 // Straight swept path (src/line-move.js, 3.132.0): occupied/solid cells excluded; a diagonal corner needs an open side.
 const grid=sweptGrid(g,mover);
 const choices=DIRECTIONS.map(([dx,dy])=>({x:anchor.x+dx,y:anchor.y+dy})).filter(q=>g.passable(q.x,q.y)&&sweptClear(g,mover,q,grid)&&g.canCross(q,anchor)).sort((a,b)=>distance(a,mover)-distance(b,mover));
 return choices[0]||null;
}
