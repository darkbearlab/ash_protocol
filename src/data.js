import {t} from './i18n.js';
import {DEFAULT_FACTION,factionBoss} from './faction-catalog.js';
// Content and balance live here. IDs are persisted in saves: append, never reorder.
export const SIZE = 27;
// Grid cells: 0 wall, 1 floor, VOID a pit (3.164.0, src/pits.js) — nobody walks on it but flyers; sight, shots and
// blasts cross it. seeThrough is what a line of sight may pass over or end on.
export const VOID = 2;
export const seeThrough = v => v === 1 || v === VOID;
export const SAVE_VERSION = 100;   // 100 (3.249.0): the ninja's `strikeGuard` after a melee hit (src/melee-classes.js); nothing to migrate. 99 (3.232.0): a rift anchor's `next` draw and a guard's `guard` (src/rift.js; `reforms` dropped on load), a ray body's beam `spread` (src/rift-beam.js); nothing to migrate. 98 (3.231.0): the displacer's `warpIntent`, `warpCooldown` (src/rift-warp.js) and the ray body's `beamIntent`, `beamCooldown` (src/rift-beam.js); nothing to migrate. 97 (3.228.0): 流逝 stacks (`drain`) on the player, allies and civilians (src/drain.js, src/rift.js); nothing to migrate. 96 (3.227.0): a possessed human's `anchor` (src/rift.js), the blink's `blinkIntent` and `blinkCooldown` (src/rift-blink.js); nothing to migrate. 95 (3.226.0): the rift — anchors (a `nest` prop with `anchor`), a body's `anchorId`, `reformed`, `dissipated`.
// 94 (3.222.0): the new 困難 curve (`brutal`); endless past floor 9 frozen, thinner supplies (a terminal's `spent` from the start).
// 93 (3.220.0): 酸血 acid that dries (a hazard's `expires`); 產卵 nests laid by an ordinary bug (`<id>-nest-<n>`); 鉤舌 tongues on bugs with the affix.
// 92 (3.219.0): 通報 (`callCooldown`), 殉爆 (a `volatile` blast mark), 裝死 (`concealed` {as:'corpse',turns}).
// 91 (3.217.0): 埋伏 — a hidden unit's shape (`concealed`: {as:'case',kind} or {as:'burrow'}, src/concealed.js) with its unrevealed affix; nothing to migrate (RUN_SAVE_FLOOR stays 88); 90 (3.215.0): 繳械 — a marksman's aim at your weapon and its cooldown (`disarmIntent`, `disarmCooldown`, src/disarm.js); a knocked weapon lies on the floor as any dropped weapon; nothing to migrate (RUN_SAVE_FLOOR stays 88); 89 (3.213.0): 封鎖 — a lockdown gunman's aimed tile and its cooldown (`lockIntent`, `lockCooldown`, src/lockdown.js); nothing to migrate, so runs of 88 still go on (RUN_SAVE_FLOOR stays 88); 88 (3.212.0): the 投放 rework — a deployer's kind and charges left (`deployKind`, `deployCharges`), its units (`<its id>-deploy-<n>`, expendable reinforcements) and the fixed turret card (`turret`); 87 (3.210.0): no new field — the bump draws the line below which an unfinished run is settled as abandoned on load (RUN_SAVE_FLOOR); 86 (3.208.0): the swarm's units carry the traits its faction's override adds (agile larvae; `melee_suppression` on fodder, brood, crawler, giant bug and both hive bosses, source `faction:swarm`), re-synced to the table on every load (src/traits.js syncFactionTraits), the rank read from src/faction-catalog.js; 85 (3.207.0): the delisted operatives — a serial (`code`), the soldier's scan and grenade cooldowns (`scanCooldown`, `grenadeCooldown`, and the grenadier's `grenadeIntent` on its card), the recon's warned smoke and cooldown (`smokeIntent`, `smokeCooldown`), the engineer's drone clock (`droneCooldown`) and its drones (`<its id>-drone-<n>`), the ninja showing itself (`decloaked`), the `scanned` trait on you or your units; 84 (3.206.0): the rebel bosses — the arsonist's wall or ring warning (`fireIntent`), its fires since it last vented and its venting (`heat`, `overheat`), which special is next (`special`), its marked spray (`flameIntent`, now also on a card that only sprays), and 焚線官's set-up flamethrower (`burn`, with the mark's `markIntent`/`markReady`); 83 (3.205.0): the swarm bosses — a charge warning and its cooldown (`chargeIntent`, `chargeCooldown`), a wall-stunned boss (`crashed`), the matriarch's egg sac and cooldown (`nestIntent`, `nestCooldown`) and her laid nests (`<her id>-nest-<n>` props); 82 (3.204.0): the loyalist bosses — a boss's mark (`markIntent`, `markReady` on the boss, the `designated` trait on you) and its machine gun (`gun`, `special`); 81 (3.203.0): burning floor (`fires` on a floor), the flamethrower (weapon 18), the 火焰兵 affix and its marked cone (`flameIntent` on an enemy); 80 (3.202.0): smoke vents (`vents` on a floor) and their light smoke and steam (`haze`, `steam` clouds); 79 (3.191.0): survival waves announced ahead (`survival.incoming`); 78 (3.189.0): the survival mission (`survival` on the game and its enemies; docs/SURVIVAL.md); 77 (3.188.0): a grenadier's throw may be a stun grenade (`stun` on its intent and mark), and the hard curve; 76 (3.187.0): wall lamps carry hp (1 lit, 0 shot out; docs/LIGHTING.md); 75 (3.185.0): rifle rounds x3 and pistol rounds x2 in every run (plan C, docs/WEAPONS.md); 74 (3.182.0): a flashlight switched off burns to the end of the round (player.lightLingers); 73 (3.178.0): real lighting — lamps, glowsticks, the flashlight (src/lighting.js); 72 (3.177.2): a vault closet's walls are sealed (src/vault.js); 71 (3.169.0): the run keeps its comms duty officer (src/duty.js)
// Every earlier save version stays loadable (and is backed up before migrating). Derived, so bumping SAVE_VERSION
// can never silently drop the previous one from the list (3.44).
export const LEGACY_SAVE_VERSIONS = Array.from({length: SAVE_VERSION - 1}, (_, i) => i + 1);
// 3.210.0 (user rule 2026-10-01, docs/CHECKLIST.md section 3): an unfinished run saved by a version below this is not
// migrated or continued. On load it is settled exactly like 放棄任務 (status 'abandoned', src/stale-runs.js), the raw
// save is kept in a backup key, and the profile is untouched. Raise it whenever a rule or format change would otherwise
// need a migration for runs in progress; Game.restore keeps reading older saves so the settlement can count the run.
export const RUN_SAVE_FLOOR = 88;   // 3.212.0: runs saved before the 投放 rework are settled as abandoned
export const PACK_LIMIT = 3;
export const PLATE_CAPACITY = 30;
// Floor stencils (3.165.2, user decision 2026-09-23): zone labels painted on the floor are English in every language,
// like the living-module codes (WC, ACCESS, OFFICE…). They never go into a language table.
export const SUPPLY_ROOMS={ammo:{code:'AMMO',color:'#d9bd7b'},medical:{code:'MEDICAL',color:'#a9d9ac'},armor:{code:'ARMOR',color:'#92c4df'}};
export const RARE_ARMORY={weapon:8,minFloor:3,chance:.2};
export const WEAPONS = [
  { id:'rifle', weaponClass:'rifle', name:t('weapons.rifle.name'), type:'ASSAULT RIFLE', code:'AR–09', min:11, max:14, range:7, mag:30, file:'rifle', ammoType:'rifle', burst:3, desc:t('weapons.rifle.desc') },
  // 3.112.0 (user request): range 6 and a 60 degree cone. Close and middle bands keep their numbers; 5-6 tiles is new and weak.
  // splash stays for the paths that still fire it at one target: mounted drones and suppressive fire.
  // 3.141.0 (user decisions 2026-09-19, docs/WEAPONS.md): the player's cone fires pellets. pellets[d-1] land-rolls at d
  // tiles, each pelletMin-pelletMax and a flat pelletHit%; armour counts against every pellet and cover cuts pelletCover.
  // The bands above stay for doors, cover, barrels, mounted drones and suppressive fire.
  { id:'shotgun', weaponClass:'shotgun', name:t('weapons.shotgun.name'), type:'COMBAT SHOTGUN', code:'SG–12', min:42, max:54, closeRange:2, closeMin:60, closeMax:72, closeAccuracy:15, farFrom:5, farMin:21, farMax:27, cone:30, range:6, mag:6, file:'shotgun', ammoType:'shell', splash:1,
    pellets:[6,6,5,4,3,2], pelletMin:10, pelletMax:12, pelletHit:95, pelletCover:.6,
    desc:t('weapons.shotgun.desc') },
  { id:'smg', weaponClass:'smg', name:t('weapons.smg.name'), type:'SUBMACHINE GUN', code:'SM–24', min:7, max:9, range:5, mag:30, file:'smg', ammoType:'pistol', burst:4, desc:t('weapons.smg.desc') },
  { id:'sniper', weaponClass:'sniper', name:t('weapons.sniper.name'), type:'PRECISION RIFLE', code:'SR–07', min:52, max:66, range:10, mag:5, file:'sniper', ammoType:'rifle', pierce:0.7, aimPenalty:40, desc:t('weapons.sniper.desc') },
  // 3.141.0 (user decisions 2026-09-19): a precision rifle's hit without the aiming, full piercing, the rifle's range. It is
  // strong because batteries are short: a reserve for the big fights that still takes a weapon slot.
  { id:'plasma', weaponClass:'plasma', name:t('weapons.plasma.name'), type:'PLASMA CARBINE', code:'PL–08', min:52, max:66, range:7, mag:6, file:'plasma', ammoType:'energy', pierce:1, desc:t('weapons.plasma.desc') },
  { id:'launcher', weaponClass:'launcher', name:t('weapons.launcher.name'), type:'GRENADE LAUNCHER', code:'GL–03', min:54, max:64, range:6, mag:2, file:'launcher', ammoType:'ordnance', explosive:true, pointTarget:true, desc:t('weapons.launcher.desc') },
  {id:'lmg',weaponClass:'lmg',name:t('weapons.lmg.name'),type:'LIGHT MACHINE GUN',code:'LM–30',min:11,max:14,range:7,mag:100,file:'lmg',ammoType:'rifle',burst:5,desc:t('weapons.lmg.desc')},
  {id:'powerfist',weaponClass:'melee',name:t('weapons.powerfist.name'),type:'POWER GAUNTLET',code:'PF–01',min:70,max:90,range:1,mag:0,file:'powerfist',ammoType:null,melee:true,locked:true,integrated:true,hitChance:99,pierce:.5,desc:t('weapons.powerfist.desc')},
  {id:'thunder',weaponClass:'burst_launcher',name:t('weapons.thunder.name'),type:'BURST GRENADE RIFLE',code:'TB–09',min:24,max:30,range:6,mag:9,file:'thunder',ammoType:'ordnance',burst:3,explosive:true,lootOnly:true,desc:t('weapons.thunder.desc')},
  {id:'axe',weaponClass:'melee',name:t('weapons.axe.name'),type:'BOUND AXE',code:'AX–01',min:44,max:54,range:1,mag:0,file:'powerfist',ammoType:null,melee:true,locked:true,integrated:true,boundCharacter:'berserker',hitChance:92,pierce:.3,desc:t('weapons.axe.desc')},
  {id:'katana',weaponClass:'melee',name:t('weapons.katana.name'),type:'BOUND BLADE',code:'KT–01',min:30,max:36,range:1,mag:0,file:'powerfist',ammoType:null,melee:true,locked:true,integrated:true,boundCharacter:'ninja',hitChance:95,desc:t('weapons.katana.desc')},
];
// Unbound loot variants append IDs; class-bound originals remain untouched.
for(const [base,id] of [[9,'loot_axe'],[10,'loot_katana']]){const {locked,boundCharacter,...weapon}=WEAPONS[base];WEAPONS.push({...weapon,id,lootOnly:true,type:'MELEE WEAPON',desc:t('weapons.lootMelee.desc')});}
// 3.136.0 (user decisions 2026-09-19, docs/MELEE_WEAPONS.md): melee weapons anyone may carry, found in unidentified
// crates. A bump attack uses the one picked in the pack. Switching to one to hold it costs a turn like any gun.
WEAPONS.push(
  {id:'knife',weaponClass:'melee',name:t('weapons.knife.name'),type:'SURVIVAL KNIFE',code:'KN–02',min:16,max:20,range:1,mag:0,file:'powerfist',ammoType:null,melee:true,lootOnly:true,hitChance:97,desc:t('weapons.knife.desc')},
  {id:'claws',weaponClass:'melee',name:t('weapons.claws.name'),type:'CLAW GAUNTLET',code:'CL–03',min:14,max:18,range:1,mag:0,file:'powerfist',ammoType:null,melee:true,lootOnly:true,hitChance:95,phase:'fast',bareBonus:.5,desc:t('weapons.claws.desc')},
  {id:'sabre',weaponClass:'melee',name:t('weapons.sabre.name'),type:'SABRE',code:'SB–04',min:26,max:32,range:1,mag:0,file:'powerfist',ammoType:null,melee:true,lootOnly:true,hitChance:90,splash:.45,desc:t('weapons.sabre.desc')},
  {id:'spear',weaponClass:'melee',name:t('weapons.spear.name'),type:'SPEAR',code:'SP–05',min:20,max:26,range:2,mag:0,file:'powerfist',ammoType:null,melee:true,lootOnly:true,hitChance:92,thrust:true,desc:t('weapons.spear.desc')},
  {id:'chainsaw',weaponClass:'melee',name:t('weapons.chainsaw.name'),type:'CHAINSAW',code:'CS–06',min:3,max:10,hits:10,range:1,mag:0,file:'powerfist',ammoType:null,melee:true,lootOnly:true,hitChance:88,pierce:1,phase:'slow',recovery:true,desc:t('weapons.chainsaw.desc')},
);
// 3.203.0 (user decisions 2026-09-29, docs/HAZARDS.md section 4): the flamethrower, the 火焰兵's weapon and yours alike.
// Range 5 (user: a flamer sprays five tiles), a cone (flameCone: the half-angle, the shotgun's 30°), every tile it
// reaches catches fire and every unit on one takes min–max, no hit roll (src/fire.js sprayFlame). One tank, 8 sprays
// (user: 6 was not worth a weapon slot), never refilled: `tank` has no reserve, and its fuel is no AMMUNITION kind.
// Aimed at a floor tile like the launcher (pointTarget). Only from a flamer's body and unidentified crates.
// min–max and the cone are Claude's numbers.
WEAPONS.push({id:'flamer',weaponClass:'flamer',name:t('weapons.flamer.name'),type:'FLAMETHROWER',code:'FT–05',min:20,max:26,range:5,mag:8,file:'flamer',ammoType:'fuel',tank:true,flame:true,flameCone:30,pointTarget:true,lootOnly:true,desc:t('weapons.flamer.desc')});
export const FLOORS = [t('floors.0'),t('floors.1'),t('floors.2'),t('floors.3'),t('floors.4'),t('floors.5')];
export const FLOOR_INFO = [
  { color:'#a4b484', subtitle:'TRANSIT HUB', text:t('floorInfo.0.text'), hazard:null },
  { color:'#73b8a0', subtitle:'COOLANT WORKS', text:t('floorInfo.1.text'), hazard:'acid' },
  { color:'#cead71', subtitle:'ARMORY LOCKDOWN', text:t('floorInfo.2.text'), hazard:null, get boss(){return factionBoss(DEFAULT_FACTION,3);} },
  { color:'#bc89b6', subtitle:'BIO CULTURE', text:t('floorInfo.3.text'), hazard:'acid' },
  { color:'#de885a', subtitle:'THERMAL FORGE', text:t('floorInfo.4.text'), hazard:'fire' },
  { color:'#d56e60', subtitle:'ABYSS CORE', text:t('floorInfo.5.text'), hazard:'fire', get boss(){return factionBoss(DEFAULT_FACTION,6);} },
];
export function floorInfo(floor){const index=((floor-1)%FLOORS.length+FLOORS.length)%FLOORS.length;return {...FLOOR_INFO[index],name:FLOORS[index],cycleFloor:index+1,weapon:[2,3,4,5,3,4][index]};}
export const ENEMY_TYPES = {
  fodder:{sprite:{},projectile:'melee',voice:'creature',tags:[],traits:['slow','no_cover'],behavior:'fodder',rounds:1,attackStyle:'bullet',name:t('enemyTypes.fodder.name'),hp:6,damage:2,range:1,armor:0,color:'#a0a184',xp:0,expendable:true,role:t('enemyTypes.fodder.role')},
  brood:{sprite:{size:.65},projectile:'melee',voice:'creature',tags:[],traits:['fast','no_cover','underfoot'],behavior:'brood',rounds:1,attackStyle:'bullet',name:t('enemyTypes.brood.name'),hp:6,damage:4,range:1,armor:0,color:'#cfac7c',xp:0,expendable:true,role:t('enemyTypes.brood.role')},
  // flashlight (3.181.0, src/lighting.js): 'some' humans carry one (a third, by hash), 'always' ones always do.
  // 3.185.0 (user, plan C; docs/WEAPONS.md): an enemy gun fires its weapon's burst — the rifle 3, the SMG 4 — with the
  // attack's damage (unchanged) split over the rounds, each rolled on its own.
  rifleman:{projectile:'rifle',casing:'rifle',tags:['armed'],flashlight:'some',traits:[],rounds:3,attackStyle:'bullet',loot:{weapon:0,chance:.20,ammo:'ammo'},name:t('enemyTypes.rifleman.name'),hp:22,damage:17,range:7,armor:0,color:'#9fba81',xp:1,fragile:true,rapid:true,seekCover:true,role:t('enemyTypes.rifleman.role')},
  raider:{projectile:'smg',casing:'pistol',tags:['armed'],flashlight:'some',traits:[],rounds:4,attackStyle:'bullet',loot:{weapon:2,chance:.18,ammo:'pistol'},name:t('enemyTypes.raider.name'),hp:18,damage:21,range:5,armor:0,color:'#d4b185',xp:1,fragile:true,rapid:true,seekCover:true,role:t('enemyTypes.raider.role')},
  crawler:{drawing:{shape:'critter',color:'#ba966d'},projectile:'melee',voice:'creature',tags:['breaker'],traits:[],floorTraits:[{id:'fast',minFloor:4}],rounds:1,attackStyle:'claw', name:t('enemyTypes.crawler.name'), hp:32, damage:9, range:1, armor:0, color:'#bd9667', xp:1, role:t('enemyTypes.crawler.role') },
  gunner:{sprite:{},projectile:'shotgun',casing:'shell',tags:['armed'],flashlight:'some',traits:[],rounds:1,attackStyle:'bullet',loot:{weapon:1,chance:.14,ammo:'shell'}, name:t('enemyTypes.gunner.name'), hp:42, damage:11, range:6, armor:0, color:'#92a480', xp:1, role:t('enemyTypes.gunner.role') },
  drone:{drawing:{shape:'drone'},projectile:'plasma',glyph:'◇',tags:['flying'],traits:['no_cover'],rounds:1,attackStyle:'plasma',loot:{ammo:'energy'}, name:t('enemyTypes.drone.name'), hp:28, damage:9, range:5, armor:0, color:'#85c4c0', xp:1, mechanical:true, role:t('enemyTypes.drone.role') },
  brute:{drawing:{heavy:true},projectile:'melee',tags:['breaker'],flashlight:'some',traits:['large','suppression_resistance'],rounds:1,attackStyle:'slash',loot:{rareWeapon:8,rareChance:.1}, name:t('enemyTypes.brute.name'), hp:90, damage:20, range:1, armor:7, color:'#b99573', xp:2, role:t('enemyTypes.brute.role') },
  sniper:{drawing:{longBarrel:true},projectile:'sniper',casing:'rifle',tags:['armed'],flashlight:'some',traits:['night_vision'],behavior:'sniper',accepts:['ambush'],dropsGoggles:true,rounds:1,attackStyle:'bullet',loot:{weapon:3,chance:.2,ammo:'ammo'}, name:t('enemyTypes.sniper.name'), hp:45, damage:23, range:10, armor:1, color:'#b3adcb', xp:2, role:t('enemyTypes.sniper.role') },
  bomber:{drawing:{shape:'critter',color:'#aabb71',glow:'#e9d24c33'},voice:'creature',tags:['breaker'],traits:[],behavior:'bomber',sacs:true,rounds:1,attackStyle:'bullet', name:t('enemyTypes.bomber.name'), hp:30, damage:30, range:1, armor:0, color:'#b8bc67', xp:1, role:t('enemyTypes.bomber.role') },
  warden:{sprite:{scale:1.15},drawing:{heavy:true},projectile:'plasma',tags:['boss'],traits:['infrared','suppression_resistance'],behavior:'warden',rounds:1,attackStyle:'plasma',reinforcement:'drone',loot:{weapon:4,chance:1,ammo:'energy',rareWeapon:8,rareChance:.15}, name:t('enemyTypes.warden.name'), hp:180, damage:19, range:6, armor:5, color:'#d9aa70', xp:4, mechanical:true, role:t('enemyTypes.warden.role') },
  boss:{sprite:{scale:1.15},drawing:{heavy:true},projectile:'plasma',glyph:'Ω',tags:['boss','breaker'],traits:['suppression_resistance'],behavior:'boss',rounds:1,attackStyle:'plasma',reinforcement:'drone',loot:{ammo:'ordnance'}, name:t('enemyTypes.boss.name'), hp:280, damage:22, range:7, armor:7, color:'#df785f', xp:6, mechanical:true, role:t('enemyTypes.boss.role') },
  // Rebel suicide robot (3.80.0): the bomber behaviour on a mechanical body, borrowing the drone sprite with a rust tint.
  bomber_bot:{sprite:{},drawing:{shape:'drone'},tags:['breaker'],traits:[],behavior:'bomber',rounds:1,attackStyle:'plasma',name:t('enemyTypes.bomber_bot.name'),hp:30,damage:30,range:1,armor:0,color:'#c98f55',xp:1,mechanical:true,role:t('enemyTypes.bomber_bot.role')},
};
// Compatibility view keeps the historical key order; loot has one authoritative home.
export const ENEMY_LOOT=Object.freeze(Object.fromEntries(['rifleman','raider','gunner','sniper','drone','brute','warden','boss'].map(id=>[id,Object.freeze(ENEMY_TYPES[id].loot)])));
// Variant cards: a copy of the base card with the same name, loot and art plus a patch; variantOf keeps the base id so
// the bestiary lists only base cards. Rebel heroes are always born elite (3.80.0, docs/ELITE_ENEMIES.md 9); loyalist
// troops wear armour 1 (3.81.0, docs/FACTION_DATA.md 15).
const variantCard=(base,patch)=>({...ENEMY_TYPES[base],sprite:{...ENEMY_TYPES[base].sprite,key:ENEMY_TYPES[base].sprite?.key||base},variantOf:base,...patch});
for(const base of ['raider','gunner'])ENEMY_TYPES[`${base}_elite`]=variantCard(base,{elite:true});
for(const base of ['rifleman','raider'])ENEMY_TYPES[`${base}_armored`]=variantCard(base,{armor:1,sprite:{key:`${base}_armored`}});   // 3.223.0: plates of their own
// Swarm (3.83.0, docs/FACTION_DATA.md 16): a giant bug with huge HP and no armour, oversized bug bosses (on the crawler
// art until 3.223.0 gave each its own), and infected soldiers that fire more rounds with far worse aim (card combat becomes the unit's combatModifiers).
ENEMY_TYPES.giant_bug={sprite:{size:1.3,scale:1.3},drawing:{shape:'critter',color:'#9a7a52'},projectile:'melee',voice:'creature',tags:['breaker'],traits:['large','suppression_resistance'],rounds:1,attackStyle:'claw',name:t('enemyTypes.giant_bug.name'),hp:150,damage:22,range:1,armor:0,color:'#9a7a52',xp:3,role:t('enemyTypes.giant_bug.role')};
ENEMY_TYPES.hive_beast={...ENEMY_TYPES.giant_bug,sprite:{size:1.55,scale:1.55},drawing:{shape:'critter',color:'#80603f'},tags:['boss','breaker'],name:t('enemyTypes.hive_beast.name'),hp:420,damage:26,xp:4,role:t('enemyTypes.hive_beast.role')};
ENEMY_TYPES.hive_matriarch={...ENEMY_TYPES.hive_beast,sprite:{size:1.7,scale:1.7},drawing:{shape:'critter',color:'#6e4a5a'},name:t('enemyTypes.hive_matriarch.name'),hp:600,damage:30,xp:5,role:t('enemyTypes.hive_matriarch.role')};
// Loyalist bosses (3.204.0, user design 2026-09-29, docs/BOSSES.md sections 1-2): the soldier's early warning turned on
// you. Floor 3 only marks (標定); floor 6 marks and sets up a machine gun (架槍), taking turns. Same chassis, hit points
// and armour as the warden and the core guard (user: stats like them), whose cards stay for the legacy facility (and,
// until 3.206.0, the rebels). `specials` names what the unit's tree may do (src/loyalist-bosses.js); no infrared, so smoke
// keeps a new mark from being painted (Claude's call) — once painted it cannot be shaken off. `barredAffixes` (3.204.0
// review, Claude's call): no 快速, which would let the paint land and the first sweep fire before you could answer, and
// no 紅外線, which would undo the smoke answer above (src/enemy-affixes.js; the draw is still taken, so nothing else moves).
ENEMY_TYPES.designator={...ENEMY_TYPES.warden,sprite:{scale:1.15},traits:['suppression_resistance'],behavior:'designator',specials:['mark'],intro:'introLoyal3',barredAffixes:['fast','infrared'],name:t('enemyTypes.designator.name'),color:'#b9c486',role:t('enemyTypes.designator.role')};
ENEMY_TYPES.gunline={...ENEMY_TYPES.boss,sprite:{scale:1.15},behavior:'gunline',specials:['mark','gun'],intro:'introLoyal6',barredAffixes:['fast','infrared'],name:t('enemyTypes.gunline.name'),color:'#c9a15e',role:t('enemyTypes.gunline.role')};
// Rebel bosses (3.206.0, user design 2026-09-29, docs/BOSSES.md section 3; src/rebel-bosses.js): fire that drives you.
// 縱火者 (floor 3) sets lines and rings of fire and sprays between them (`flameOnly`: its flamethrower is its only weapon,
// so its range is the flamethrower's 5); after three fires it vents, armour 0. 焚線官 (floor 6, names tentative) is 火線官
// with fire for the machine gun: it marks you and sets up a flamethrower cone. Both `fireproof`. The warden's and the core
// guard's chassis, hit points and armour as the loyalist pair (Claude's call: the same loot, protocol and blueprints), no
// infrared (smoke keeps a new telegraph from being started, as for 標定官), and no 快速 or 紅外線 affix for the same
// reasons as the loyalist bosses. The warden and the core guard stay for the legacy mix.
ENEMY_TYPES.arsonist={...ENEMY_TYPES.warden,sprite:{scale:1.15},traits:['suppression_resistance'],behavior:'arsonist',specials:['wall','ring'],flameOnly:true,fireproof:true,range:5,intro:'introRebel3',barredAffixes:['fast','infrared'],name:t('enemyTypes.arsonist.name'),color:'#e0763a',role:t('enemyTypes.arsonist.role')};
ENEMY_TYPES.burnline={...ENEMY_TYPES.boss,sprite:{scale:1.15},behavior:'burnline',specials:['mark','burn'],fireproof:true,intro:'introRebel6',barredAffixes:['fast','infrared'],name:t('enemyTypes.burnline.name'),color:'#d9563a',role:t('enemyTypes.burnline.role')};
// Delisted operatives (3.207.0, user design 2026-09-29, docs/BOSSES.md section 5; src/delisted-operatives.js): clone
// operatives out of the victors' control, met in place of a loyalist or rebel floor-6 boss (src/operative-draw.js). Drawn
// with the player's class art in their own tint; human (flesh, a stun grenade works, an EMP does not); no drones at half
// health. `operative` names the class. Hit points and armour are the user's table (Claude's, "try it"); the guns are
// Claude's, set so each kills a player standing in the open in about four of its turns and behind cover in about seven or
// eight (docs/BOSSES.md section 5, the numbers). No 快速 or 紅外線 affix, as for the other bosses; the recon sees
// through smoke by its own card (its class rule), not by an affix.
// - soldier: a rifle burst every turn; early warning every few rounds, and a grenade when you come too close (`grenades`).
// - recon: throws smoke between you and itself and shoots you through it. 3.250.0 (user): the class's own SMG in place
//   of the rifle it had, as strong as the engineer's; one tile more reach, for the recon's extended burst.
// - engineer: an SMG, and a drone of a changing kind every two rounds, at most three at once.
// - berserker: the giant bug's charge and a grapple (the swarm bosses' charge and tongue), and it heals when it cuts you.
// - ninja: optical camouflage; an SMG, and a knife when it stands beside you (`knife`, the blow's damage).
const OPERATIVE_TINT='#c46a5c';
const operative=(cls,patch)=>({sprite:{key:'rifleman',tint:OPERATIVE_TINT},drawing:{shape:'humanoid',color:OPERATIVE_TINT},tags:['boss'],traits:['suppression_resistance'],rounds:1,attackStyle:'bullet',operative:cls,barredAffixes:['fast','infrared'],armor:0,color:OPERATIVE_TINT,xp:5,...patch});
ENEMY_TYPES.delisted_soldier=operative('soldier',{projectile:'rifle',casing:'rifle',flashlight:'always',rounds:4,rapid:true,grenades:true,loot:{weapon:0,chance:1,ammo:'ammo'},name:t('enemyTypes.delisted_soldier.name'),hp:320,damage:42,range:7,role:t('enemyTypes.delisted_soldier.role')});
ENEMY_TYPES.delisted_recon=operative('recon',{projectile:'smg',casing:'pistol',traits:['suppression_resistance','infrared'],rounds:4,rapid:true,loot:{weapon:2,chance:1,ammo:'pistol'},name:t('enemyTypes.delisted_recon.name'),hp:240,damage:20,range:6,role:t('enemyTypes.delisted_recon.role')});
ENEMY_TYPES.delisted_engineer=operative('engineer',{projectile:'smg',casing:'pistol',flashlight:'always',rounds:4,rapid:true,loot:{weapon:2,chance:1,ammo:'pistol'},name:t('enemyTypes.delisted_engineer.name'),hp:240,damage:20,range:5,role:t('enemyTypes.delisted_engineer.role')});
ENEMY_TYPES.delisted_berserker=operative('berserker',{projectile:'melee',tags:['boss','breaker'],attackStyle:'slash',rapid:true,specials:['charge','tongue'],tongue:true,grapple:true,loot:{ammo:'shell'},name:t('enemyTypes.delisted_berserker.name'),hp:380,damage:32,range:1,armor:3,role:t('enemyTypes.delisted_berserker.role')});
ENEMY_TYPES.delisted_ninja=operative('ninja',{projectile:'smg',casing:'pistol',rounds:4,rapid:true,knife:36,loot:{weapon:2,chance:1,ammo:'pistol'},name:t('enemyTypes.delisted_ninja.name'),hp:200,damage:28,range:5,role:t('enemyTypes.delisted_ninja.role')});
for(const [base,rounds,ammo,name] of [['rifleman',5,'ammo',t('enemyTypes.rifleman_infected.name')],['raider',6,'pistol',t('enemyTypes.raider_infected.name')]])
 ENEMY_TYPES[`${base}_infected`]=variantCard(base,{name,rounds,combat:{rangedAccuracy:-35},loot:{ammo},voice:'infected',sprite:{},role:t('enemyTypes.infected.role')});   // 3.185.0: two rounds past their base's burst, which also clears the suppression threshold
// Squad leader (3.125.0, user design): support first, rifle second. It identifies the player's weapon, sends the squad
// to positions that answer it, and spends its own action keeping them 已就緒, so it is the unit to shoot first.
ENEMY_TYPES.squad_leader={sprite:{},drawing:{shape:'humanoid',color:'#c7b06a'},projectile:'rifle',casing:'rifle',tags:['armed'],flashlight:'always',traits:['suppression_resistance','night_vision','infrared'],dropsInfrared:true,rounds:3,attackStyle:'bullet',behavior:'squad_leader',loot:{weapon:0,chance:.2,ammo:'ammo'},name:t('enemyTypes.squad_leader.name'),hp:34,damage:12,range:6,armor:1,color:'#c7b06a',xp:2,role:t('enemyTypes.squad_leader.role')};
// Enforcer (3.127.0, user design, docs/REBELS.md): slow, with a long and hopeless gun; its real work is executing the
// rebels who hide, which throws the whole unit back into the fight. Two a floor, three from floor 7.
ENEMY_TYPES.enforcer={sprite:{},drawing:{shape:'humanoid',color:'#8a3a34'},projectile:'rifle',casing:'pistol',tags:['armed'],flashlight:'always',traits:['slow'],rounds:1,attackStyle:'bullet',behavior:'enforcer',speaksAs:'enforcer',maxPerFloor:2,maxPerFloorDeep:3,combat:{rangedAccuracy:-40},loot:{weapon:2,chance:.18,ammo:'pistol'},name:t('enemyTypes.enforcer.name'),hp:40,damage:10,range:10,armor:1,color:'#8a3a34',xp:2,role:t('enemyTypes.enforcer.role')};
// Stable IDs; append content without changing saved offers. null cap means consumable reward.
// 3.138.0 (user decisions 2026-09-19, docs/PERK_GROWTH.md): the direct-number perks give less per rank. `classic` holds the
// values a run started before 3.138.0 keeps (src/perks.js perkDef); the utility perks are unchanged.
// 3.148.0 升級 D (docs/PERK_GROWTH.md): per rank, the wait's aim bonus, the moving penalty you give enemies, how much of
// a regular affix's upside is added again, and the plate capacity.
export const PERK_D=Object.freeze({steady:8,skirmish:6,mastery:.25,rack:10});
export const PERKS = [
  {id:'damage',rules:[1,2],name:t('perks.damage.name'),cap:3,effect:'weapon',amount:4,text:t('perks.damage.text'),classic:{amount:6,text:t('perks.damage.classic.text')}},
  {id:'health',name:t('perks.health.name'),cap:3,effect:'health',amount:20,heal:30,text:t('perks.health.text'),classic:{amount:25,heal:40,text:t('perks.health.classic.text')}},
  {id:'armor',rules:[1,2],name:t('perks.armor.name'),cap:3,effect:'stat',stat:'armor',amount:2,text:t('perks.armor.text'),classic:{amount:3,text:t('perks.armor.classic.text')}},
  {id:'med',name:t('perks.med.name'),cap:null,effect:'supply',text:t('perks.med.text')},
  {id:'blast',name:t('perks.blast.name'),cap:3,effect:'stat',stat:'blastBonus',amount:12,text:t('perks.blast.text'),classic:{amount:18,text:t('perks.blast.classic.text')}},
  {id:'scavenger',name:t('perks.scavenger.name'),cap:3,effect:'scavenger',amount:1,text:t('perks.scavenger.text')},
  {id:'medic',name:t('perks.medic.name'),cap:3,effect:'medic',amount:20,text:t('perks.medic.text')},
  {id:'hazmat',name:t('perks.hazmat.name'),cap:3,effect:'hazmat',amount:5,text:t('perks.hazmat.text')},
  {id:'accuracy',rules:[1,2],name:t('perks.accuracy.name'),cap:3,effect:'combat',stats:['rangedAccuracy'],amount:5,text:t('perks.accuracy.text'),classic:{amount:8,text:t('perks.accuracy.classic.text')}},
  {id:'evasion',rules:[1,2],name:t('perks.evasion.name'),cap:3,effect:'combat',stats:['rangedEvasion'],amount:5,text:t('perks.evasion.text'),classic:{amount:8,text:t('perks.evasion.classic.text')}},
  {id:'melee',name:t('perks.melee.name'),cap:3,effect:'combat',stats:['meleeAccuracy','meleeEvasion'],amount:8,text:t('perks.melee.text')},
  {id:'plating',name:t('perks.plating.name'),cap:3,effect:'plating',amount:10,text:t('perks.plating.text')},
  // 3.148.0 (user decisions 2026-09-19, docs/PERK_GROWTH.md 升級 D): runs started from 3.148.0 (perkRules 3) get these four
  // in place of 武器增幅, 複合裝甲, 精準射擊 and 戰術閃避, which stay with older runs. Numbers in PERK_D.
  {id:'steady',rules:[3],name:t('perks.steady.name'),cap:3,effect:'passive',text:t('perks.steady.text')},
  {id:'skirmish',rules:[3],name:t('perks.skirmish.name'),cap:3,effect:'passive',text:t('perks.skirmish.text')},
  {id:'mod_mastery',rules:[3],name:t('perks.mod_mastery.name'),cap:3,effect:'passive',text:t('perks.mod_mastery.text')},
  {id:'plate_rack',rules:[3],name:t('perks.plate_rack.name'),cap:3,effect:'rack',amount:10,text:t('perks.plate_rack.text')},
  {id:'bulwark_plating',name:t('perks.bulwark_plating.name'),characters:['bulwark'],cap:3,effect:'passive',text:t('perks.bulwark_plating.text')},
  {id:'bulwark_recovery',name:t('perks.bulwark_recovery.name'),characters:['bulwark'],cap:3,effect:'passive',text:t('perks.bulwark_recovery.text')},
  {id:'bulwark_anchor',name:t('perks.bulwark_anchor.name'),characters:['bulwark'],cap:3,effect:'passive',text:t('perks.bulwark_anchor.text')},
  {id:'berserker_fury',name:t('perks.berserker_fury.name'),characters:['berserker'],cap:3,effect:'passive',text:t('perks.berserker_fury.text')},
  {id:'berserker_endure',name:t('perks.berserker_endure.name'),characters:['berserker'],cap:3,effect:'passive',text:t('perks.berserker_endure.text')},
  {id:'berserker_thirst',name:t('perks.berserker_thirst.name'),characters:['berserker'],cap:3,effect:'passive',text:t('perks.berserker_thirst.text')},
  {id:'necro_horde',name:'群葬',characters:['necromancer'],cap:3,effect:'passive',text:'同時存在的召喚物上限 +1（基礎 3）。'},
  {id:'necro_haste',name:'速葬',characters:['necromancer'],cap:3,effect:'passive',text:'自動起身間隔 −1 次付費行動（基礎 4，下限 1）；目前倒數同步縮短。'},
  {id:'necro_blades',name:'亡者利刃',characters:['necromancer'],cap:3,effect:'passive',text:'所有召喚物的近戰與射擊傷害 +4；不增加耐久。'},
  {id:'engineer_salvage',name:t('perks.engineer_salvage.name'),characters:['engineer'],cap:3,effect:'passive',text:t('perks.engineer_salvage.text')},
  {id:'engineer_frame',name:t('perks.engineer_frame.name'),characters:['engineer'],cap:3,effect:'passive',text:t('perks.engineer_frame.text')},
  {id:'engineer_firecontrol',name:t('perks.engineer_firecontrol.name'),characters:['engineer'],cap:3,effect:'passive',text:t('perks.engineer_firecontrol.text')},
  {id:'engineer_lines',name:t('perks.engineer_lines.name'),characters:['engineer'],cap:3,effect:'passive',text:t('perks.engineer_lines.text')},
  {id:'engineer_deploy',name:t('perks.engineer_deploy.name'),characters:['engineer'],cap:3,effect:'passive',text:t('perks.engineer_deploy.text')},
  {id:'druid_beast',name:'飽食',characters:['druid'],cap:3,effect:'passive',text:'胃容量 +10 燃料，射擊與排出消耗減少 10%。'},
  {id:'druid_claws',name:'飢餓',characters:['druid'],cap:3,effect:'passive',text:'胃空時獵獸近戰傷害 +25%。'},
  {id:'druid_symbiosis',name:'共生',characters:['druid'],cap:3,effect:'passive',text:'寵物每次擊殺敵人，你回復 4 生命；每階累加。'},
  {id:'soldier_overwatch',name:t('perks.soldier_overwatch.name'),characters:['soldier'],cap:3,effect:'passive',text:t('perks.soldier_overwatch.text')},
  {id:'soldier_marked',name:t('perks.soldier_marked.name'),characters:['soldier'],cap:3,effect:'passive',text:t('perks.soldier_marked.text')},
  // 3.159.0 (user decision): 架槍精通 gave way to the second mark line; saves carry its ranks over.
  {id:'soldier_hunter',name:t('perks.soldier_hunter.name'),characters:['soldier'],cap:3,effect:'passive',text:t('perks.soldier_hunter.text')},
  {id:'recon_unseen',name:t('perks.recon_unseen.name'),characters:['recon'],cap:3,effect:'passive',text:t('perks.recon_unseen.text')},
  {id:'recon_blackout',name:t('perks.recon_blackout.name'),characters:['recon'],cap:3,effect:'passive',text:t('perks.recon_blackout.text')},
  {id:'recon_sidestep',name:t('perks.recon_sidestep.name'),characters:['recon'],cap:3,effect:'passive',text:t('perks.recon_sidestep.text')},
  {id:'ninja_shadowstep',name:t('perks.ninja_shadowstep.name'),characters:['ninja'],cap:3,effect:'passive',text:t('perks.ninja_shadowstep.text')},
  {id:'ninja_ambush',name:t('perks.ninja_ambush.name'),characters:['ninja'],cap:3,effect:'passive',text:t('perks.ninja_ambush.text')},
  {id:'ninja_overload',name:t('perks.ninja_overload.name'),characters:['ninja'],cap:3,effect:'passive',text:t('perks.ninja_overload.text')},
];
export const SUPPLY_NAMES = {ammo:t('supplyNames.ammo'),pistol:t('supplyNames.pistol'),shell:t('supplyNames.shell'),energy:t('supplyNames.energy'),ordnance:t('supplyNames.ordnance'),med:t('supplyNames.med'),armor:t('supplyNames.armor'),grenade:t('supplyNames.grenade'),smoke:t('supplyNames.smoke'),emp:t('supplyNames.emp'),stun:t('supplyNames.stun'),scrap:t('supplyNames.scrap'),weapon:t('supplyNames.weapon'),lore:t('supplyNames.lore'),spray:t('supplyNames.spray'),adrenaline:t('supplyNames.adrenaline'),barricade:t('supplyNames.barricade'),flare:t('supplyNames.flare'),nvg:t('supplyNames.nvg'),escape_line:t('supplyNames.escape_line'),redeploy_line:t('supplyNames.redeploy_line'),decoy:t('supplyNames.decoy'),mine:t('supplyNames.mine'),glowstick:t('supplyNames.glowstick'),exo:t('supplyNames.exo'),key:t('supplyNames.key'),irg:t('supplyNames.irg')};
PERKS.push({id:'ammo_recovery',name:t('perks.ammo_recovery.name'),cap:3,effect:'passive',text:t('perks.ammo_recovery.text')});

// Loitering munition (3.103.0, user request): launched by a 投放 enemy, it appears exactly at its strike range so one
// step back escapes it, and on its next turn it hooks itself to the player's side and detonates. Low hp on purpose —
// shooting it down has to be reliable, or the one turn of warning is not really a choice.
ENEMY_TYPES.munition={sprite:{},drawing:{shape:'drone',color:'#e0a65c',glow:'#f0b06a44'},glyph:'◈',tags:['flying'],traits:['no_cover'],behavior:'munition',rounds:1,attackStyle:'plasma',projectile:'plasma',
 // revealRange matches range on purpose: you see it exactly when it is close enough to hook you (3.105.0, user request).
 name:t('enemyTypes.munition.name'),hp:10,damage:34,range:3,revealRange:3,armor:0,color:'#e0a65c',xp:1,mechanical:true,expendable:true,
 role:t('enemyTypes.munition.role')};
ENEMY_TYPES.civilian={tags:['noncombatant'],traits:[],behavior:'civilian',voice:'civilian',name:t('enemyTypes.civilian.name'),hp:12,damage:0,range:0,rounds:0,armor:0,xp:0,color:'#d9ddd2',sprite:{key:'civilian'},drawing:{color:'#d9ddd2',unarmed:true},role:t('enemyTypes.civilian.role')};

ENEMY_TYPES.spitter={lobs:true,name:t('enemyTypes.spitter.name'),hp:34,damage:0,range:6,armor:0,xp:1,tags:[],traits:[],rounds:1,attackStyle:"venom",projectile:"venom",voice:"creature",venom:true,sprite:{key:"spitter"},drawing:{shape:"critter",color:"#9aab55"},color:"#9aab55",role:t('enemyTypes.spitter.role')};
for(const type of ["hive_beast","hive_matriarch"])ENEMY_TYPES[type].tongue=true;
// 3.205.0 swarm bosses (user design 2026-09-29, docs/BOSSES.md section 4; src/swarm-bosses.js): `specials` in the order the
// boss tries them each turn. The beast charges down a lane (巨獸衝鋒); the matriarch lays egg sacs that hatch into nests
// (產蟲巢) and charges only below half health (`chargeBelow`). Both keep the tongue, which now bites what it catches.
// `intro`: their own intro lines (src/boss-scenes.js).
Object.assign(ENEMY_TYPES.hive_beast,{specials:['charge','tongue'],intro:'introBeast'});
Object.assign(ENEMY_TYPES.hive_matriarch,{specials:['nest','tongue','charge'],chargeBelow:true,intro:'introMatriarch'});
for(const type of ["rifleman_infected","raider_infected","fodder"])ENEMY_TYPES[type].tags=[...ENEMY_TYPES[type].tags,"infected"];
// Fixed turret (3.212.0, docs/ENEMY_VARIETY.md section 1): what a 投放（砲台） deployer sets down — your engineer's sentry
// turned on you, a new card. It never moves (`fixed`; src/enemy-behavior.js turretAct): with a target in sight, in range and a clear
// line it winds up once and then fires a four-round burst every round (`rapid`), and otherwise waits. A ground body
// (cover counts for it), mechanical (an EMP stops it, suppression does not), not `armed` (no gun affix: 壓制者, 擲彈兵, 投放).
// The numbers are Claude's, measured against the rifleman and the player's sentry (docs/ENEMY_VARIETY.md section 1).
// Drawn with the drone sprite in steel grey until it has art of its own, as your sentry is.
ENEMY_TYPES.turret={sprite:{},drawing:{shape:'drone',color:'#8f9aa6'},glyph:'⊡',projectile:'rifle',casing:'rifle',tags:[],traits:[],behavior:'turret',fixed:true,rounds:4,rapid:true,attackStyle:'bullet',name:t('enemyTypes.turret.name'),hp:70,damage:24,range:7,armor:3,color:'#8f9aa6',xp:1,mechanical:true,role:t('enemyTypes.turret.role')};
// 重裝火焰兵 (3.214.0, user 2026-09-30, docs/ENEMY_VARIETY.md section 3): 「應該最簡單，但範圍要改小」, the loyalists'
// too. A flamer by its card (`flamer`: src/enemy-affixes.js isFlamer) — it marks a cone and sprays it the next round, its
// tank goes up or it leaves its flamethrower when it falls, as the 火焰兵 affix (docs/HAZARDS.md section 4) — with a
// shorter cone (`flameRange` 3 against the flamethrower's 5), a large, slow, armoured body that shrugs off suppression,
// heavy armour (direct damage -25% after armour) and no fear of fire. Armour 6, the heavy band: rifle rounds x0.6, pistol
// rounds and buckshot x0.15, energy full, blades -6 (then the heavy armour's -25%; a blast meets only that -25%). Slow on
// an enemy is the slow phase: it acts after you and the others, one step a turn. Its numbers are Claude's, measured in
// qa/results/2026-10-01-claude-3.214.0-heavy-flamer.md. One at most a floor, from the curve's varietyStart (src/world.js
// heavySpecial); being slow, it never rolls fast (the fast affix skips slow units).
ENEMY_TYPES.heavy_flamer={sprite:{size:1.25,scale:1.25},projectile:'rifle',casing:'rifle',tags:['armed'],flashlight:'some',traits:['large','slow','suppression_resistance','heavy_armor'],flamer:true,flameRange:3,fireproof:true,rounds:1,attackStyle:'bullet',loot:{ammo:'ammo'},name:t('enemyTypes.heavy_flamer.name'),hp:70,damage:20,range:3,armor:6,color:'#c4733f',xp:3,role:t('enemyTypes.heavy_flamer.role')};
// 殘光 (3.226.0, docs/FACTIONS.md 5.1; user 2026-11-16): the rift's first energy body. Neither flesh nor machine
// (`energy`: no corpse, no loot; EMP disrupts it, stun does not; it sees in the dark and suppression means nothing to
// it). It hunts life only (`huntsLife`: it passes over machines) and what it touches feeds it (`lifeDrain`: a hit heals
// it by the damage done). Bound to an anchor, it forms again after falling (src/rift.js). Numbers are Claude's.
ENEMY_TYPES.wisp={sprite:{key:'brood',corpse:'brood',size:.8,tint:'#b078ed'},drawing:{shape:'critter',color:'#b078ed',glow:'#c9a0ff44'},projectile:'melee',voice:'creature',tags:[],traits:['no_cover'],energy:true,huntsLife:true,lifeDrain:true,gore:'energy',rounds:1,attackStyle:'claw',name:t('enemyTypes.wisp.name'),hp:20,damage:7,range:1,armor:0,color:'#b078ed',xp:1,role:t('enemyTypes.wisp.role')};
// 3.227.0 (docs/FACTIONS.md 5.5): the flicker blinks beside you and strikes (src/rift-blink.js 'strike'); the possessed
// human is a living anchor that blinks away when you close in ('evade', src/rift.js anchorHolder). Borrowed art, tinted.
ENEMY_TYPES.flicker={sprite:{key:'crawler',corpse:'crawler',size:.85,tint:'#7f9cff'},drawing:{shape:'critter',color:'#7f9cff',glow:'#a9bcff44'},projectile:'melee',voice:'creature',tags:[],traits:['no_cover'],energy:true,huntsLife:true,blink:'strike',gore:'energy',rounds:1,attackStyle:'claw',name:t('enemyTypes.flicker.name'),hp:26,damage:11,range:1,armor:0,color:'#7f9cff',xp:1,role:t('enemyTypes.flicker.role')};
ENEMY_TYPES.possessed={sprite:{key:'rifleman',corpse:'rifleman',tint:'#a88bd8',outline:'#d9b8ff'},drawing:{color:'#a88bd8',glow:'#c9a0ff55'},projectile:'rifle',casing:'rifle',voice:'creature',tags:['armed'],traits:[],anchorHolder:true,blink:'evade',needsLight:true,rounds:2,attackStyle:'bullet',loot:{weapon:0,chance:.20,ammo:'ammo'},name:t('enemyTypes.possessed.name'),hp:34,damage:15,range:6,armor:0,color:'#a88bd8',xp:2,role:t('enemyTypes.possessed.role')};
// 3.229.0 (user 2026-11-16: 「只有不會遠程攻擊的宿主」＋「會遠程射擊的個體會被光線影響」，兩種都有): most possessed hosts
// fight hand to hand and blink in beside you to strike (the flicker's 'strike'); the few that keep a rifle (above,
// `needsLight`) shoot only when both they and their target stand in the light.
ENEMY_TYPES.possessed_melee={sprite:{key:'raider',corpse:'raider',tint:'#a88bd8',outline:'#d9b8ff'},drawing:{color:'#a88bd8',glow:'#c9a0ff55'},projectile:'melee',voice:'creature',tags:[],traits:[],anchorHolder:true,blink:'strike',rounds:1,attackStyle:'claw',name:t('enemyTypes.possessed_melee.name'),hp:40,damage:14,range:1,armor:0,color:'#a88bd8',xp:2,role:t('enemyTypes.possessed_melee.role')};
// 3.228.0 (docs/FACTIONS.md 5.6): the shade, a large energy body that eats the light around it (`eatsLight`, src/lighting.js)
// and drains life near it (流逝光環 2, the rift's override in src/faction-catalog.js). Borrowed art, tinted.
ENEMY_TYPES.shade={sprite:{key:'giant_bug',corpse:'giant_bug',size:1.3,scale:1.3,tint:'#4b3474'},drawing:{shape:'critter',color:'#4b3474',glow:'#8a62c844'},projectile:'melee',voice:'creature',tags:[],traits:['no_cover','large'],energy:true,huntsLife:true,eatsLight:2,gore:'energy',rounds:1,attackStyle:'claw',name:t('enemyTypes.shade.name'),hp:90,damage:16,range:1,armor:1,color:'#7a58b8',xp:3,role:t('enemyTypes.shade.role')};
// 3.230.0 (docs/FACTIONS.md 5.8): the phase body walks through walls and doors (`behavior:'phase'`, src/rift-phase.js) and
// shows itself only within 3 tiles (`revealRange`). Borrowed art, tinted.
ENEMY_TYPES.phase={sprite:{key:'dog',corpse:'dog',size:.9,tint:'#8fc8e8'},drawing:{shape:'critter',color:'#8fc8e8',glow:'#bfe6ff44'},projectile:'melee',voice:'creature',tags:[],traits:['no_cover'],energy:true,huntsLife:true,phase:true,behavior:'phase',revealRange:3,gore:'energy',rounds:1,attackStyle:'claw',name:t('enemyTypes.phase.name'),hp:28,damage:12,range:1,armor:0,color:'#8fc8e8',xp:2,role:t('enemyTypes.phase.role')};
// 3.231.0 (docs/FACTIONS.md 5.9): the displacer marks a tile and moves you there if you stay put (`warp`, src/rift-warp.js);
// the ray body warns a straight line, then fires along it (`beam`, src/rift-beam.js). Borrowed art, tinted.
ENEMY_TYPES.displacer={sprite:{key:'drone',corpse:'drone',size:.85,tint:'#5fd3c0'},drawing:{shape:'drone',color:'#5fd3c0',glow:'#9ff0e244'},projectile:'melee',voice:'creature',tags:[],traits:['no_cover'],energy:true,huntsLife:true,warp:true,gore:'energy',rounds:1,attackStyle:'claw',name:t('enemyTypes.displacer.name'),hp:24,damage:8,range:1,armor:0,color:'#5fd3c0',xp:2,role:t('enemyTypes.displacer.role')};
ENEMY_TYPES.beamer={sprite:{key:'spitter',corpse:'spitter',size:.95,tint:'#e58bff'},drawing:{shape:'critter',color:'#e58bff',glow:'#f2b8ff44'},projectile:'melee',voice:'creature',tags:[],traits:['no_cover'],energy:true,huntsLife:true,beam:true,gore:'energy',rounds:1,attackStyle:'claw',name:t('enemyTypes.beamer.name'),hp:30,damage:14,range:1,armor:0,color:'#e58bff',xp:2,role:t('enemyTypes.beamer.role')};
// 3.232.0 (docs/FACTIONS.md 5.10, src/rift-bosses.js): the rift bosses, both anchors (`anchorHolder`) drawing from their own
// weighted list (`anchorDraw`), both warded by the anchors standing (`anchorWard`). Borrowed art, tinted and outlined.
ENEMY_TYPES.rift_wanderer={sprite:{key:'brute',corpse:'brute',size:1.6,scale:1.6,tint:'#9b6fe0',outline:'#d9b8ff'},drawing:{shape:'critter',color:'#9b6fe0',glow:'#c9a0ff55'},projectile:'melee',voice:'creature',tags:['boss','breaker'],traits:['large','no_cover'],energy:true,huntsLife:true,anchorHolder:true,riftBoss:'wanderer',warp:'pull',anchorWard:{per:.15},anchorDraw:{budget:10,interval:3,weights:[['wisp',4],['flicker',3],['beamer',2],['displacer',1]]},gore:'energy',rounds:1,attackStyle:'claw',name:t('enemyTypes.rift_wanderer.name'),hp:420,damage:26,range:1,armor:0,color:'#9b6fe0',xp:4,role:t('enemyTypes.rift_wanderer.role')};
ENEMY_TYPES.rift_core={sprite:{key:'boss',corpse:'boss',size:1.8,scale:1.8,tint:'#7a4fc8',outline:'#e3c8ff'},drawing:{shape:'critter',color:'#7a4fc8',glow:'#c9a0ff66'},projectile:'melee',voice:'creature',tags:['boss'],traits:['large','no_cover'],energy:true,huntsLife:true,anchorHolder:true,riftBoss:'core',beam:'spread',warp:'pull',guardAnchors:true,anchorWard:{per:.2,guards:true},anchorDraw:{budget:12,interval:3,weights:[['wisp',3],['flicker',2],['phase',2],['beamer',2],['displacer',1],['shade',1]]},gore:'energy',rounds:1,attackStyle:'claw',name:t('enemyTypes.rift_core.name'),hp:650,damage:30,range:1,armor:0,color:'#7a4fc8',xp:5,role:t('enemyTypes.rift_core.role')};
