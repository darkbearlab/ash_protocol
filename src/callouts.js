import {isNoncombatant,enemyDef} from './enemy-data.js';
import {enemyFaction} from './factions.js';
import {presentAnnouncement} from './presentation.js';
import {enemyDisplayName} from './enemy-affixes.js';
export const CALLOUT_TUNING=Object.freeze({hearingRadius:8,injuryHalf:.5,injuryCritical:.25});
// Stable, number-free semantic cues. Text variants and lifetime belong to presentation.
const groups={danger:['scream','grenade','bombard','aim','attack','alarm','execute'],affix:['affix_fast','affix_infrared','affix_night_vision','affix_suppressor','affix_grenadier'],tactical:['flee','move','cover','hold','reload','flank','rally','lurk'],injury:['hit','wounded','critical','suppressed','pinned'],perception:['spotted','lost','search']};
// A rally (3.127.1) is tactical but shown as loudly as a danger line: it is the visible half of an execution.
export const CALLOUT_CUES=Object.freeze(Object.fromEntries(Object.entries(groups).flatMap(([category,cues])=>cues.map(cue=>[cue,Object.freeze({category,priority:['danger','affix'].includes(category)||cue==='rally'?'high':category==='perception'?'low':'medium'})]))));
const directions=['east','southeast','south','southwest','west','northwest','north','northeast'];
const direction=(a,b)=>directions[(Math.round(Math.atan2(b.y-a.y,b.x-a.x)/(Math.PI/4))+8)%8];
export function calloutCue(kind,detail={}){const cue=kind==='telegraph'?detail.action:kind==='affix_revealed'?`affix_${detail.affixId}`:kind==='state'?detail.state:kind==='injury'?detail.cue:null;const category=typeof cue==='string'&&Object.hasOwn(CALLOUT_CUES,cue)?CALLOUT_CUES[cue].category:null;return (kind==='telegraph'&&category==='danger'||kind==='affix_revealed'&&category==='affix'||kind==='injury'&&category==='injury'||kind==='state'&&['tactical','perception'].includes(category))?cue:null;}
// Only observer memory, never serialized. UI throttling is separate; state transitions emit once.
const states=new WeakMap();
// Callouts are presentation only (user decision, 3.76.1): the combat log keeps rules results, so nothing is logged here.
export function receiveCallout(g,actor,kind,detail={}){
 const cue=calloutCue(kind,detail);if(!cue||actor===g.player||actor.kind||!g.enemies.includes(actor)||actor.hp<=0||actor.concealed)return null;   // concealed: 3.217.0, a hidden unit says nothing
 // A flight and a rally can happen again and again to the same soldier; every other state is announced once.
 if(kind==='state'&&cue!=='flee'&&cue!=='rally'){const memory=states.get(actor)||{};const category=CALLOUT_CUES[cue].category;if(memory[category]===cue)return null;memory[category]=cue;states.set(actor,memory);}
 if(Math.abs(actor.x-g.player.x)+Math.abs(actor.y-g.player.y)>CALLOUT_TUNING.hearingRadius)return null;
 // 3.127.1: conscripts and the enforcer speak for themselves, seen or heard, like civilians.
 const own=actor.conscript?'conscript':enemyDef(actor)?.speaksAs??(isNoncombatant(actor)?enemyDef(actor).voice:null);
 const visible=g.teamVisible(actor),event={type:'callout',...(own?{voice:own}:{}),faction:enemyFaction(actor),cue,...CALLOUT_CUES[cue],visibility:visible?'visible':'heard',...(visible?{actorId:actor.id,enemyType:actor.type,name:enemyDisplayName(actor),position:{x:actor.x,y:actor.y}}:{direction:direction(g.player,actor)})};
 return presentAnnouncement(g,()=>{g.effects.push(event);g.onEnemyCallout?.(structuredClone(event));return event;});
}
// 3.163.0 (user decision 2026-09-23): the operator's own lines — invalid inputs, and warnings of the next one — as
// presentation events on the player. Codes only; the wording lives in src/callout-ui.js (PLAYER_LINES). Never logged.
// 3.211.0 (user decision 2026-10-01): the ninja's 「天誅！」 every time its Tenchu goes (src/melee-classes.js useHookBlade).
export const PLAYER_CUES=Object.freeze(['blocked','locked','pinned','anchor_on','anchor_off','anchored','reload_needed','last_magazine','no_ammo','out_of_range','no_target','chambered','not_needed','empty','fatal','tenchu','disarmed']);   // disarmed: 3.244.0 (user), your weapon knocked from your hand (src/disarm.js)
export const playerCalloutEvent=(cue,detail={})=>({type:'callout',speaker:'player',actorId:'player',cue,...detail,category:'player',priority:'high',visibility:'visible'});
export function playerCallout(g,cue,detail={}){return presentAnnouncement(g,()=>{const event=playerCalloutEvent(cue,detail);g.effects.push(event);return event;});}
export function injuryCallout(g,e,before){if(e.hp<=0||e.hp>=before)return;const cue=before>e.maxHp*CALLOUT_TUNING.injuryCritical&&e.hp<=e.maxHp*CALLOUT_TUNING.injuryCritical?'critical':before>e.maxHp*CALLOUT_TUNING.injuryHalf&&e.hp<=e.maxHp*CALLOUT_TUNING.injuryHalf?'wounded':before>=e.maxHp?'hit':null;if(cue)receiveCallout(g,e,'injury',{cue});}

const perception=new WeakMap();
export function observeEnemy(g,e,visible){const previous=perception.get(e);perception.set(e,visible);if(visible&&previous===false)receiveCallout(g,e,'state',{state:'spotted'});else if(!visible&&previous===true)receiveCallout(g,e,'state',{state:'lost'});else if(!visible&&e.lastKnown)receiveCallout(g,e,'state',{state:'search'});}
