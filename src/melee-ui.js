// Display helpers for the melee classes (3.47.1, Claude). Pure reads of a game or presentation view, so tests can reach them without the DOM.
import {t} from './i18n.js';
import {MELEE_TUNING,GRAPPLE_RANGE,HOOK_BLADE_RANGE,bladeCount,ambushReady,camoActive,duelActive} from './melee-classes.js';
import {distance} from './world.js';

// Skill-button word for the hook against the locked target; the refusal reason itself stays the rules layer's.
export function grappleLabel(view){
  const plan=view.grapplePlan(),locked=view.enemies.find(e=>e.id===view.target&&e.hp>0);
  if(!plan.reason)return plan.dash?t('melee-ui.charge'):t('melee-ui.pull');
  return plan.why==='landing'?t('melee-ui.noLanding'):locked&&distance(view.player,locked)>GRAPPLE_RANGE?t('melee-ui.tooFar'):t('melee-ui.noTarget');
}
// 3.210.0: the camouflage button's word while it is on — the hook blade against the locked target, or why not.
export function hookBladeLabel(view){
  const plan=view.hookBladePlan(),locked=view.enemies.find(e=>e.id===view.target&&e.hp>0);
  if(!plan.reason)return t('melee-ui.hook');
  return plan.why==='fixed'?t('melee-ui.fixed'):plan.why==='room'?t('melee-ui.noLanding'):plan.why==='line'?t('melee-ui.blocked'):plan.why==='blade'?t('melee-ui.noBlade'):locked&&distance(view.player,locked)>HOOK_BLADE_RANGE?t('melee-ui.tooFar'):t('melee-ui.noTarget');
}
// 3.210.0: whether a blade swing (the fire button) at the locked enemy would be the hook blade: the camouflage is on, the
// blade is in hand and the enemy stands out of reach but where the hook can take you.
export function hookBladeFire(view){
  const p=view.player,w=view.weapon,e=view.targeted;
  return Boolean(w?.melee&&!w.thrust&&camoActive(p)&&e&&view.enemies.includes(e)&&distance(p,e)>1&&!view.hookBladePlan().reason);
}
// Paid turns until the next battle-spirit stack fades. Stacks tick at the end of a paid turn (tickSpirit), so the
// first loss lands spiritDelay turns after the kill and then every spiritInterval turns.
export function spiritFadeIn(view){
  const s=view.player.battleSpirit,{spiritDelay,spiritInterval}=MELEE_TUNING,next=view.turn+1-s.lastKill;
  return next<spiritDelay?s.lastKill+spiritDelay-view.turn:(next-spiritDelay)%spiritInterval===0?1:spiritInterval;
}
// Status-line entries. The controller puts them first so a narrow screen does not cut them.
export function meleeStatus(view){return meleeChips(view).map(chip=>chip.text);}
// 3.193.0: the same as icon chips for the loadout bar (src/ui-icons.js).
export function meleeChips(view){
  const p=view.player,out=[];
  if(p.battleSpirit?.stacks)out.push({icon:'flame',n:p.battleSpirit.stacks,tone:'good',text:t('melee-ui.spiritFade',{stacks:p.battleSpirit.stacks,turns:spiritFadeIn(view)})});
  if(view.targeted&&ambushReady(view,view.targeted))out.push({icon:'fang',n:`×${MELEE_TUNING.ambush}`,tone:'good',text:t('melee-ui.ambush',{ambush:MELEE_TUNING.ambush})});
  // 3.249.0: what the ninja's last melee hit still gives.
  const S=p.strikeGuard,cut=Math.round(MELEE_TUNING.tenchuReduction*100);
  if(S?.evasion)out.push({icon:'dodge',n:`+${MELEE_TUNING.strikeEvasion}`,tone:'good',text:t('melee-ui.strikeEvasion',{evasion:MELEE_TUNING.strikeEvasion,turns:S.evasion})});
  if(S?.armor)out.push({icon:'shield',n:`${cut}%`,tone:'good',text:t('melee-ui.tenchuGuard',{cut,turns:S.armor})});
  if(duelActive(view))out.push({icon:'duel',n:`+${MELEE_TUNING.duelist}`,tone:'good',text:t('melee-ui.duelist',{duelist:MELEE_TUNING.duelist})});
  return out;
}
// Bag header lines: what the blade stash and battle spirit are worth right now.
export function meleeSummary(p){
  const blades=bladeCount(p),stacks=p.battleSpirit?.stacks||0,pct=v=>Math.round(v*100);
  return [blades?t('melee-ui.blades',{n:blades,attack:pct(blades*MELEE_TUNING.bladeDamage),defense:pct(blades*MELEE_TUNING.bladeReduction)}):'',
    stacks?t('melee-ui.spirit',{n:stacks,defense:pct(stacks*MELEE_TUNING.spiritReduction)}):''].filter(Boolean);
}
