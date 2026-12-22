import {t} from './i18n.js';
import {disguised,disguiseProp,knownEnemy} from './concealed.js';   // 3.217.0 埋伏
import {bandLabel} from './range-band.js';
import {enemyDisplayName,enemyArmor} from './enemy-affixes.js';
import {cardEnemyName} from './affix-ui.js';
import {factionTag,ELITE_VISUAL,NONCOMBATANT_LABEL} from './enemy-visuals.js';
import {isNoncombatant} from './enemy-data.js';
import {suppressionTag} from './suppression-ui.js';
import {nestStyle,NEST_STYLES} from './runtime-enemies.js';
import {lightingEffects,enemyFlashlightOn,isLamp} from './lighting.js';
import {missionTarget} from './missions.js';
import {isContainer,containerName} from './containers.js';
import {FURNITURE} from './modules.js';
import {isBarrier,barrierName} from './barriers.js';
import {initiative,activeTrait,traitLabels} from './traits.js';
import {ENEMY_TYPES,distance,bracingBonus} from './engine.js';
import {coneTargets,pelletChance} from './shotgun.js';
import {lancePath} from './lance.js';
import {toxicShot} from './swarm-fields.js';
import {hazeShot} from './vents.js';
import {coverEffects} from './cover.js';
import {fooled} from './field-gear.js';
import {grapplePlan,hookBladePlan,ambushReady,camoActive,MELEE_TUNING} from './melee-classes.js';
import {crashBonus} from './swarm-bosses.js';   // 3.205.0
import {isAnchor} from './rift.js';   // 3.226.0
import {specialCard} from './enemy-specials.js';   // 3.206.1: each special's lines (a paint, a gun, a tongue, a charge, an egg sac, fire, venting, a flamethrower)
// Melee-class hints on the card (3.47.1): the hook's pull or dash, and whether an ambush would land.
const meleeHints=(game,target)=>{const p=game.player,hints=[];
  if(p.prepared.skill==='grapple'&&!p.skillState.grapple?.cooldown){const plan=grapplePlan(game,target.id);if(!plan.reason)hints.push(plan.dash?t('target-card.grappleCharge'):t('target-card.grapplePull'));}
  // 3.210.0: the hook blade can reach it (camouflage on, out of reach), and the camouflage's own melee multiplier.
  const hook=camoActive(p)&&distance(p,target)>1&&!hookBladePlan(game,target.id).reason;if(hook)hints.push(t('target-card.hookBlade'));
  if(camoActive(p)&&(hook||game.weapon.melee))hints.push(t('target-card.camoMelee',{n:MELEE_TUNING.camoMelee}));
  if(ambushReady(game,target))hints.push(`${t('melee-ui.ambush',{ambush:MELEE_TUNING.ambush})}`);return hints;};

// 3.112.0: a cone weapon says how many targets one shell reaches, which damage band the locked one is in, and warns
// when a friend stands in the cone.
// 3.141.0: the damage band gave way to the pellet count, which the chance line shows; 貫穿 says how many units its beam
// crosses and warns about friends on it too.
function coneNotes(game,target,withinRange){
  const w=game.weapon;
  if(!(w.cone||w.lance)||!withinRange||!game.enemies.includes(target))return [];
  const reached=w.cone?coneTargets(game,game.player,target,w,false,{preview:true}):lancePath(game,game.player,target,w.range).units.filter(o=>!game.enemies.includes(o)||knownEnemy(o)),friends=reached.filter(o=>!game.enemies.includes(o)).length;
  return [`${t('target-card.reached',{v:w.cone?t('target-card.cone'):t('target-card.lance'),reachedLength:reached.length})}`,friends?`${t('target-card.friendsInCone',{friends})}`:''];
}
// 3.203.0: a flamer's own armour shows once it has shown itself as one (unrevealed affixes stay off the screen).
// 3.206.0: an overheated arsonist shows the 0 it has while it vents (src/rebel-bosses.js).
const shownArmor=target=>target.overheat>0||target.affixes?.some(a=>a.id==='flamer'&&a.revealed)?enemyArmor(target):ENEMY_TYPES[target.type]?.armor||0;
// 3.141.0 (docs/WEAPONS.md): a shotgun aimed at an enemy shows its pellets instead of one chance: how many reach at this
// distance, each pellet's damage and its flat chance. 3.142.0 (playtest): the damage is what a pellet really does to
// this target, after its armour, its cover and toxic mist, with the raw figure beside it when they differ.
function pelletLine(game,target){
  const w=game.weapon,p=game.player;if(!w.cone||!game.enemies.includes(target))return null;
  const {count,min,max}=game.pelletDamage(p.weapon,target),toxic=toxicShot(game,p,target,w),pierce=w.pierce||0;
  const cover=game.protectingCover(target,p),cut=cover?w.pelletCover*coverEffects(cover,target,p).efficiency*(1-pierce):0,armor=shownArmor(target)*(1-pierce);
  const real=d=>Math.max(1,Math.round(d*(1-cut)*(toxic?.5:1)-armor)),low=real(min),high=real(max);
  return t('target-card.pellets',{count,low,high,base:low!==min||high!==max?t('target-card.pelletsBase',{min,max}):'',chance:pelletChance(w,toxic||hazeShot(game,p,target,w))});
}
// 3.142.0 (playtest): 爆裂 warns when its burst would reach you or a friend standing next to the target.
function blastNotes(game,target){
  const w=game.weapon;if(!w.blast||!game.enemies.includes(target))return [];
  const friends=game.activeAllies.filter(a=>a.hp>0&&distance(a,target)<=1).length;
  return [distance(game.player,target)<=1?t('target-card.blastSelf'):'',friends?`${t('target-card.blastFriends',{friends})}`:''];
}
export function targetDetails(game){
  // 3.217.0 (src/concealed.js): a disguised unit shows as the case it looks like, as a rigged case would.
  const locked=game.targeted;if(!locked)return null;const target=disguised(locked)?disguiseProp(locked):locked;
  const displayTarget={...target,traits:(target.traits||[]).filter(t=>!t.source.startsWith('affix:')||target.affixes?.some(a=>a.revealed&&t.source===`affix:${a.id}`))};
  const melee=game.weapon.melee,enemy=ENEMY_TYPES[target.type],aim=enemy?game.accuracy(game.player,target):{chance:game.fireChance(target),bracedBonus:bracingBonus(game,game.player,target)};
  const light=lightingEffects(game,game.player,target),attack=game.attackStatus?.(game.player,target);
  // 3.142.0: a gun that spends more than one round a shot says so while the magazine cannot pay for it.
  const short=!melee&&(game.weapon.shotCost||1)>1&&game.player.ammo[game.player.weapon]<game.weapon.shotCost;
  const armor=shownArmor(target);
  // 3.210.0: a blade in hand reaches an enemy the hook blade can pull you to (camouflage on), at the blade's own chance.
  const hookReach=melee&&!game.weapon.thrust&&enemy&&camoActive(game.player)&&distance(game.player,target)>1&&!hookBladePlan(game,target.id,game.player.weapon).reason;
  const pellets=pelletLine(game,target),range=distance(game.player,target),withinDistance=range<=game.weapon.range,withinRange=hookReach||withinDistance&&game.shotClear(game.player,target)&&(!melee||isBarrier(target)||game.canCross(game.player,target));
  const details={name:(enemy?(missionTarget(game,target)?'◇ ':'')+cardEnemyName(target):null)||(isLamp(target)?t('target-card.lamp'):isBarrier(target)?barrierName(target):isAnchor(target)?t('rift.anchorName'):target.type==='nest'?NEST_STYLES[nestStyle(target,game.facilityFaction)].name:isContainer(target)?containerName(target):target.type==='barrel'?t('target-card.barrel'):FURNITURE[target.style]?.name||t('target-card.breakableCover')),fullName:enemy?enemyDisplayName(target):'',hp:`${isBarrier(target)||isLamp(target)?t('target-card.durability'):'HP'} ${Math.max(0,target.hp)} / ${target.maxHp??target.hp}${enemy&&armor>0?`${t('target-card.armor',{armor})}`:''}`,
    chance:hookReach?t('target-card.hookHit',{chance:aim.chance}):withinRange?(short?t('target-card.magShort',{n:game.weapon.shotCost}):game.weapon.flame?t('target-card.flameSure'):game.weapon.pointTarget?t('target-card.launcherSure'):pellets||t('target-card.hit',{chance:aim.chance})):melee?t('target-card.noMelee'):t('target-card.noShot'),distance:t('target-card.distance',{range,weaponRange:game.weapon.range,band:aim.band?t('target-card.band',{band:bandLabel(aim.band)}):'',burst:game.weapon.burstRange!==undefined&&withinDistance?(range>game.weapon.burstRange?t('target-card.single'):t('target-card.double')):''}),
    traits:enemy?[factionTag(target),target.elite?ELITE_VISUAL.label:'',isNoncombatant(target)?NONCOMBATANT_LABEL:'',...traitLabels(target)].filter(Boolean).join(' · '):'',
    order:enemy&&(initiative(displayTarget)!==0||initiative(game.player)!==0)?(initiative(displayTarget)<initiative(game.player)?t('target-card.actsBefore'):initiative(displayTarget)>initiative(game.player)?t('target-card.actsAfter'):t('target-card.actsSame')):'',
    cover:melee?t('target-card.meleeIgnoresCover'):enemy?(activeTrait(target,'no_cover')?t('target-card.noCoverUse'):aim.cover?(aim.coverEfficiency===.5?t('target-card.half'):'')+(aim.cover.type==='low_partition'?t('target-card.coverLowPartition'):isBarrier(aim.cover)?t('target-card.coverPartition'):aim.cover.type==='wall'?t('target-card.coverCorner'):aim.cover.style?t('target-card.coverFurniture'):t('target-card.coverCrate')):t('target-card.coverNone')):t('target-card.breakable'),
    attack,
    state:[attack?.targetExposed?t('target-card.cornerExposed'):'',enemy&&enemyFlashlightOn(game,target)?t('target-card.flashlight'):'',enemy&&fooled(game,target)?t('target-card.decoyed'):'',enemy&&target.keycard?t('target-card.keycard'):'',enemy?suppressionTag(target):'',...(enemy?meleeHints(game,target):[]),aim.closeBonus&&!pellets?`${t('target-card.closeBonus',{closeBonus:aim.closeBonus})}`:'',aim.aimPenalty?`${t('target-card.aimPenalty',{aimPenalty:aim.aimPenalty})}`:'',aim.rangePenalty?`${range>aim.band[1]?t('target-card.tooFar'):t('target-card.tooClose')} −${aim.rangePenalty}`:'',...coneNotes(game,target,withinRange),...(withinRange?blastNotes(game,target):[]),aim.vaultBonus&&!target.crashed?`${t('target-card.vaultBonus',{vaultBonus:aim.vaultBonus})}`:'',crashBonus(target)?t('target-card.crashed',{n:crashBonus(target)}):'',!melee&&light.dark?(light.nightVision?t('target-card.nightVision'):pellets?t('target-card.darkPellets'):t('target-card.dark')):'',isBarrier(target)?target.type==='door'?(target.open?t('target-card.doorOpen'):t('target-card.doorClosed')):target.type==='low_partition'?t('target-card.climbable'):t('target-card.fixedPartition'):'',withinRange?'':withinDistance?(attack?.reason==='target_corner_hidden'?t('target-card.cornerHidden'):t('target-card.obstacle')):t('target-card.outOfRange'),aim.bracedBonus?`${t('target-card.braced',{bracedBonus:aim.bracedBonus})}`:'',aim.trackingBonus?`${t('target-card.tracking',{trackingBonus:aim.trackingBonus})}`:'',aim.sidePenalty?`${t('target-card.sidestep',{sidePenalty:aim.sidePenalty})}`:'',target.control?.disabled?`${t('target-card.disabled',{disabled:target.control.disabled})}`:'',target.control?.immune?`${t('target-card.immune',{immune:target.control.immune})}`:'',target.moved?t('target-card.moving'):'',target.charge?t('target-card.aboutToAttack'):'',...specialCard(game,target,aim)].filter(Boolean).join(' · '),withinRange};
  return game.realMode?realModeCard(details):details;
}
// Real mode (3.76.3): aiming shows only the name and distance. "Cannot fire" stays because it carries no number.
export function realModeCard(details){return {...details,hp:'',chance:details.withinRange?'':details.chance,cover:'',traits:'',order:'',state:''};}

const overlap=(a,b)=>Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));
// Sprites follow the tile size (3.50.0). The old 32/16 step made actors jump out of scale when the camera
// zoomed out for a distant target.
export const spriteSize=tile=>Math.max(12,Math.round(tile*.84));
// Include sprite, health bar and charge marker at every rendered zoom.
export function actorObstacle(point,tile,fallback=false){
  const size=spriteSize(tile);
  const extent=fallback?tile*.8:0;
  const rx=Math.max(18,size/2+3,tile*.38+10,extent),top=Math.max(24,size/2+3,tile*.45+5,extent),bottom=Math.max(20,size/2+3,tile*.58+4,extent);
  return {x:point.x-rx,y:point.y-top,w:rx*2,h:top+bottom};
}
// Three screen corners. 3.240.0 (user): the card never covers the target or the player; other enemies are a preference, so
// crowds cannot force it into the middle of the map. `hold` (a dragged view): the corner it is in is kept while that is
// true of it, so it does not hop about under the finger. With no such corner it slides out of one by as little as it takes
// (`slid`), covering as few others as it can; with no room at all it is not shown.
const cardCorners=(width,height,w,h,bottomInset,pad=5)=>{const bottom=height-h-pad-bottomInset;return w>width-pad*2||h>height-pad*2?[]:[{corner:'top-right',x:width-w-pad,y:pad},{corner:'bottom-right',x:width-w-pad,y:bottom},{corner:'bottom-left',x:pad,y:bottom}].filter(c=>c.y>=pad).map(c=>({...c,x:Math.round(c.x),y:Math.round(c.y),w,h}));};
export const CARD_INSET=44;   // room for the map buttons under the card
const lower=(a,b)=>{for(let i=0;i<a.length;i++)if(a[i]!==b[i])return a[i]<b[i];return false;};
export function targetCardPlacement({target,player,tile,width,height,cardWidth,cardHeight,obstacles=[],blockers=[],fallbackActors=false,bottomInset=0,previousCorner=null,hold=false}){
  const pad=5,w=cardWidth,h=cardHeight,corners=cardCorners(width,height,w,h,bottomInset,pad);
  const keep=[target,player].map(p=>actorObstacle(p,tile,fallbackActors)),clear=r=>keep.every(k=>!overlap(r,k));
  const hud=r=>obstacles.reduce((sum,o)=>sum+overlap(r,o)*(o.weight||25),0),covered=r=>{const areas=blockers.map(b=>overlap(r,b));return [areas.filter(a=>a>0).length,areas.reduce((a,b)=>a+b,0)];};
  const link=r=>({x:Math.max(r.x,Math.min(r.x+w,target.x)),y:Math.max(r.y,Math.min(r.y+h,target.y))});
  let best=null;const take=(r,rank)=>{if(!best||lower(rank,best.rank))best={...r,link:link(r),rank};};
  const free=corners.filter(clear),held=hold&&free.find(r=>r.corner===previousCorner);
  // Once enemy occlusion is equal, shorten the actual connector before other
  // soft preferences; the previous corner only settles otherwise equal ties.
  for(const r of held?[held]:free){const l=link(r);take(r,[...covered(r),(target.x-l.x)**2+(target.y-l.y)**2,hud(r),r.corner===previousCorner?0:1,corners.indexOf(r)]);}
  if(best||!corners.length)return best;
  const STEP=6,right=width-w-pad,bottom=height-h-pad-bottomInset;
  for(let y=pad;y<=bottom;y+=STEP)for(let x=right;x>=pad;x-=STEP){
    const r={x:Math.round(x),y:Math.round(y),w,h};if(!clear(r))continue;
    const off=c=>Math.hypot(r.x-c.x,r.y-c.y)+(c.corner===previousCorner?0:STEP),from=corners.reduce((a,b)=>off(b)<off(a)?b:a);
    take({...r,corner:from.corner,slid:true},[covered(r)[0],hud(r),off(from)]);
  }
  return best;
}
// 3.240.0 (user): when the line you and the target stand on leaves no corner clear, the camera steps a little off it. Returns
// that step in tiles: the shortest that frees a corner with every framed point still in view, or none. `held` is the step
// taken last frame, kept while it still works.
export const NUDGE_TUNING=Object.freeze({step:.25,max:2.5,margin:1});
export function cardNudge({player,target,points,lean,tile,width,height,cardWidth,cardHeight,bottomInset=0,held=null}){
  const none={x:0,y:0},corners=cardCorners(width,height,cardWidth,cardHeight,bottomInset);if(!corners.length)return none;
  const at=(p,n)=>({x:width/2+(p.x-player.x-lean.x-n.x)*tile,y:height/2+(p.y-player.y-lean.y-n.y)*tile});
  const works=n=>{const boxes=[player,target].map(p=>actorObstacle(at(p,n),tile));return corners.some(c=>boxes.every(b=>!overlap(c,b)));};
  if(works(none))return none;
  const m=NUDGE_TUNING.margin*tile,inView=n=>[player,...points].every(p=>{const q=at(p,n);return q.x>=m&&q.y>=m&&q.x<=width-m&&q.y<=height-m;}),fits=n=>inView(n)&&works(n);
  if(held&&(held.x||held.y)&&fits(held))return held;
  let best=null;const N=NUDGE_TUNING.max/NUDGE_TUNING.step;
  for(let j=-N;j<=N;j++)for(let i=-N;i<=N;i++){const n={x:i*NUDGE_TUNING.step,y:j*NUDGE_TUNING.step},d=Math.hypot(n.x,n.y);if(d&&(!best||d<best.d)&&fits(n))best={...n,d};}
  return best?{x:best.x,y:best.y}:none;
}
// 3.241.0 (user): several things to interact with at once. Each gets a card beside the tiles around you, with a line to its
// own tile, and one more card (✕) under you cancels. Targets west of you go left and those east go right; the ones straight
// up, down or underfoot go where there is more room. `cards` is [{at:{x,y},h}], `at` on screen; the corners the health
// bars (top left) and the map buttons (bottom right) use are kept free.
export const CHOICE_TUNING=Object.freeze({cardWidth:112,minWidth:72,gap:6,cancel:44,hudTop:84,mapBottom:42});
export function choiceLayout({player,tile,width,height,cards}){
  const C=CHOICE_TUNING,pad=5,reach=tile*1.5+8,room=Math.min(player.x,width-player.x)-reach-pad,w=Math.max(C.minWidth,Math.min(C.cardWidth,Math.floor(room)));
  const cols={left:{x:Math.max(pad,player.x-reach-w),top:C.hudTop,end:height-pad,list:[]},right:{x:Math.min(width-pad-w,player.x+reach),top:pad,end:height-C.mapBottom,list:[]}};
  const used=col=>col.list.reduce((n,i)=>n+cards[i].h+C.gap,0),middle=[];
  cards.forEach((c,i)=>{const dx=c.at.x-player.x;if(Math.abs(dx)<tile*.25)middle.push(i);else cols[dx<0?'left':'right'].list.push(i);});
  for(const i of middle)(used(cols.left)<used(cols.right)?cols.left:cols.right).list.push(i);
  // More than a side holds: the last ones move across while the other side has room.
  for(const [a,b] of [[cols.left,cols.right],[cols.right,cols.left]])while(used(a)-C.gap>a.end-a.top&&a.list.length&&used(b)+cards[a.list.at(-1)].h<=b.end-b.top)b.list.push(a.list.pop());
  const out=[];
  for(const [side,col] of Object.entries(cols)){
    if(!col.list.length)continue;
    col.list.sort((a,b)=>cards[a].at.y-cards[b].at.y||a-b);
    // Each beside its own target, then pushed apart: down in order, and back up from the bottom edge.
    const ys=col.list.map(i=>cards[i].at.y-cards[i].h/2);
    // Centred as a group on what they point at.
    let y=-Infinity;col.list.forEach((i,k)=>{ys[k]=Math.max(ys[k],y);y=ys[k]+cards[i].h+C.gap;});
    const drift=col.list.reduce((n,i,k)=>n+ys[k]+cards[i].h/2-cards[i].at.y,0)/col.list.length;
    const lowest=ys.at(-1)+cards[col.list.at(-1)].h,shift=Math.max(col.top-ys[0],Math.min(col.end-lowest,-drift));
    col.list.forEach((i,k)=>{const r={x:Math.round(col.x),y:Math.round(ys[k]+shift),w,h:cards[i].h};out[i]={...r,side,link:{x:side==='left'?r.x+w:r.x,y:r.y+r.h/2}};});
  }
  const cancel={x:Math.round(Math.max(pad,Math.min(width-pad-C.cancel,player.x-C.cancel/2))),y:Math.round(Math.min(height-pad-C.cancel,player.y+reach)),w:C.cancel,h:C.cancel};
  return {width:w,cards:out,cancel};
}
