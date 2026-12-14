declare global { interface Window { claude?: any } }
// Rules engine and app state, ported from the original single-file app.
// The engine mutates `st` and calls the UI bus below (all, toast, status, ...); React components
// subscribe to the bus and re-render. Components only read from this module and call its actions.
import { FOES } from '../data/foes';
import { GI } from '../data/icons';
import { ERR, PERR, WERR } from '../data/errata';
export { FOES, GI, ERR, PERR, WERR };

// ---------- UI bus ----------
type Listener = () => void;
const listeners = new Set<Listener>();
let ver = 0;
export const subscribe = (l: Listener) => { listeners.add(l); return () => { listeners.delete(l); }; };
export const getVersion = () => ver;
export function notify() { ver++; listeners.forEach((l) => l()); }
/** normalise the character after any change, save it, and re-render */
export function all() {
  syncKit(); if (st.tags.length > tagMax()) st.tags.length = tagMax(); if (!has('gift')) st.gifted = [];
  if (st.perks.length > perkMax()) st.perks.length = perkMax();
  save(); notify();
}
export let toastMsg = '', toastSeq = 0;
let toastT: any = 0;
export function toast(m: string) { toastMsg = m; toastSeq++; clearTimeout(toastT); toastT = setTimeout(() => { toastMsg = ''; notify(); }, 2600); notify(); }
export let flashIdx = -1, flashSeq = 0;
export function flashStat(i: number) { flashIdx = i; flashSeq++; notify(); setTimeout(() => { flashIdx = -1; notify(); }, 700); }
export let statusMsg = '';
export function status(s: string) { statusMsg = s; notify(); }
export const campRender = () => notify();
export const gmPaint = () => notify();
export const paintRoller = () => notify();
/** in-page UI requests the components act on (focus a field, open a box, scroll) */
export let uiReq: { focus?: string; open?: string; scroll?: boolean; seq: number } = { seq: 0 };
export function request(r: { focus?: string; open?: string; scroll?: boolean }) { uiReq = { ...r, seq: uiReq.seq + 1 }; }

export const STEPS:string[]=['Origin','S.P.E.C.I.A.L.','Skills','Perk','Gear','Review'];
export const TABS:[string, string][]=[['weapons','Weapons'],['armour','Armour'],['status','Status'],['inventory','Inventory'],['level','Level up'],['sheet','Sheet']];
export const SP:string[]=['STR','PER','END','CHA','INT','AGI','LCK'];
export const ATTR:Record<string, [string, string, string]>={
STR:['Strength','Raw muscle. Melee and unarmed attacks, lifting and carrying.','More carry weight; STR 7+ adds bonus melee damage dice.'],
PER:['Perception','Noticing things and aiming carefully. Energy weapons, lockpicking, explosives, driving.','Adds to Initiative (who acts first in a fight).'],
END:['Endurance','Toughness and stamina. Heavy weapons and wilderness survival.','Adds to your max HP.'],
CHA:['Charisma','Charm and force of personality. Talking, trading, leading.','Opens social perks like Dogmeat and Cap Collector.'],
INT:['Intelligence','Brains and know-how. Medicine, repair, science and hacking.','Every point is one more skill point to spend right now.'],
AGI:['Agility','Speed, balance and precision. Pistols and rifles, sneaking, throwing.','Adds to Initiative; AGI 9+ raises your Defense to 2.'],
LCK:['Luck','Fortune. Not tied to any skill, but powers Luck Points.','Adds to max HP; each point is a Luck Point you can spend to re-roll, swap Luck in for another attribute, or add a lucky story detail.']};
export const SK:[string, string, string][]=[['Athletics','STR','Lifting, climbing, jumping, running and swimming.'],['Barter','CHA','Haggling, buying and selling, knowing what things are worth.'],['Big Guns','END','Heavy weapons: miniguns, flamers, Fat Mans, gatling lasers.'],['Energy Weapons','PER','Laser and plasma pistols and rifles.'],['Explosives','PER','Grenades, mines and Molotovs — or disarming them.'],['Lockpick','PER','Opening locks without the key.'],['Medicine','INT','First aid, stabilising the dying, treating injuries and rads.'],['Melee Weapons','STR','Knives, bats, machetes, sledgehammers.'],['Pilot','PER','Driving and flying vehicles.'],['Repair','INT','Fixing and modding gear, crafting, mending robots.'],['Science','INT','Hacking terminals, programming robots, brewing chems.'],['Small Guns','AGI','Pistols, rifles and shotguns — the most common weapons.'],['Sneak','AGI','Moving quietly and staying hidden.'],['Speech','CHA','Persuading, inspiring, intimidating and lying.'],['Survival','END','Hunting, foraging, cooking, shelter, resisting hunger and thirst.'],['Throwing','AGI','Thrown knives, tomahawks and spears.'],['Unarmed','STR','Punching and kicking, or fist weapons like knuckles.']];
export const ORIG:any[]=[
{id:'bos',n:'Brotherhood Initiate',s:'A recruit of a militant order that hoards pre-war technology.',good:['One extra tag skill, which must be Energy Weapons, Science or Repair.','Starts with a laser or 10mm pistol and Brotherhood gear.'],bad:['You must follow orders from your superiors. Disobey and you are thrown out and your tech taken back.'],trait:'The Chain That Binds',tt:'Extra tag skill (Energy Weapons, Science or Repair). Bound by the chain of command: follow orders from superiors; failing your duty means expulsion and loss of Brotherhood tech.',pack:'bos'},
{id:'ghoul',n:'Ghoul',s:'A long-lived, radiation-scarred human. Rads heal you instead of hurting you.',good:['Immune to radiation damage — it heals you (1 HP per 3 rads).','Resting somewhere irradiated lets you re-roll to heal injuries.','Survival is tagged for free (+2 ranks), on top of your normal 3 tags.'],bad:['Some people distrust ghouls, so Charisma tests with them can be harder.'],trait:'Necrotic Post-Human',tt:'Immune to radiation damage; regain 1 HP per 3 radiation damage taken. When resting in an irradiated place, re-roll the dice pool to heal injuries. Survival is a bonus Tag skill (+2 ranks). Ages very slowly but is sterile. Prejudiced "smoothskins" may raise the difficulty or complication range of CHA tests.',pack:'waste'},
{id:'sm',n:'Super Mutant',s:'A huge, virus-mutated brute. Very strong and tough, but not subtle.',good:['Strength and Endurance start at 7 and can reach 12.','Immune to radiation and poison damage.'],bad:['Intelligence and Charisma can never go above 6.','No skill can go above rank 4, ever.','Can only wear armor built for a super mutant.'],trait:'Forced Evolution',tt:'STR and END +2 (max 12). INT and CHA max 6. No skill above rank 4. Immune to radiation and poison damage. Over seven feet tall; can only wear armor made for super mutants.',pack:'sm',mod:{STR:2,END:2},max:{STR:12,END:12,INT:6,CHA:6}},
{id:'handy',n:'Mister Handy',s:'A self-aware household robot with three arm attachments and a jet thruster.',good:['360° vision and chemical/radiation sensors: sight and smell PER tests are 1 easier.','Immune to radiation and poison. Hovers over rough terrain.','Arms come with built-in tools or weapons (with 20 shots each).'],bad:['Can’t use chems, food, drink or rest to heal — only repairs fix you.','Carry weight is fixed at 150 lbs.','No pincer arm means no Lockpick, Repair, Throwing or unarmed attacks.'],trait:'Mister Handy Robot',tt:'360° vision; sensors reduce difficulty of sight/smell PER tests by 1. Immune to radiation and poison damage. Cannot use chems or benefit from food, drink or rest; heals only through repairs. Hovers, ignoring difficult terrain. Carry weight fixed at 150 lbs (only modified armor raises it). Three arm attachments from the equipment pack. No pincer: no unarmed attacks, Lockpick, Repair or Throwing tests.',pack:'handy',robot:1},
{id:'surv',n:'Survivor',s:'Born and raised in the wasteland. The most flexible origin.',good:['Pick two Survivor traits — or one trait plus a second perk.','Traits can add a tag skill, attribute points or combat tricks.'],bad:['Most traits come with a small drawback you choose to accept.'],trait:'Survivor',tt:'Choose two Survivor traits, or one trait and one extra perk.',pack:'waste'},
{id:'vault',n:'Vault Dweller',s:'Raised in an underground Vault-Tec shelter, healthy but sheltered.',good:['One extra tag skill of your choice.','END tests to resist disease are 1 easier.','When the GM uses your Vault’s strange experiment against you, you regain a Luck Point.'],bad:['Once per quest the GM may throw a complication tied to your sheltered Vault upbringing.'],trait:'Vault Kid',tt:'One extra Tag skill of your choice. Reduce the difficulty of END tests to resist disease by 1. Once per quest the GM may introduce a complication tied to your Vault\'s experiment or sheltered upbringing; when they do, regain 1 Luck Point.',pack:'vault'}];
export const TRAITS:any[]=[
{id:'edu',n:'Educated',g:'One extra tag skill.',b:'Fail a test with a non-tag skill and the GM gains 1 AP.'},
{id:'fast',n:'Fast Shot',g:'A second ranged attack in your turn costs only 1 AP, not 2.',b:'You can’t use the Aim action.'},
{id:'gift',n:'Gifted',g:'+1 to two S.P.E.C.I.A.L. attributes of your choice.',b:'One fewer maximum Luck Point.'},
{id:'heavy',n:'Heavy Handed',g:'+1 Combat Die of melee damage.',b:'Melee and unarmed attacks complicate on a 19 or 20.'},
{id:'small',n:'Small Frame',g:'Re-roll 1d20 on AGI tests involving balance or squeezing through.',b:'Carry weight is 150 + 5 × STR instead of 10 × STR.'},
{id:'perk',n:'Extra perk',g:'Take a second perk instead of a second trait.',b:'—'}];
// [name,ranks,req,summary,flag] flag r = not for robots
export const PERKS:any[]=[['Action Boy / Action Girl',1,{},'Taking a second major action (by spending AP) no longer makes that action harder.'],['Adamantium Skeleton',3,{END:7},'Harder to injure: attacks need 1 more damage per rank to cause a critical hit on you.'],['Adrenalin Rush',1,{STR:7},'While below max HP, count your STR as 10 for STR tests and melee.'],['Animal Friend',2,{CHA:6},'Animals and insects often decide not to attack you. Rank 2 can make one fight for you.'],['Aquaboy / Aquagirl',2,{END:5},'No radiation from swimming in irradiated water, and you hold your breath twice as long.'],['Armorer',4,{STR:5,INT:6},'Lets you fit mods to armor; each rank unlocks the next tier.'],['Awareness',1,{PER:7},'Aim at a close target and your next attack on it gains Piercing 1.'],['Barbarian',1,{STR:7,L:4},'+1 to +3 physical DR everywhere based on STR.','r'],['Basher',1,{STR:6},'Hitting people with the butt of your gun gains Vicious.'],['Better Criticals',1,{LCK:9},'Spend 1 Luck Point when you deal damage to make it a critical hit (an injury).'],['Big Leagues',1,{STR:8},'Two-handed melee weapons gain Vicious.'],['Black Widow / Lady Killer',1,{CHA:6},'Pick a gender: re-roll 1d20 on CHA tests to sway them, +1 CD damage against them.'],['Blacksmith',3,{STR:6,L:2},'Mod melee weapons; each rank unlocks the next tier.'],['Blitz',2,{AGI:9},'Move into reach and attack in melee on the same turn: re-roll 1d20.'],['Bloody Mess',1,{LCK:6},'Critical hits can cause an extra injury to a random location.'],['Can Do!',1,{LCK:5},'Scavenging somewhere with food finds one extra food item free.'],['Cap Collector',1,{CHA:5},'When trading, shift prices 10% in your favour.'],['Cautious Nature',1,{PER:7},'Spend AP to buy extra d20s and you may re-roll 1d20. Not with Daring Nature.','','Daring Nature'],['Center Mass',1,{AGI:7},'Shoot for the torso with no penalty, and re-roll 1d20 on that attack.'],['Chem Resistant',2,{END:7},'Less likely to get hooked on chems; rank 2 makes you immune.'],['Chemist',1,{INT:7},'Chems you make last twice as long; unlocks chem recipes.'],['Commando',2,{AGI:8,L:2},'Automatic guns (Fire Rate 3+) deal +1 CD per rank.'],['Comprehension',1,{INT:6},'Magazine bonuses can sometimes be used one extra time.'],['Concentrated Fire',1,{PER:8,AGI:6},'When spending ammo for extra damage, re-roll up to 3 Combat Dice.'],['Daring Nature',1,{LCK:7},'Buy extra d20s by giving the GM AP and you may re-roll 1d20. Not with Cautious Nature.','','Cautious Nature'],['Demolition Expert',1,{PER:6,LCK:6},'Explosives gain Vicious; unlocks explosive recipes.'],['Dodger',2,{AGI:6,L:4},'The Defend action gets easier.'],['Dogmeat',1,{CHA:5},'A loyal dog travels with you, fights beside you and sniffs things out.'],['Entomologist',1,{INT:7},'Attacks against insects gain Piercing 1.'],['Fast Metabolism',3,{END:6},'Heal +1 HP per rank whenever you regain HP (other than resting).','r'],['Faster Healing',1,{END:6},'When healing your own injuries (END + Survival), the first extra d20 is free.','r'],['Finesse',1,{AGI:9},'Once per fight, re-roll all damage dice on one attack for free.'],['Fortune Finder',3,{LCK:5,L:2},'Find more caps when scavenging.'],['Ghost',1,{PER:5,AGI:6},'Sneaking in shadows or darkness: the first extra d20 is free.'],["Grim Reaper's Sprint",1,{LCK:8},'Kill an enemy and you may add 2 AP to the group pool.'],['Gun Fu',3,{AGI:10},'After a ranged hit, spend AP and ammo to hit another nearby target.'],['Gun Nut',4,{INT:6,L:2},'Mod guns and heavy weapons; each rank unlocks the next tier.'],['Gunslinger',2,{AGI:7,L:2},'One-handed, slow-firing guns deal +1 CD per rank.'],['Hacker',1,{INT:8},'Hacking computers is 1 difficulty easier.'],['Healer',3,{INT:7},'First Aid heals +1 HP per rank.'],['Heave Ho!',1,{STR:8},'Spend 1 AP to throw a weapon one range band further.'],['Hunter',1,{END:6},'Attacks against mutated animals and insects gain Vicious.'],['Infiltrator',1,{PER:8},'Re-roll 1d20 when picking locks on doors and containers.'],['Inspirational',1,{CHA:8},'The group can save 1 more Action Point.'],['Intense Training',10,{L:2},'+1 to any S.P.E.C.I.A.L. attribute.'],['Iron Fist',2,{STR:6},'Unarmed attacks deal +1 CD.'],['Junktown Jerky Vendor',1,{CHA:8},'Buying and selling (CHA + Barter) is 1 difficulty easier.'],['Jury Rigging',1,{},'Patch broken gear without parts. The fix is temporary and a bit flaky.'],['Laser Commander',2,{PER:8,L:2},'Ranged energy weapons deal +1 CD per rank.'],['Lead Belly',2,{END:6},'Re-roll radiation from dodgy food and drink; rank 2 makes you immune.'],['Life Giver',5,{L:5},'+END to your max HP per rank.'],['Light Step',1,{},'Spend AP to ignore complications on AGI tests; re-roll to avoid pressure-plate traps.'],['Master Thief',1,{PER:8,AGI:9},'People find it harder to catch you picking locks or pockets.'],['Medic',1,{INT:8},'Re-roll 1d20 when using First Aid to treat an injury.'],['Meltdown',1,{PER:10},'Enemies killed by your energy weapons explode and hurt those nearby.'],['Mister Sandman',1,{AGI:9},'Sneak attacks with silenced weapons deal +2 CD.'],['Moving Target',1,{AGI:6},'Sprinting gives +1 Defense until your next turn.'],['Mysterious Stranger',1,{LCK:7},'Spend a Luck Point as a fight starts and a mysterious gunslinger may appear to shoot for you.'],['Nerd Rage!',3,{INT:8,L:2},'Below ¼ HP you gain DR and extra damage.'],['Night Person',1,{PER:7},'Darkness penalties are reduced by 1.'],['Ninja',1,{AGI:8},'Melee and unarmed sneak attacks deal +2 CD.'],['Nuclear Physicist',1,{INT:9},'Radiation weapons hit harder; fusion cores hold 3 more charges.'],['Pain Train',2,{STR:9,END:7},'In Power Armor or as a super mutant, charge into enemies and knock them down.'],['Paralyzing Palm',1,{STR:8},'Aimed unarmed attacks gain Stun.'],['Party Boy / Party Girl',1,{END:6,CHA:7},'Can’t get addicted to alcohol, and every drink heals 2 HP.'],['Pathfinder',1,{PER:6,END:6},'A good PER + Survival roll halves long-distance travel time.'],['Pharma Farma',1,{LCK:6},'Scavenging medicine or chems finds one extra item.'],['Pickpocket',3,{PER:8,AGI:8},'Ignore the first complication when stealing from (or planting on) someone.'],['Piercing Strike',1,{STR:7},'Unarmed and bladed attacks gain Piercing 1.'],['Pyromaniac',3,{END:6,L:2},'Fire weapons deal +1 CD per rank.'],['Quick Draw',1,{AGI:6},'Draw one weapon or item each turn without using an action.'],['Quick Hands',1,{AGI:8},'Spend 2 AP to add +2 to a gun’s Fire Rate for one attack.'],['Rad Resistance',2,{END:8},'+1 radiation DR everywhere per rank.'],['Refractor',2,{PER:6,LCK:7},'+1 energy DR everywhere per rank.'],['Ricochet',1,{LCK:10,L:5},'Spend Luck to bounce an enemy’s botched shot back at them.'],['Rifleman',2,{AGI:7,L:2},'Two-handed, slow-firing guns deal +1 CD per rank.'],['Robotics Expert',3,{INT:8,L:2},'Mod and repair robots; rank 3 reprograms them.'],['Science!',4,{INT:6,L:2},'Mod energy weapons and craft advanced armor mods.'],['Scoundrel',1,{CHA:7},'Ignore the first complication when you lie with Speech.'],['Scrapper',2,{L:3},'Salvage rarer components from scrap.'],['Scrounger',3,{LCK:6},'Find more ammo when scavenging.'],['Shotgun Surgeon',1,{STR:5,AGI:7},'Shotguns gain Piercing 1.'],['Size Matters',3,{END:7,AGI:6},'Heavy weapons deal +1 CD per rank.'],['Skilled',10,{L:3},'+1 to two skills, or +2 to one.'],['Slayer',1,{STR:8},'Spend a Luck Point to make a melee or unarmed hit a critical hit.'],['Smooth Talker',1,{CHA:6},'Re-roll 1d20 on opposed Barter or Speech tests.'],['Snakeater',1,{END:7},'+2 poison DR.'],['Sniper',1,{PER:8,AGI:6},'Aim with an Accurate two-handed gun and pick the hit location for free.'],['Solar Powered',1,{END:7},'Each hour in sunlight removes 1 radiation damage.'],['Steady Aim',1,{STR:8,AGI:7},'Aiming gives extra re-rolls on your attacks that turn.'],['Strong Back',3,{STR:5},'+25 lbs carry weight per rank.','r'],['Tag!',1,{L:5},'Tag one more skill (+2 ranks).'],['Terrifying Presence',2,{STR:6,CHA:8,L:3},'Re-roll 1d20 when threatening someone with Speech.'],['Toughness',2,{END:6,LCK:6},'+1 physical DR everywhere per rank.']];
// name: [skill, damage CD, effects, damage type, fire rate, range, qualities, note]
export const W:Record<string, any[]>={};
export const wadd=(sk,list)=>list.forEach(([n,dm,ef,ty,fr,rg,q,x])=>W[n]=[sk,dm,ef||'',ty||'Physical',fr??'',rg||'',q||'',x||'']);
wadd('Small Guns',[['.44 Pistol',6,'Vicious','',1,'C','Close Quarters'],['10mm Pistol',4,'','',2,'C','Close Quarters, Reliable'],['10mm Auto Pistol',3,'Burst','',4,'C','Close Quarters, Inaccurate, Reliable','10mm pistol with an Automatic receiver (core p.100).'],['Flare Gun',3,'','',0,'M','Reliable'],['Assault Rifle',5,'Burst','',2,'M','Two-Handed'],['Combat Rifle',5,'','',2,'M','Two-Handed'],['Gauss Rifle',10,'Piercing 1','',1,'L','Two-Handed'],['Hunting Rifle',6,'Piercing 1','',0,'M','Two-Handed'],['Submachine Gun',3,'Burst','',3,'C','Inaccurate, Two-Handed'],['Combat Shotgun',5,'Spread','',2,'C','Inaccurate, Two-Handed'],['Double-Barrel Shotgun',5,'Spread, Vicious','',0,'C','Inaccurate, Two-Handed'],['Pipe Bolt-Action',5,'Piercing 1','',0,'C','Unreliable'],['Pipe Gun',3,'','',2,'C','Close Quarters, Unreliable'],['Pipe Revolver',4,'','',1,'C','Close Quarters, Unreliable'],['Railway Rifle',10,'Breaking','',0,'M','Debilitating, Two-Handed, Unreliable'],['Syringer',3,'','',0,'M','Two-Handed']]);
wadd('Energy Weapons',[['Laser Pistol',4,'Piercing 1','Energy',2,'C','Close Quarters'],['Institute Laser',3,'Burst','Energy',3,'C','Close Quarters, Inaccurate'],['Laser Musket',5,'Piercing 1','Energy',0,'M','Two-Handed'],['Plasma Gun',6,'','Physical/Energy',1,'C','Close Quarters'],['Gamma Gun',3,'Piercing 1, Stun','Radiation',1,'M','Blast, Inaccurate']]);
wadd('Big Guns',[['Fat Man',21,'Breaking, Radioactive, Vicious','',0,'M','Blast, Inaccurate, Two-Handed'],['Flamer',3,'Burst, Persistent, Spread','Energy',4,'C','Debilitating, Inaccurate, Two-Handed'],['Gatling Laser',3,'Burst, Piercing 1','Energy',6,'M','Gatling, Inaccurate, Two-Handed'],['Heavy Incinerator',5,'Burst, Persistent, Spread','Energy',3,'M','Debilitating, Two-Handed'],['Junk Jet',6,'','',1,'M','Two-Handed'],['Minigun',3,'Burst, Spread','',5,'M','Gatling, Inaccurate, Two-Handed'],['Missile Launcher',11,'','',0,'L','Blast, Two-Handed']]);
wadd('Melee Weapons',[['Sword',4,'Piercing 1','','','','Parry'],['Combat Knife',3,'Piercing 1'],['Machete',3,'Piercing 1'],['Ripper',4,'Vicious'],['Shishkebab',5,'Piercing 1','Energy','','','Parry'],['Switchblade',2,'Piercing 1','','','','Concealed'],['Baseball Bat',4,'','','','','Two-Handed'],['Aluminum Baseball Bat',5,'','','','','Two-Handed'],['Board',4,'','','','','Two-Handed'],['Lead Pipe',3],['Pipe Wrench',3],['Pool Cue',3,'','','','','Two-Handed'],['Rolling Pin',3],['Baton',3],['Sledgehammer',5,'','','','','Two-Handed'],['Super Sledge',6,'Breaking','','','','Two-Handed'],['Tire Iron',3],['Walking Cane',3]]);
wadd('Unarmed',[['Unarmed Strike',2],['Boxing Glove',3,'Stun'],['Deathclaw Gauntlet',5,'Piercing 1'],['Knuckles',3,'','','','','Concealed'],['Power Fist',4,'Stun']]);
wadd('Throwing',[['Throwing Knives',3,'Piercing 1','','','C','Concealed, Suppressed, Thrown (C)'],['Tomahawk',4,'Piercing 1','','','C','Suppressed, Thrown (C)'],['Javelin',4,'Piercing 1','','','M','Suppressed, Thrown (M)']]);
wadd('Explosives',[['Baseball Grenade',5,'','','','M','Blast, Thrown (M)'],['Frag Grenade',6,'','','','M','Blast, Thrown (M)'],['Molotov Cocktail',4,'Persistent','Energy','','M','Blast, Thrown (M)'],['Nuka Grenade',9,'Breaking, Radioactive, Vicious','Energy','','M','Blast, Thrown (M)'],['Plasma Grenade',9,'','Energy','','M','Blast, Thrown (M)'],['Pulse Grenade',6,'Stun','Energy','','M','Blast, Thrown (M)'],['Bottlecap Mine',6,'','','','','Blast, Mine'],['Frag Mine',6,'','','','','Blast, Mine']]);
export const RW:Record<string, any>={};[['10mm Auto Pistol Arm','10mm Auto Pistol'],['Flamer Arm','Flamer'],['Laser Emitter Arm','Laser Pistol']].forEach(([n,b])=>RW[n]=[...W[b].slice(0,7),'Built-in arm attachment; starts with 20 shots.']);
RW['Buzz-Saw Arm']=['Melee Weapons',3,'Piercing 1','Physical','','','','Built-in arm attachment.'];RW['Pincer Arm']=['Unarmed',2,'','Physical','','','','Built-in arm attachment.'];
Object.assign(W,RW);
export const BLADED=['Sword','Combat Knife','Machete','Ripper','Shishkebab','Switchblade','Buzz-Saw Arm'],FIRE=['Flamer','Heavy Incinerator','Molotov Cocktail','Flamer Arm'],SHOTGUN=['Combat Shotgun','Double-Barrel Shotgun'];
export const KITW=[['arm: 10mm auto pistol arm','10mm Auto Pistol Arm'],['arm: buzz-saw','Buzz-Saw Arm'],['arm: flamer','Flamer Arm'],['arm: laser emitter','Laser Emitter Arm'],['arm: pincer','Pincer Arm'],['pipe rifle (pipe gun with long barrel','Skirmisher Pipe Rifle'],['pipe rifle','Pipe Rifle'],['pipe bolt-action','Pipe Bolt-Action'],['10mm auto pistol','10mm Auto Pistol'],['10mm pistol','10mm Pistol'],['.44 pistol','.44 Pistol'],['hunting rifle','Hunting Rifle'],['laser pistol','Laser Pistol'],['pipe gun','Pipe Gun'],['combat knife','Combat Knife'],['machete','Machete'],['switchblade','Switchblade'],['baseball bat','Baseball Bat'],['lead pipe','Lead Pipe'],['pipe wrench','Pipe Wrench'],['pool cue','Pool Cue'],['rolling pin','Rolling Pin'],['baton','Baton'],['tire iron','Tire Iron'],['knuckles','Knuckles'],['molotov','Molotov Cocktail'],['baseball grenade','Baseball Grenade'],['throwing knives','Throwing Knives'],['tomahawk','Tomahawk'],['^board$','Board']];
export const QD:Record<string, string>={'Accurate':'Aim first, then spend up to 3 AP for +1 CD each (can’t combine with extra ammo).','Blast':'Target a zone (difficulty 2): everyone there takes the damage. A miss still deals half the dice, without effects.','Close Quarters':'No difficulty increase for shooting while an enemy is in reach.','Concealed':'Hard to spot unless you’re holding it.','Debilitating':'Injuries it causes are 1 harder to treat.','Gatling':'Uses ammo 10 shots at a time; each extra burst adds +2 CD.','Inaccurate':'You get no benefit from Aiming.','Mine':'Placed and primed, it goes off on anyone who comes within reach.','Parry':'Spend 1 AP for +1 Defense against a melee attack.','Reliable':'Ignore the first complication with it each fight.','Suppressed':'Unaware enemies don’t notice the shot unless hit or they pass PER + Survival (diff 2).','Thrown (C)':'Thrown with AGI + Throwing, ideal range Close.','Thrown (M)':'Thrown with AGI + Throwing, ideal range Medium.','Two-Handed':'Using it one-handed adds +2 difficulty.','Unreliable':'Complications on 19–20 (one wider).',
'Burst':'Each Effect can hit one more target near the first (costs 1 extra shot each).','Breaking':'Each Effect strips 1 cover die, or 1 DR at the location hit.','Persistent':'Effects make the damage repeat on following turns.','Radioactive':'Each Effect adds 1 radiation damage.','Spread':'Each Effect adds another hit for half damage to a random location.','Stun':'Any Effect makes the target lose their normal actions next turn.','Vicious':'+1 damage per Effect.','Piercing':'Each Effect ignores X points of the target’s DR.'};

export const ARMS=['Pincer','10mm auto pistol arm','Buzz-saw','Flamer','Laser emitter'];
export const PACKS:Record<string, any[]>={
bos:[{n:'Brotherhood Initiate',s:'A recruit training to earn Power Armor.',i:['Brotherhood fatigues and Brotherhood hood','Combat knife',{p:['Laser pistol + fusion cell with 10 + 5 CD shots','10mm pistol + 10 + 5 CD rounds of 10mm ammo']},'Brotherhood holotags']},{n:'Brotherhood Scribe',s:'A researcher who keeps the order’s tech and records.',i:['Brotherhood Field Scribe’s armor and Scribe’s hat','Combat knife',{p:['Laser pistol + fusion cell with 6 + 3 CD shots','10mm pistol + 6 + 3 CD rounds of 10mm ammo']},'Brotherhood holotags']}],
handy:[{n:'Miss Nanny',s:'Caretaker and housekeeper.',i:['Arm: Pincer','Arm: Flamer',{p:ARMS.map(a=>'Arm: '+a),l:'Third arm'},'Standard plating','Behavioral analysis mod','Hazard detection mod','10 caps']},{n:'Mister Handy',s:'The classic robot butler.',i:['Arm: Pincer','Arm: Flamer','Arm: Buzz-saw','Standard plating','Robot repair kit','Integral boiler mod','10 caps']},{n:'Mister Farmhand',s:'Farm hand and pest control.',i:['Arm: Pincer','Arm: Buzz-saw','Arm: Laser emitter','Standard plating','One bag of fertilizer','2 mutfruit','25 caps']},{n:'Mister Gutsy',s:'Military model: heavily armed and armored.',i:['Arm: 10mm auto pistol arm','Arm: Buzz-saw','Arm: Laser emitter','Mister Gutsy plating','Recon sensors mod','10 caps']},{n:'Nurse Handy',s:'Hospital medic and orderly.',i:[{p:['Arm: Pincer','Arm: Buzz-saw'],l:'First arm'},'Arm: Buzz-saw',{p:ARMS.map(a=>'Arm: '+a),l:'Third arm'},'Standard plating','Stimpak','Diagnosis mod','10 caps']}],
sm:[{n:'Brute',s:'Survives on brute force and determination.',i:['Raider armor chest piece',{p:['Raider armor: one leg','Raider armor: one arm']},'Pipe rifle + 6 + 3 CD rounds of .38 ammo',{p:['Baseball bat','Machete']},'Personal trinket','5 caps']},{n:'Skirmisher',s:'Knows how to get punchier gear.',i:['Raider armor chest piece',{p:['Raider armor: one leg','Raider armor: one arm']},'Pipe rifle (pipe gun with long barrel and full stock) + 8 + 4 CD rounds of .308 ammo','Board','Personal trinket','5 caps']}],
vault:[{n:'Vault-Tec Resident',s:'Waited out the war in comfort (more or less).',i:['Vault jumpsuit','Vault-Tec canteen with 1 purified water','Pip-Boy','Switchblade','10mm pistol + 6 + 3 CD rounds of 10mm ammo','2 stimpaks','10 caps']},{n:'Vault-Tec Security',s:'Kept the peace — or raided the weapons locker on the way out.',i:['Vault jumpsuit','Vault-Tec security armor and helmet','Vault-Tec canteen with 1 purified water','Pip-Boy','Baton','10mm pistol + 8 + 4 CD rounds of 10mm ammo','1 stimpak']}],
waste:[{n:'Mercenary',s:'A hired gun, honest when times allow.',i:['Tough clothing',{p:['Leather armor chest piece','Leather armor arm + leather armor leg']},{p:['Machete','Baseball bat','Tire iron']},{p:['10mm auto pistol','.44 pistol','Hunting rifle','Pipe bolt-action']},'10 + 5 CD rounds of ammo for that gun','Note advertising a 50-cap job nearby','15 caps']},{n:'Raider',s:'Takes what they need.',i:['Harness','Raider armor chest piece + raider armor for one arm',{p:['Lead pipe','Pool cue','Tire iron']},'Pipe gun + 10 + 5 CD rounds of .38 ammo',{p:['1 dose of Jet','1 dose of RadAway']},{p:['Molotov cocktail','Stimpak']},'15 caps']},{n:'Settler',s:'Building something like a home.',i:['Tough clothing',{p:['Switchblade','Pipe wrench','Rolling pin','Knuckles']},'Pipe gun + 6 + 3 CD rounds of .38 ammo','2 rolls on the random food table','Personal trinket','45 caps']},{n:'Trader',s:'Caravan merchant with a pack brahmin.',i:['Tough clothing',{p:['Leather armor chest piece','Leather armor arm + leather armor leg']},'Pipe gun + 8 + 4 CD rounds of .38 ammo','Personal trinket','Wares: 3 rolls each on the ammo, aid and junk loot tables','A pack brahmin','50 caps']},{n:'Wanderer',s:'Scavenger and drifter.',i:['Drifter outfit',{p:['Switchblade','Pipe wrench','Rolling pin','Knuckles']},'Pipe gun + 8 + 4 CD rounds of .38 ammo',{p:['1 dose of Jet','1 dose of RadAway']},'Personal trinket','30 caps']}]};
export const TAGITEMS:Record<string, any>={'Athletics':'Casual clothing, 1 Buffout','Barter':'2d20 extra caps','Big Guns':'4 + 2 CD shots of flamer fuel','Energy Weapons':'Fusion cell with 6 + 3 CD shots','Explosives':{p:['2 Molotov cocktails','2 Baseball grenades']},'Lockpick':'4 + 2 CD bobby pins','Medicine':'1 first aid kit, 1 stimpak','Melee Weapons':{p:['Machete','Baseball bat']},'Pilot':'Broken car parts (5 common scrap)','Repair':'Multi-tool','Science':'Lab coat, 1 dose of Mentats','Small Guns':'6 + 3 CD extra rounds for a gun you own','Sneak':'1 dose of Calmex','Speech':'Formal hat and formal clothing','Survival':'2 purified water, 1 iguana on a stick','Throwing':{p:['4 + 2 CD Throwing knives','2 + 1 CD Tomahawks']},'Unarmed':'Knuckles'};
export const TRINK=['A gold pocket watch','A garbled holodisk','A brightly coloured bandanna','A silver locket','A medal','A potted plant','Tickets to a pre-war event','A wedding ring','A pre-war party invitation','An engraved flip lighter','Loaded casino dice','An ID card','A cosmetics case','A musical instrument','Broken eyeglasses','A necklace made of junk','Pages of an unfinished story','An overdue library book','A postcard with an address','A pre-war necktie'];


/** A saved character plus Play/GM session state (stored under KEY in localStorage). */
export interface Character {
  step: number; name: string; concept: string; origin: string; traits: string[]; gifted: string[];
  d: Record<string, number>; tags: string[]; buy: Record<string, number>; perks: string[]; pack: string;
  picks: Record<string, string>; rolls: Record<string, number>; trinket: string; notes: string; xp: number;
  lv: any[]; lu: any; mode?: 'build' | 'play' | 'gm'; tab?: string; played?: number; gmPrev?: string; gmTab?: string;
  eq?: Record<string, number | null>; seen?: Record<string, number>; weq?: Record<string, boolean>; wseen?: Record<string, number>;
  wmods?: Record<string, Record<string, string>>; wext?: Record<string, number>; wadd?: { id: string; n: string }[];
  added?: { id: string; n: string }[]; invAdd?: any[]; invAdj?: Record<string, number>; ammoAdj?: Record<string, number>;
  hpCur?: number | null; rads?: number; luckCur?: number | null; capsAdj?: number; fx?: any[]; addict?: string[]; doses?: Record<string, number>;
  info?: Record<string, boolean>; gmRes?: Record<string, any>; enc?: any[]; encT?: number; encFsel?: string; encXPGiven?: number;
  sync?: any; giftLog?: any[]; fav?: Record<string, number>; stash?: Record<string, number>; inj?: string[]; cond?: string[];
  ap?: number; apGM?: number; surv?: { h: number; t: number; s: number; f: number }; paOff?: boolean; paDmg?: Record<string, number>;
  paBrk?: Record<string, number>; paMsg?: string; [k: string]: any;
}
export const KEY='fo2d20-creator-v1';
export const blank=():Character=>({step:0,name:'',concept:'',origin:'',traits:[],gifted:[],d:{STR:0,PER:0,END:0,CHA:0,INT:0,AGI:0,LCK:0},tags:[],buy:{},perks:[],pack:'',picks:{},rolls:{},trinket:'',notes:'',xp:0,lv:[],lu:null});
export let st=blank();
try{const s=JSON.parse(localStorage.getItem(KEY)||'null');if(s)st=Object.assign(blank(),s)}catch(e){}
export function migrate(){if(st.mode)return;if(st.step>=6){st.mode='play';st.tab=st.step===6?'level':'inventory';st.step=5}else st.mode=(st.origin&&st.pack&&st.step>=5)?'play':'build';if(st.mode==='play')st.played=1}
migrate();
export const saveLocal=()=>{try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}};
export const save=()=>{saveLocal();if(typeof syncSoon==='function')syncSoon()};

export const O=()=>ORIG.find(o=>o.id===st.origin);
export const has=t=>st.origin==='surv'&&st.traits.includes(t);
export const base=k=>5+((O()&&O().mod&&O().mod[k])||0)+(has('gift')&&st.gifted.includes(k)?1:0);
export const amax=k=>(O()&&O().max&&O().max[k])||10;
export const cval=k=>Math.min(amax(k),base(k)+st.d[k]);
export const LV=()=>st.lv.concat(st.lu?[st.lu]:[]);
export const val=k=>Math.min(amax(k),cval(k)+LV().filter(e=>e.it===k).length);
export const spLeft=()=>5-SP.reduce((a,k)=>a+st.d[k],0);
export const tagMax=()=>3+(['bos','vault'].includes(st.origin)?1:0)+(has('edu')?1:0);
export const freeTag=()=>st.origin==='ghoul'?'Survival':'';
export const cTag=s=>st.tags.includes(s)||s===freeTag();
export const isTag=s=>cTag(s)||LV().some(e=>e.tagp===s);
export const crank=s=>Math.min(3,(cTag(s)?2:0)+(st.buy[s]||0));
export const smax=()=>st.origin==='sm'?4:6;
export const lvRanks=s=>LV().reduce((a,e)=>a+(e.skill===s?1:0)+(e.sk2||[]).filter(x=>x===s).length+(e.tagp===s?2:0),0);
export const rank=s=>Math.min(smax(),crank(s)+lvRanks(s));
export const skPts=()=>9+cval('INT');
export const skLeft=()=>skPts()-SK.reduce((a,[s])=>a+(st.buy[s]||0),0);
export const perkMax=()=>1+(has('perk')?1:0);
export const perkRank=n=>st.perks.filter(x=>x===n).length+LV().filter(e=>e.perk===n).length;
export const hasPerk=n=>perkRank(n)>0;
export const robot=()=>!!(O()&&O().robot);
export const level=()=>1+st.lv.length;
export const xpFor=L=>L*(L-1)/2*100;
export const STEP={'Armorer':4,'Adamantium Skeleton':3,'Animal Friend':5,'Aquaboy / Aquagirl':3,'Blacksmith':4,'Blitz':3,'Chem Resistant':4,'Commando':3,'Dodger':6,'Fast Metabolism':3,'Fortune Finder':4,'Gun Fu':5,'Gun Nut':4,'Gunslinger':4,'Healer':5,'Intense Training':2,'Iron Fist':5,'Laser Commander':4,'Lead Belly':4,'Life Giver':5,'Nerd Rage!':5,'Pain Train':5,'Pickpocket':3,'Pyromaniac':4,'Rad Resistance':4,'Refractor':4,'Rifleman':4,'Robotics Expert':4,'Science!':4,'Scrapper':5,'Scrounger':5,'Size Matters':4,'Skilled':3,'Strong Back':2,'Terrifying Presence':5,'Toughness':4};
// ---------- apparel ----------
// t: cloth | outfit | head | piece | plating | rarm ; L: body|headbody|head|torso|arm|leg|allbody ; robot L: all|optics|main|arms|thruster
export const IMM=999;
export const AP:any[]=[];
export const add=(t,L,list)=>list.forEach(([n,p,e,r,cw,x])=>AP.push({n,t,L,p,e,r:r||0,cw:cw||0,x}));
add('cloth','body',[['Brotherhood of Steel Uniform',1,1,1],['Casual Clothing',0,0,0],['Harness',0,0,0],['Military Fatigues',0,1,0],['Road Leathers',1,1,0],['Tough Clothing',1,1,0],['Vault Jumpsuit',0,1,2]]);
add('outfit','body',[['Brotherhood of Steel Fatigues',2,2,2],['Brotherhood Scribe’s Armor',1,2,2],['Drifter Outfit',1,2,0],['Engineer’s Armor',1,1,0],['Formal Clothing',0,0,0],['Heavy Coat',1,1,1],['Hides',1,0,0],['Lab Coat',0,0,0],['Utility Coveralls',2,0,0]]);
add('outfit','headbody',[['Cage Armor',3,4,0],['Hazmat Suit',0,0,IMM],['Spike Armor',2,2,0]]);
add('head','head',[['Army Helmet',2,0,0],['Brotherhood of Steel Hood',0,1,0],['Brotherhood Scribe’s Hat',0,2,0],['Casual Hat',0,0,0],['Formal Hat',0,0,0],['Gas Mask',1,0,3],['Hard Hat',2,0,0],['Hood or Cowl',1,0,1],['Sack Hood',0,0,2],['Welder’s Visor',2,2,0],['Vault-Tec Security Helmet',2,0,0]]);
[['Raider',[[1,1],[2,2],[3,3]]],['Leather',[[1,2],[2,3],[3,4]]],['Metal',[[2,1],[3,2],[4,3]]],['Combat',[[2,2],[3,3],[4,4]]],['Synth',[[2,3],[3,4],[4,5]]]].forEach(([m,g])=>['','Sturdy ','Heavy '].forEach((q,i)=>{const [p,e]=g[i];
  add('piece','torso',[[q+m+' Chest Piece',p,e]]);add('piece','arm',[[q+m+' Arm',p,e]]);add('piece','leg',[[q+m+' Leg',p,e]]);if(m!=='Raider'&&m!=='Leather')add('head','head',[[q+m+' Helmet',p,e]])}));
add('piece','allbody',[['Vault-Tec Security Armor',2,0,2]]);
add('plating','all',[['Standard Plating',2,0,0],['Mister Gutsy Plating',2,2,0,-10]]);
export const RA:any[]=[['Factory Armor',1,1,[0,0,0,0]],['Factory Storage Armor',1,1,[null,20,null,null]],['Primal Plate',2,0,[-10,-20,-10,-10]],['Serrated Plate',2,0,[-10,-20,-10,-10]],['Noxious Plate',2,0,[-10,-20,-10,-10]],['Toxic Plate',2,0,[-10,-20,-10,-10]],['Actuated Frame',1,1,[10,20,10,10]],['Voltaic Frame',2,2,[10,20,10,10]],['Hydraulic Frame',3,3,[5,10,5,5]]];
RA.forEach(([n,p,e,cw])=>['optics','main','arms','thruster'].forEach((L,i)=>{if(cw[i]!==null)AP.push({n:n+' ('+['Optics','Main Body','Arm','Thruster'][i]+')',t:'rarm',L,p,e,r:0,cw:cw[i],x:/Plate/.test(n)&&n!=='Primal Plate'?'Has an extra special effect — see core book p.146.':''})}));
export const APN=n=>AP.find(a=>a.n===n);
export const KITMAP:[string,string[]][]=[['raider armor chest piece',['Raider Chest Piece']],['raider armor: one leg',['Raider Leg']],['raider armor: one arm',['Raider Arm']],['raider armor for one arm',['Raider Arm']],['leather armor chest piece',['Leather Chest Piece']],['leather armor arm + leather armor leg',['Leather Arm','Leather Leg']],['tough clothing',['Tough Clothing']],['harness',['Harness']],['vault jumpsuit',['Vault Jumpsuit']],['brotherhood fatigues',['Brotherhood of Steel Fatigues']],['brotherhood hood',['Brotherhood of Steel Hood']],['field scribe’s armor',['Brotherhood Scribe’s Armor']],['scribe’s hat',['Brotherhood Scribe’s Hat']],['vault-tec security armor',['Vault-Tec Security Armor']],['security armor and helmet',['Vault-Tec Security Helmet']],['drifter outfit',['Drifter Outfit']],['casual clothing',['Casual Clothing']],['formal hat',['Formal Hat']],['formal clothing',['Formal Clothing']],['lab coat',['Lab Coat']],['mister gutsy plating',['Mister Gutsy Plating']],['standard plating',['Standard Plating']]];
export function inv(){
  const {pack,tag}=itemsFor(),out=[],cnt={};
  [...pack,...tag].forEach(it=>{const lo=it.toLowerCase();KITMAP.forEach(([k,ns])=>{if(lo.includes(k))ns.forEach(n=>{cnt[n]=(cnt[n]||0)+1;out.push({id:'kit:'+n+'#'+cnt[n],a:APN(n),kit:1})})})});
  (st.added||[]).forEach(x=>{const a=APN(x.n);if(a)out.push({id:x.id,a})});
  return out;
}
export const LOCN=()=>robot()?['Optics','Main body','Arm 1','Arm 2','Arm 3','Thruster']:['Head','Torso','Left arm','Right arm','Left leg','Right leg'];
// which location indexes an item occupies when worn at slot s
export function occ(a,s){return({frame:[],body:[1,2,3,4,5],headbody:[0,1,2,3,4,5],head:[0],torso:[1],arm:[s],leg:[s],allbody:[1,2,3,4,5],all:[0,1,2,3,4,5],optics:[0],main:[1],arms:[s],thruster:[5]})[a.L]}
export function slots(a){return a.L==='arm'?[2,3]:a.L==='leg'?[4,5]:a.L==='arms'?[2,3,4]:[null]}
export const isHat=a=>a.t==='head'&&/ Hat$/.test(a.n);
export function wearBlock(a){
  if(st.gmOK)return'';
  if(robot()){if(a.t==='plating'||a.t==='rarm')return'';if(isHat(a))return'';return'Mister Handy can’t wear human clothing or armour — only hats, plating and robot armour.'}
  if(a.t==='plating'||a.t==='rarm')return'Robot armour only fits a Mister Handy.';
  if(st.origin==='sm'&&!/Raider /.test(a.n))return'Super mutants can only wear raider armour.';
  return'';
}
export function worn(){const I=inv();return I.filter(i=>st.eq&&st.eq[i.id]!==undefined).map(i=>({...i,s:st.eq[i.id]}))}
export function equip(id,s){
  const I=inv(),it=I.find(i=>i.id===id);if(!it)return;const a=it.a,W=worn(),off=[];
  const b=wearBlock(a);if(b){flash(b);return}
  const rm=w=>{delete st.eq[w.id];off.push(w.a.n)};
  if(a.t==='pa'&&!st.gmOK&&!W.some(w=>w.a.t==='frame')){flash('Power armour pieces go on a Power Armor Frame. Wear the frame first.');return}
  if(W.some(w=>w.a.t==='frame')&&!st.gmOK&&(a.t==='piece'||a.t==='outfit')){flash('You can’t wear armour pieces or outfits inside a Power Armor Frame — only clothing underneath.');return}
  if(a.t==='frame')W.forEach(w=>{if(w.a.t==='piece'||w.a.t==='outfit')rm(w)});
  if(a.t==='pa')W.forEach(w=>{if(w.id!==id&&(w.a.t==='pa'||w.a.t==='head'&&a.L==='head')&&occ(w.a,w.s).some(x=>occ(a,s).includes(x)))rm(w)});
  if(a.t==='outfit'&&!st.gmOK&&W.some(w=>w.a.t==='piece')){flash('Outfits can’t be worn with armour pieces. Take off your armour first.');return}
  if(a.t==='piece'&&!st.gmOK&&W.some(w=>w.a.t==='outfit')){flash('You’re wearing an outfit, which can’t be combined with armour. Take it off first.');return}
  const mine=occ(a,s);
  W.forEach(w=>{if(w.id===id)return;
    if((a.t==='cloth'||a.t==='outfit')&&(w.a.t==='cloth'||w.a.t==='outfit'))rm(w);
    else if(a.t==='head'&&w.a.t==='head')rm(w);
    else if(a.t==='plating'&&w.a.t==='plating')rm(w);
    else if((a.t==='piece'&&w.a.t==='piece')||(a.t==='rarm'&&w.a.t==='rarm')){if(occ(w.a,w.s).some(i=>mine.includes(i)))rm(w)}});
  st.eq[id]=s;flash(off.length?'Took off '+off.join(', ')+' to make room.':'');
}
export let flashMsg='';function flash(m){flashMsg=m}
export function syncKit(){st.eq=st.eq||{};st.seen=st.seen||{};inv().filter(i=>i.kit&&!st.seen[i.id]).forEach(i=>{st.seen[i.id]=1;const W=worn();const a=i.a;if(wearBlock(a))return;
  const clash=W.some(w=>((a.t==='cloth'||a.t==='outfit')&&(w.a.t==='cloth'||w.a.t==='outfit'))||(a.t==='head'&&w.a.t==='head')||(a.t==='piece'&&w.a.t==='outfit')||(a.t==='outfit'&&w.a.t==='piece')||(a.t==='piece'&&w.a.t==='piece'&&occ(w.a,w.s).some(x=>occ(a,slots(a)[0]).includes(x))));
  if(!clash)st.eq[i.id]=slots(a)[0]});
  const ids=new Set(inv().map(i=>i.id));for(const k in st.eq)if(!ids.has(k))delete st.eq[k];}
export function drTable(){
  const D=d(),loc=[0,1,2,3,4,5].map(()=>({p:0,e:0,r:0}));
  const W=worn();
  if(robot()){W.filter(w=>w.a.t==='plating').forEach(w=>loc.forEach(x=>{x.p+=w.a.p;x.e+=w.a.e}));W.filter(w=>w.a.t==='rarm').forEach(w=>occ(w.a,w.s).forEach(i=>{loc[i].p+=w.a.p;loc[i].e+=w.a.e}))}
  else W.forEach(w=>{if(isHat(w.a)&&robot())return;if(w.a.t==='pa'&&paBroken(w))return;occ(w.a,w.s).forEach(i=>{const x=loc[i];x.p=Math.max(x.p,w.a.p);x.e=Math.max(x.e,w.a.e);x.r=Math.max(x.r,w.a.r)})});
  return LOCN().map((n,i)=>({n,p:loc[i].p+D.phys,e:loc[i].e+D.energy,r:D.rad==='Immune'||loc[i].r>=IMM?'Immune':loc[i].r+D.rad}));
}
export const drs=a=>`${a.t==='rarm'?'+':''}${a.p} / ${a.t==='rarm'?'+':''}${a.e} / ${a.r>=IMM?'Immune':a.r}`;
export const covers=(a,s)=>a.t==='frame'?'the frame pieces attach to':a.t==='rarm'||a.L==='arm'||a.L==='leg'||a.L==='arms'?(s!=null?LOCN()[s]:{arm:'an arm',leg:'a leg',arms:'an arm'}[a.L]||LOCN()[occ(a,null)[0]]):({body:'arms, legs, torso',headbody:'head, arms, legs, torso',head:'head',torso:'torso',allbody:'arms, legs, torso',all:'everything'})[a.L];
export function d(){
  const S=Object.fromEntries(SP.map(k=>[k,val(k)]));if(paOn())S.STR=11;const str=S.STR;
  let melee=str>=11?3:str>=9?2:str>=7?1:0; if(has('heavy'))melee++;
  let carry=robot()?150:150+str*(has('small')?5:10); carry+=25*perkRank('Strong Back');if(robot()&&st.eq)worn().forEach(w=>carry+=w.a.cw||0);if(!robot())carry+=packBonus(str);carry+=fxSum('carry');const enc=encumbrance(carry);
  const imm=st.origin==='ghoul'||st.origin==='sm'||robot();
  const hpUp=LV().filter(e=>e.hp).length;
  return{S,hp:Math.max(0,S.END+S.LCK+hpUp+perkRank('Life Giver')*S.END+fxSum('mhp')-(st.rads||0)),def:S.AGI>=9?2:1,init:enc.lvl===99?0:Math.max(0,S.PER+S.AGI-enc.lvl),enc,melee,carry,luck:S.LCK-(has('gift')?1:0),
    phys:perkRank('Toughness')+fxDR('p'),energy:perkRank('Refractor')+fxDR('e'),rad:imm?'Immune':perkRank('Rad Resistance')+fxDR('r'),poison:(st.origin==='sm'||robot())?'Immune':(hasPerk('Snakeater')?2:0)};
}
// what stops perk p being taken at level lvl (own = ranks already held)
export function perkMiss(p,lvl,own){
  const [n,ranks,r,,f,ex]=p,D=d().S,m=[];
  if(own>=ranks)return['already at max rank'];
  const need=(r.L||1)+(STEP[n]||0)*own; if(lvl<need)m.push('Level '+need);
  for(const k in r)if(k!=='L'&&D[k]<r[k])m.push(k+' '+r[k]);
  if(f==='r'&&robot())m.push('not a robot');
  if(n==='Strong Back'&&robot())m.push('not for Mister Handy');
  if(ex&&hasPerk(ex))m.push('not with '+ex);
  return m;
}
export const reqOk=(r,f,p)=>perkMiss(p,1,0);
// ---------- inventory: items, health, effects, weight ----------
// cat: chem | food | drink | tool | other ; w = weight in lbs (0 = under 1 lb)
// e: hp heal, rh rad heal, irr (CD rolled for rads), mhp max HP, dr {p,e,r}, cd (+CD all attacks), mcd (+CD melee), carry, add (addiction number), alc, cure, dur, note, robot
export const ITEMS:any[]=[];
export const it_=(cat:string,list:any[],def?:any)=>list.forEach(([n,w,e])=>ITEMS.push({n,cat,w,e:Object.assign({},def||{},e||{})}));
it_('food',[['Baked Bloatfly',0,{hp:6,dr:{r:2},note:'+2 radiation DR'}],['BlamCo Mac and Cheese',0,{hp:4,irr:1}],['Bloatfly Meat',0,{hp:2,irr:1}],['Bloodbug Meat',0,{hp:7,irr:1}],['Bloodbug Steak',0,{hp:10,mhp:3,dur:'until end of next scene'}],['Brahmin Meat',1,{hp:3,irr:1}],['Brain Fungus',0,{hp:3,irr:1}],['Canned Dog Food',0,{hp:3,irr:1}],['Carrot',0,{hp:3,irr:1}],['Cooked Softshell Meat',0,{hp:9,note:'+1 AP at the start of the next scene'}],['Corn',0,{hp:3,irr:1}],['Cram',0,{hp:5,irr:1}],['Crispy Squirrel Bits',0,{hp:6}],['Dandy Boy Apples',0,{hp:3,irr:1}],['Deathclaw Egg',0,{hp:7,irr:1}],['Deathclaw Meat',1,{hp:9,irr:1}],['Deathclaw Omelette',0,{hp:11,note:'If the next scene is combat, regain 1 HP at the start of each turn'}],['Deathclaw Steak',1,{hp:14,note:'Re-roll 1d20 on STR tests',dur:'until end of next scene'}],['Fancy Lads Snack Cakes',0,{hp:3,irr:1}],['Food Paste',0,{hp:7,note:'Re-roll 1d20 on END tests',dur:'until end of next scene'}],['Gourd',1,{hp:3,irr:1}],['Grilled Radroach',0,{hp:5}],['Grilled Radstag',1,{hp:11,carry:25,dur:'until end of next scene'}],['Gum Drops',0,{hp:3,irr:1}],['Iguana Bits',0,{hp:4,irr:1}],['Iguana on a Stick',0,{hp:6}],['Iguana Soup',1,{hp:10}],['InstaMash',0,{hp:4,irr:1}],['Institute Food Packet',0,{hp:5}],['Melon',1,{hp:3,irr:1}],['Mirelurk Cake',0,{hp:12,note:'Can breathe underwater',dur:'until end of next scene'}],['Mirelurk Egg',1,{hp:3,irr:1}],['Mirelurk Egg Omelette',0,{hp:7,note:'Add 2 AP to the group pool now'}],['Mirelurk Meat',0,{hp:6,irr:1}],['Mirelurk Queen Steak',1,{hp:14,note:'END tests 1 easier',dur:'until end of next scene'}],['Mole Rat Chunks',0,{hp:7,note:'+1 max AP in the group pool'}],['Mole Rat Meat',0,{hp:5,irr:1}],['Mongrel Dog Meat',0,{hp:4,irr:1}],['Mutant Hound Chops',0,{hp:8,rh:2}],['Mutant Hound Meat',0,{hp:5,irr:1}],['Mutfruit',0,{hp:3,irr:1}],['Mutt Chops',0,{hp:6}],['Noodle Cup',0,{hp:6}],['Perfectly Preserved Pie',0,{hp:5}],['Pork ’n’ Beans',0,{hp:4,irr:1}],['Potato Crisps',0,{hp:3,irr:1}],['Potted Meat',1,{hp:6,irr:2}],['Queen Mirelurk Meat',0,{hp:10,irr:1,note:'Re-roll 1d20 on END tests',dur:'until end of next scene'}],['Radroach Meat',0,{hp:4,irr:1}],['Radscorpion Egg',0,{hp:6,irr:1}],['Radscorpion Egg Omelette',0,{hp:9,cure:1}],['Radscorpion Meat',1,{hp:9,irr:1}],['Radscorpion Steak',1,{hp:12,dr:{e:2},dur:'until end of next scene'}],['Radstag Meat',1,{hp:8,irr:1}],['Radstag Stew',1,{hp:12,dr:{e:3},dur:'until end of next scene'}],['Razorgrain',0,{hp:3,irr:1}],['Ribeye Steak',1,{hp:10}],['Roasted Mirelurk Meat',0,{hp:8,note:'+1 AP at the start of the next scene'}],['Salisbury Steak',0,{hp:5,irr:1}],['Silt Bean',0,{hp:3,irr:1}],['Softshell Mirelurk Meat',0,{hp:6,irr:1}],['Squirrel Bits',0,{hp:4,irr:1}],['Squirrel on a Stick',0,{hp:7}],['Squirrel Stew',1,{hp:10}],['Stingwing Filet',0,{hp:11,note:'Re-roll 1d20 on PER tests',dur:'until end of next scene'}],['Stingwing Meat',0,{hp:8,irr:1}],['Sugar Bombs',0,{hp:4,irr:1,note:'+1 AP at the start of the next scene'}],['Sweet Roll',0,{hp:4,irr:1}],['Tarberry',0,{hp:3,irr:1}],['Tato',0,{hp:3,irr:1}],['Vegetable Soup',1,{hp:7,dr:{r:2},dur:'until end of next scene'}],['Yao Guai Meat',1,{hp:9,irr:1}],['Yao Guai Ribs',1,{hp:13,dr:{p:2},dur:'until end of next scene'}],['Yao Guai Roast',1,{hp:14,mcd:2,dur:'until end of next scene'}],['Yum-Yum Deviled Eggs',0,{hp:4,irr:1}]],{dur:'this scene'});
it_('drink',[['Beer',1,{alc:1}],['Blood Pack',0,{hp:3}],['Bourbon',1,{alc:1,note:'Re-roll 1d20 on END tests'}],['Brahmin Milk',0,{hp:1,rh:2}],['Dirty Wastelander',1,{alc:1,note:'STR tests 1 easier, INT tests 2 harder (in total)'}],['Dirty Water',0,{hp:2,irr:1}],['Glowing Blood Pack',0,{hp:4,dr:{r:5}}],['Irradiated Blood',0,{hp:3,irr:2}],['Melon Juice',0,{hp:3,note:'Heal 1 HP at the start of each turn'}],['Moonshine',0,{alc:1,mhp:2}],['Mutfruit Juice',0,{hp:3,note:'Re-roll 1d20 on AGI tests'}],['Nuka-Cherry',1,{hp:3,irr:1,note:'Gain 2 AP now'}],['Nuka-Cola',1,{hp:2,irr:1,note:'Gain 1 AP now'}],['Nuka-Cola Quantum',1,{hp:10,irr:1,note:'Gain 5 AP now'}],['Purified Water',0,{hp:3}],['Refreshing Beverage',1,{hp:11,rh:10,cure:1}],['Rum',1,{alc:1,note:'Re-roll 1d20 on AGI tests'}],['Tarberry Juice',0,{hp:3,note:'Gain 6 AP now'}],['Tato Juice',0,{hp:3,note:'Group AP pool can hold 1 more AP'}],['Vodka',1,{hp:2,alc:1}],['Whiskey',1,{alc:1,note:'Re-roll up to two d20s on STR tests (in total)'}],['Wine',1,{alc:1,note:'Gain 1 AP now'}]],{dur:'this scene'});
it_('chem',[['Addictol',0,{cure:1,dur:'Instant'}],['Antibiotics',0,{note:'Cures all illnesses',dur:'Instant'}],['Berry Mentats',0,{add:2,note:'INT tests 2 easier'}],['Buffjet',0,{add:1,mhp:4,note:'STR and END tests 1 easier; gain 3 AP now; extra actions cost 1 less AP',dur:'Brief'}],['Buffout',0,{add:2,mhp:3,note:'Re-roll 1d20 on STR and END tests'}],['Bufftats',0,{add:1,mhp:4,note:'STR, PER and END tests 1 easier'}],['Calmex',0,{add:1,note:'Re-roll 1d20 on PER and AGI tests; +2 CD sneak attack damage'}],['Daddy-O',0,{add:1,note:'PER and INT tests 1 easier, CHA tests 1 harder'}],['Day Tripper',0,{add:1,note:'CHA and LCK tests 1 easier, STR tests 1 harder'}],['Fury',0,{add:1,dr:{p:3},mcd:3,note:'PER tests 2 harder'}],['Grape Mentats',0,{add:2,note:'CHA tests 2 easier; re-roll 1d20 on Barter'}],['Healing Salve',0,{hp:2,dur:'Instant'}],['Jet',0,{add:2,note:'Extra actions cost 1 less AP',dur:'Brief'}],['Jet Fuel',0,{add:1,note:'Gain 1 free AP at the start of each turn'}],['Med-X',0,{add:2,dr:{p:3}}],['Mentats',0,{add:3,note:'Re-roll 1d20 on PER and INT tests'}],['Orange Mentats',0,{add:2,note:'PER tests 2 easier; Aim lets you re-roll one more d20'}],['Overdrive',0,{add:1,cd:3,note:'May re-roll up to 3 CD per damage roll'}],['Psycho',0,{add:2,cd:2,dr:{p:3}}],['Psycho Jet',0,{add:1,cd:2,dr:{p:4},note:'Gain 4 AP now',dur:'Brief'}],['Psychobuff',0,{add:1,cd:2,mhp:4,note:'STR and END tests 1 easier'}],['Psychotats',0,{add:1,cd:2,dr:{p:2},note:'PER tests 1 easier'}],['Rad-X',0,{dr:{r:6}}],['Rad-X (Diluted)',0,{dr:{r:3}}],['RadAway',0,{rh:4,dur:'Instant'}],['RadAway (Diluted)',0,{rh:2,dur:'Instant'}],['Skeeto Spit',0,{mhp:2}],['Stimpak',0,{hp:4,dur:'Instant',note:'Or treat one injury instead'}],['Stimpak (Diluted)',0,{hp:2,dur:'Instant'}],['Super Stimpak',0,{hp:8,dur:'Instant',note:'Or treat up to two injuries'}],['Ultra Jet',0,{add:3,note:'Gain 6 AP now; extra actions cost 1 less AP',dur:'Brief'}],['X-Cell',0,{add:1,note:'First extra d20 bought on every test is free'}]],{dur:'Lasting'});
it_('other',[['Robot Repair Kit',0,{hp:4,robot:1,dur:'Instant'}],['Stealth Boy',1,{note:'Invisibility (see core p.170)',dur:'this scene'}],['Stimpak Diffuser',1,{hp:4,note:'Heals everyone within Close range',dur:'Instant'}]]);
it_('tool',[['Backpack, Large',0,{pack:10}],['Backpack, Small',0,{pack:5}],['Bobby Pin',0,{note:'Lockpick tests 1 easier (min 1); breaks on a complication'}],['Deluxe Toolkit',20,{note:'Repair tests 1 easier; workbench repairs possible at +1 difficulty'}],['Doctor’s Bag',10,{note:'Medicine tests 1 easier; long-term care for 2 more patients'}],['Electronic Lockpicker',4,{note:'Lockpick tests 2 easier; ignore first complication'}],['First Aid Kit',4,{note:'First Aid heals +2 HP on a success'}],['Flashlight',2,{note:'Bright light in one zone within Medium range'}],['Geiger Counter',8,{note:'PER + Survival (diff 1) to detect radiation'}],['Holotags',0,{}],['Holotape Player',3,{}],['Lantern',3,{note:'Bright light in Close range, dim to Medium'}],['Lock Pick Set',2,{note:'Lockpick tests 1 easier; breaks after 3 complications'}],['Multi-Tool',1,{note:'Repair tests 1 easier'}],['Pack Brahmin',0,{note:'Carries heavy loads; produces milk and fertilizer'}],['Pip-Boy',0,{note:'Wrist computer (see core book)'}],['Radio',2,{}],['Signal Flare',0,{note:'Bright light in Close range for one scene; single use'}],['Torch',1,{note:'Bright light in Close range for one scene'}]]);
export const ITN=n=>ITEMS.find(x=>x.n===n);
export const ICAT:Record<string, string>={chem:'Chems',food:'Food',drink:'Drinks',other:'Other consumables',tool:'Tools & utility'};
// weights of weapons and apparel (lbs; 0 = under 1 lb)
export const WW:Record<string, number>={'.44 Pistol':4,'10mm Pistol':4,'Flare Gun':2,'Assault Rifle':13,'Combat Rifle':11,'Gauss Rifle':16,'Hunting Rifle':10,'Submachine Gun':12,'Combat Shotgun':11,'Double-Barrel Shotgun':9,'Pipe Bolt-Action':3,'Pipe Gun':2,'Pipe Revolver':4,'Railway Rifle':14,'Syringer':6,'Institute Laser':4,'Laser Musket':13,'Laser Pistol':4,'Plasma Gun':4,'Gamma Gun':3,'Fat Man':31,'Flamer':16,'Gatling Laser':19,'Heavy Incinerator':20,'Junk Jet':30,'Minigun':27,'Missile Launcher':21,'Sword':3,'Combat Knife':1,'Machete':2,'Ripper':6,'Shishkebab':3,'Switchblade':1,'Baseball Bat':3,'Aluminum Baseball Bat':2,'Board':3,'Lead Pipe':3,'Pipe Wrench':2,'Pool Cue':1,'Rolling Pin':1,'Baton':2,'Sledgehammer':12,'Super Sledge':20,'Tire Iron':2,'Walking Cane':2,'Boxing Glove':1,'Deathclaw Gauntlet':10,'Knuckles':0,'Power Fist':4,'Throwing Knives':0,'Tomahawk':0,'Javelin':4,'Baseball Grenade':1,'Frag Grenade':0,'Molotov Cocktail':1,'Nuka Grenade':1,'Plasma Grenade':0,'Pulse Grenade':0,'Bottlecap Mine':1,'Frag Mine':1};
export const AW:Record<string, number>={'Brotherhood of Steel Uniform':2,'Casual Clothing':2,'Harness':1,'Military Fatigues':3,'Road Leathers':1,'Tough Clothing':3,'Vault Jumpsuit':1,'Brotherhood of Steel Fatigues':4,'Brotherhood Scribe’s Armor':4,'Cage Armor':33,'Drifter Outfit':10,'Engineer’s Armor':2,'Formal Clothing':2,'Hazmat Suit':5,'Heavy Coat':2,'Hides':4,'Lab Coat':2,'Spike Armor':17,'Utility Coveralls':2,'Army Helmet':3,'Brotherhood of Steel Hood':0,'Brotherhood Scribe’s Hat':0,'Casual Hat':0,'Formal Hat':0,'Gas Mask':3,'Hard Hat':0,'Hood or Cowl':2,'Sack Hood':1,'Welder’s Visor':4,
'Raider Chest Piece':7,'Raider Leg':3,'Raider Arm':3,'Sturdy Raider Chest Piece':12,'Sturdy Raider Leg':7,'Sturdy Raider Arm':7,'Heavy Raider Chest Piece':17,'Heavy Raider Leg':10,'Heavy Raider Arm':10,
'Leather Chest Piece':5,'Leather Leg':2,'Leather Arm':2,'Sturdy Leather Chest Piece':10,'Sturdy Leather Leg':5,'Sturdy Leather Arm':5,'Heavy Leather Chest Piece':15,'Heavy Leather Leg':7,'Heavy Leather Arm':7,
'Metal Helmet':3,'Metal Chest Piece':6,'Metal Leg':3,'Metal Arm':3,'Sturdy Metal Helmet':8,'Sturdy Metal Chest Piece':16,'Sturdy Metal Leg':8,'Sturdy Metal Arm':8,'Heavy Metal Helmet':12,'Heavy Metal Chest Piece':23,'Heavy Metal Leg':12,'Heavy Metal Arm':12,
'Combat Helmet':4,'Combat Chest Piece':8,'Combat Leg':2,'Combat Arm':2,'Sturdy Combat Helmet':5,'Sturdy Combat Chest Piece':12,'Sturdy Combat Leg':5,'Sturdy Combat Arm':5,'Heavy Combat Helmet':7,'Heavy Combat Chest Piece':16,'Heavy Combat Leg':7,'Heavy Combat Arm':7,
'Synth Helmet':3,'Synth Chest Piece':7,'Synth Leg':3,'Synth Arm':3,'Sturdy Synth Helmet':7,'Sturdy Synth Chest Piece':12,'Sturdy Synth Leg':7,'Sturdy Synth Arm':7,'Heavy Synth Helmet':10,'Heavy Synth Chest Piece':17,'Heavy Synth Leg':10,'Heavy Synth Arm':10,
'Vault-Tec Security Helmet':2,'Vault-Tec Security Armor':8};
// kit lines -> inventory items
export const KIT_SKIP=/armor|armour|clothing|lab coat|jumpsuit|fatigues|\bhood\b|\bhat\b|outfit|harness|plating|^arm:|pistol|rifle|\bgun\b|knife|machete|\bbat\b|pipe|wrench|cue|rolling pin|baton|tire iron|knuckles|switchblade|^board$|molotov|grenade|throwing|tomahawk|rounds|fusion cell|flamer fuel|caps$|trinket|^\d+ \+ \d+ cd shots/i;
export function itemRe(n){const b=n.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g,'\\$&');return new RegExp('(^|[^a-z])'+b+'(s|es)?([^a-z]|$)','i')}
export function invKit(){
  const {pack,tag}=itemsFor(),out={};
  const add=(n,q,un)=>{out[n]=out[n]||{q:0,un:false};out[n].q+=q;if(un)out[n].un=true};
  [...pack,...tag].forEach(line=>{if(/^Wares:/.test(line)){add('custom:'+line,1,false);return}line.split(/, | \+ (?![0-9]+ CD)/).forEach(part=>{
    const p=part.trim();if(!p)return;
    const m=ITEMS.filter(x=>itemRe(x.n).test(p)).sort((a,b)=>b.n.length-a.n.length)[0];
    if(m){const a=/(\d+) \+ (\d+) CD/.test(p)?amtOf(line):{n:+((p.match(/(\d+)/)||[])[1]||1),unrolled:false};add(m.n,a.n,a.unrolled);return}
    if(KIT_SKIP.test(p))return;
    if(/^(\d+) caps$/.test(p)||/^personal trinket$/i.test(p)||/^2d20 extra caps$/.test(p))return;
    add('custom:'+p,1,false)})});
  return out;
}
export function useItem(id){const i=invList().find(x=>x.id===id),q=i&&i.q;useItemBase(id);const j=invList().find(x=>x.id===id);if(i&&i.it&&j&&j.q<q){const m=needAfterUse(i.it);if(m)invMsg=(invMsg?invMsg+' ':'')+m+'.'}};
export function invList(){
  const K=invKit(),L=[];
  Object.entries(K).forEach(([n,v]:[string,any])=>{const id='kit:'+n;const custom=n.startsWith('custom:');L.push({id,n:custom?n.slice(7):n,it:custom?null:ITN(n),base:v.q,un:v.un,kit:1})});
  (st.invAdd||[]).forEach(x=>L.push({id:x.id,n:x.n,it:ITN(x.n)||null,base:x.q,w:x.w,note:x.note,noirr:x.noirr}));
  return L.map(i=>({...i,q:Math.max(0,i.base+((st.invAdj||{})[i.id]||0))}));
}
export const iw=i=>i.it?i.it.w:(+i.w||0);
export function weightInfo(){
  let items=0,weap=0,app=0,stash=0;const seen=new Set(),S=st.stash||{},pa=paOn();
  invList().forEach(i=>{if(S[i.id])stash+=iw(i)*i.q;else items+=iw(i)*i.q});
  winv().forEach(i=>{if(RW[i.n]||i.n==='Unarmed Strike')return;if(S[i.id]&&!(st.weq||{})[i.id]){stash+=WW[i.n]||0;return}const sk=W[i.n][0];if(['Throwing','Explosives'].includes(sk)){if(seen.has(i.n))return;seen.add(i.n);weap+=(WW[i.n]||0)*ammoCount(i.n)}else weap+=WW[i.n]||0});
  inv().forEach(i=>{const w=AW[i.a.n]||0,on=st.eq&&st.eq[i.id]!==undefined;if(pa&&on&&/^(pa|frame)$/.test(i.a.t))return;if(S[i.id]&&!on){stash+=w;return}app+=w});
  return{items,weap,app,stash,total:items+weap+app};
}
// active effects (fx) from consumables
export const FX=()=>st.fx||[];
export const fxSum=k=>FX().reduce((a,f)=>a+(f[k]||0),0);
export const fxDR=k=>FX().reduce((a,f)=>a+((f.dr||{})[k]||0),0);
export const packBonus=str=>{const b=invList().filter(i=>i.it&&i.it.e.pack&&i.q>0&&(st.tooleq||{})[i.id]!==false).map(i=>i.it.e.pack);return b.length?Math.max(...b)*str:0};
export function encumbrance(carry){
  const w=weightInfo().total,over=w-carry;
  if(over<=0)return{lvl:0,w,over:0,txt:''};
  if(w>=carry*2)return{lvl:99,w,over,txt:'Carrying twice your carry weight: you can’t move, automatically fail STR and AGI tests, and Initiative is 0.'};
  const lvl=1+Math.floor(over/50);
  return{lvl,w,over,txt:`Over-encumbered: STR and AGI tests +${lvl} difficulty, no Sprint, Initiative −${lvl}.`};
}
export function maxHPof(D){return D.hp}
export function luckCur(){const m=d().luck;return Math.max(0,Math.min(m,st.luckCur==null?m:st.luckCur))}
export function curHP(){const D=d();const m=D.hp;return Math.max(0,Math.min(m,st.hpCur==null?m:st.hpCur))}
export function setHP(v){const m=d().hp;st.hpCur=Math.max(0,Math.min(m,v))}
export function capsNow(){const {pack,tag}=itemsFor();const c=[...pack,...tag].reduce((a,s)=>{const m=s.match(/^(\d+) caps$/);if(m)a+= +m[1];if(s==='2d20 extra caps'&&st.rolls[s]!==undefined)a+=st.rolls[s];return a},0);return Math.max(0,c+(st.capsAdj||0))}
export let invMsg='';
export function useItemBase(id){
  const i=invList().find(x=>x.id===id);if(!i||!i.it||i.q<1)return;const e=i.it.e,msgs=[],n=i.it.n;
  if(robot()&&!e.robot){invMsg='Robots can’t use food, drink or chems.';return}
  if(!robot()&&e.robot){invMsg='Robot repair kits only work on robots (or Power Armor).';return}
  const before=curHP();
  // apply lasting effects first (max HP raises current too)
  const keep=(e.mhp||e.dr||e.cd||e.mcd||e.carry||e.note)&&e.dur!=='Instant';
  if(keep){const old=FX().find(f=>f.n===n);if(old)endFx(old.id,true);
    st.fx=FX().concat([{id:'fx'+Date.now(),n,dur:e.dur||'',mhp:e.mhp||0,dr:e.dr||null,cd:e.cd||0,mcd:e.mcd||0,carry:e.carry||0,note:e.note||''}]);
    if(e.mhp){st.hpCur=before+e.mhp;msgs.push('+'+e.mhp+' max HP')}
    if(e.dr)Object.entries(e.dr).forEach(([k,v])=>msgs.push('+'+v+' '+{p:'physical',e:'energy',r:'radiation'}[k]+' DR'));if(e.cd)msgs.push('+'+e.cd+' CD to all attacks');if(e.mcd)msgs.push('+'+e.mcd+' CD to melee');if(e.carry)msgs.push('+'+e.carry+' lb carry weight');if(e.note&&!e.mhp&&!e.dr&&!e.cd&&!e.mcd&&!e.carry)msgs.push(e.note)}
  let heal=e.hp||0;if(e.alc&&hasPerk('Party Boy / Party Girl'))heal+=2;
  if(heal){const c=curHP();setHP(c+heal);const g=curHP()-c;msgs.push(g?'healed '+g+' HP':'HP already full')}
  if(e.rh){const r=st.rads||0;st.rads=Math.max(0,r-e.rh);msgs.push('removed '+(r-st.rads)+' radiation')}
  if(e.irr&&i.noirr)msgs.push('not irradiated (preserved)');
  if(e.irr&&!i.noirr){const imm=st.origin==='ghoul'||st.origin==='sm';let fx=0;for(let k=0;k<e.irr;k++){const r=1+Math.floor(Math.random()*6);if(r>=5)fx++}
    if(fx&&!imm&&!(hasPerk('Lead Belly')&&perkRank('Lead Belly')>1)){st.rads=(st.rads||0)+fx;msgs.push('irradiated: took '+fx+' radiation (rolled '+e.irr+' CD)')}else msgs.push(imm&&fx?'irradiated, but you’re immune':'irradiated: rolled '+e.irr+' CD, no radiation')}
  if(e.cure){st.addict=[];msgs.push('cured all addictions')}
  const addN=e.alc?2:e.add;
  if(addN&&!(e.alc&&hasPerk('Party Boy / Party Girl'))){
    const key=e.alc?'Alcohol':n;st.doses=st.doses||{};st.doses[key]=(st.doses[key]||0)+1;
    const res=perkRank('Chem Resistant');const dice=Math.max(0,st.doses[key]-(e.alc?0:res));
    let fx=0;for(let k=0;k<dice;k++){if(1+Math.floor(Math.random()*6)>=5)fx++}
    if(!e.alc&&res>=2)msgs.push('Chem Resistant: no addiction roll');
    else if(fx>=addN){st.addict=[...new Set([...(st.addict||[]),key])];msgs.push('ADDICTED to '+key+' (rolled '+dice+' CD, '+fx+' Effects)')}
    else msgs.push('addiction roll '+dice+' CD: '+fx+' Effect'+(fx===1?'':'s')+' (needs '+addN+')')}
  if(e.note&&!keep)msgs.push(e.note);
  st.invAdj=st.invAdj||{};st.invAdj[id]=(st.invAdj[id]||0)-1;
  invMsg=n+': '+(msgs.join('; ')||'used')+'.';
}
export function endFx(fid,silent?){const f=FX().find(x=>x.id===fid);if(!f)return;st.fx=FX().filter(x=>x.id!==fid);if(f.mhp){const m=d().hp;if(st.hpCur!=null&&st.hpCur>m)st.hpCur=m}if(!silent)invMsg=f.n+' wore off.'}
// ---------- GM tools: roll tables ----------
// entry: [from, to, text, give?]  give = {t:type,...} used by "Add to my character"
export const T2=(list)=>list.map((x,i)=>Array.isArray(x)?x:[i+2,i+2,x]);
export const AMMO_TBL=T2(['2mm EC (6+3 CD)','2mm EC (6+3 CD)','2mm EC (6+3 CD)','Plasma Cartridge (10+5 CD)','Missile (2+1 CD)*','Fusion Core (1)**','5mm (12+6 CD ×10)','5mm (12+6 CD ×10)','.50 ammo (4+2 CD)','.50 ammo (4+2 CD)','Syringer Ammo (4+2 CD)','Syringer Ammo (4+2 CD)','Gamma Round (4+2 CD)','Flamer Fuel (12+6 CD)','Flamer Fuel (12+6 CD)','.45 Rounds (9+4 CD)','.45 Rounds (9+4 CD)','10mm (8+4 CD)','10mm (8+4 CD)','.38 Ammo (10+5 CD)','.38 Ammo (10+5 CD)','Flare (2+1 CD)','.308 ammo (6+3 CD)','Shotgun Shells (6+3 CD)','Shotgun Shells (6+3 CD)','Fusion Cell (14+7 CD)','Fusion Cell (14+7 CD)','Railway Spike (6+3 CD)','Railway Spike (6+3 CD)','.44 Magnum (4+2 CD)','.44 Magnum (4+2 CD)','5.56mm (8+4 CD)','5.56mm (8+4 CD)','Missile (2+1 CD)*','Fusion Core (1)**','Plasma Cartridge (10+5 CD)','Mini-Nuke (1+1 CD)**','Mini-Nuke (1+1 CD)**','Mini-Nuke (1+1 CD)**']);
export const AMMO_NAME:Record<string, string>={'2mm EC':'2mm EC','Plasma Cartridge':'Plasma Cartridge','Missile':'Missile','Fusion Core':'Fusion Core','5mm':'5mm','.50 ammo':'.50','Syringer Ammo':'Syringer Ammo','Gamma Round':'Gamma Round','Flamer Fuel':'Flamer Fuel','.45 Rounds':'.45','10mm':'10mm','.38 Ammo':'.38','Flare':'Flare','.308 ammo':'.308','Shotgun Shells':'Shotgun Shell','Fusion Cell':'Fusion Cell','Railway Spike':'Railway Spike','.44 Magnum':'.44 Magnum','5.56mm':'5.56mm','Mini-Nuke':'Mini-Nuke'};
export const STD_AMMO:Record<string, string>={};AMMO_TBL.forEach(([,,s])=>{const m=s.match(/^(.*?) \((.*?)\)/);const n=AMMO_NAME[m[1]];if(n&&!STD_AMMO[n])STD_AMMO[n]=m[2].replace(/\*+/,'')});
export const GMT:any[]=[
// ---- LOOT
{c:'loot',id:'ammo',n:'Ammunition',d:'2d20',p:200,how:'Roll once for each ammunition item found. * Scavenger perk: only +1 CD per rank on missiles. ** Scavenger gives no extra fusion cores or mini-nukes.',rows:AMMO_TBL,give:'ammo'},
{c:'loot',id:'armor',n:'Armour',d:'2d20',p:201,err:'armortbl',how:'Armour entries also roll a hit location to pick the piece (re-rolling head for raider and leather, which have no helmet). Power Armor frames come without a fusion core.',rows:T2(['X-01 Power Armor Piece','X-01 Power Armor Piece','X-01 Power Armor Piece','Power Armor Frame','Power Armor Frame','T-60 Power Armor Piece','T-60 Power Armor Piece','Heavy Dog Armor','Heavy Dog Armor','Sturdy Combat Armor','Heavy Metal Armor','Raider Power Armor Piece','Medium Dog Armor','Sturdy Metal Armor','Heavy Raider Armor','Vault-Tec Armor','Sturdy Raider Armor','Leather Armor','Sturdy Raider Armor','Raider Armor','Sturdy Raider Armor','Metal Armor','Light Dog Armor','Sturdy Leather Armor','Combat Armor','T-45 Power Armor Piece','Heavy Leather Armor','Synth Armor','T-51 Power Armor Piece','Heavy Combat Armor','Heavy Combat Armor','Sturdy Synth Armor','Sturdy Synth Armor','Sturdy Raider Armor','Power Armor Frame','Power Armor Frame','Heavy Synth Armor','Heavy Synth Armor','Heavy Synth Armor']),give:'armor'},
{c:'loot',id:'cloth',n:'Clothing',d:'2d20',p:201,rows:T2(['Brotherhood of Steel Fatigues','Welder’s Visor','Brotherhood Scribe’s Hat','Brotherhood of Steel Hood','Brotherhood Scribe’s Armor','Brotherhood of Steel Uniform','Hard Hat','Army Helmet','Lab Coat','Lab Coat','Engineer’s Armor','Engineer’s Armor','Road Leathers','Road Leathers','Casual Clothing','Casual Clothing','Hides','Hides','Harness','Harness','Sack Hood','Sack Hood','Military Fatigues','Military Fatigues','Tough Clothing','Tough Clothing','Heavy Coat','Heavy Coat','Utility Coveralls','Utility Coveralls','Casual Hat','Hood or Cowl','Vault Jumpsuit','Formal Clothing','Formal Clothing','Formal Hat','Gas Mask','Cage Armor','Hazmat Suit']),give:'apparel'},
{c:'loot',id:'food',n:'Food',d:'2d20',p:202,err:'food',how:'Preserved and non-irradiated versions aren’t irradiated.',rows:T2(['Tarberry','Perfectly Preserved Pie','Melon (non-irradiated)','Carrot (non-irradiated)','Institute Food Packet','Sugar Bombs (preserved)','Mutfruit (non-irradiated)','Fancy Lads Snack Cakes (preserved)','Sweet Roll','Razorgrain','Iguana Bits','Cram','Squirrel Bits','BlamCo Mac and Cheese','Sugar Bombs','Potted Meat','Pork ’n’ Beans','InstaMash','Dandy Boy Apples','Canned Dog Food','Fancy Lads Snack Cakes','Gum Drops','Mutfruit','Potato Crisps','Salisbury Steak','Yum-Yum Deviled Eggs','Brain Fungus','Corn','Gourd','Melon','Silt Bean','Tato','InstaMash (preserved)','Salisbury Steak (preserved)','Food Paste','Noodle Cup','Corn (non-irradiated)','BlamCo Mac and Cheese (preserved)','Tarberry']),give:'item'},
{c:'loot',id:'forage',n:'Foraging',d:'d20',p:202,how:'An hour of foraging plus a PER + Survival test (difficulty 1) finds 1 item, +1 per AP spent. Roll once per item.',rows:[[1,1,'Brain Fungus'],[2,2,'Glowing Fungus'],[3,4,'Carrot'],[5,6,'Corn'],[7,8,'Gourd'],[9,10,'Melon'],[11,12,'Mutfruit'],[13,14,'Razorgrain'],[15,16,'Silt Bean'],[17,18,'Tato'],[19,19,'Hubflower'],[20,20,'Bloodleaf']],give:'item',err:'forage'},
{c:'loot',id:'bev',n:'Beverages',d:'2d20',p:203,err:'bev',rows:T2(['Wine','Wine','Whiskey','Whiskey','Nuka-Cherry','Nuka-Cherry','Nuka-Cherry','Nuka-Cola','Nuka-Cola','Nuka-Cola','Bourbon','Bourbon','Bourbon','Blood Pack','Beer','Beer','Beer','Dirty Water','Dirty Water','Dirty Water','Dirty Water','Dirty Water','Purified Water','Purified Water','Purified Water','Blood Pack','Brahmin Milk','Brahmin Milk','Brahmin Milk','Rum','Rum','Rum','Moonshine','Moonshine','Moonshine','Vodka','Vodka','Wine','Wine']),give:'item'},
{c:'loot',id:'nuka',n:'Nuka-Cola machine',d:'d20',p:203,how:'Roll twice when a Nuka-Cola machine is found.',twice:1,rows:[[1,8,'Empty'],[9,12,'1+2 CD glass bottles (junk; scavenge for 2 common materials each)'],[13,15,'1 Nuka-Cola'],[16,17,'2 Nuka-Cola'],[18,18,'1 Nuka-Cola, 1 Nuka-Cherry'],[19,19,'2 Nuka-Cola, 1 Nuka-Cherry'],[20,20,'1 Nuka-Cola Quantum']],give:'item'},
{c:'loot',id:'chem',n:'Chems',d:'2d20',p:204,rows:T2(['Super Stimpak','Calmex','Day Tripper','Addictol','Stimpak','Stimpak','RadAway','RadAway','Psycho','Psycho','Med-X','Med-X','Daddy-O','Daddy-O','Rad-X (Diluted)','Rad-X (Diluted)','Healing Salve','Healing Salve','Dirty Water','Dirty Water','Dirty Water','Stimpak (Diluted)','Stimpak (Diluted)','RadAway (Diluted)','RadAway (Diluted)','Buffout','Buffout','Jet','Jet','Mentats','Mentats','Rad-X','Rad-X','Stimpak','Stimpak','Antibiotics','Overdrive','Fury','X-Cell']),give:'item'},
{c:'loot',id:'ranged',n:'Ranged weapons',d:'2d20',p:204,how:'Found with a standard quantity of their ammo (from the Ammunition table). Rolls of 10 and 19 are blank in the printed table; this tool fills them with the three weapons the errata added (see the i).',err:'ranged',rows:T2(['Fat Man','Fat Man','Missile Launcher','Missile Launcher','Railway Rifle','Junk Jet','Flamer','Plasma Pistol',[10,10,'Errata-added weapon: Laser Rifle, Auto Pipe Rifle or Combat Rifle (rolls a d3)'],'Institute Laser Rifle (Long Barrel, Standard Stock)','Syringer','Hunting Rifle','Assault Rifle','Laser Musket','Submachine Gun','10mm Pistol','Pipe Bolt Action',[19,19,'Errata-added weapon: Laser Rifle, Auto Pipe Rifle or Combat Rifle (rolls a d3)'],'Pipe Rifle (Long Barrel, Standard Stock)','Pipe Gun','Auto Pipe Gun (Automatic Receiver)','Pipe Revolver','Pipe Bolt Action Rifle (Long Barrel, Standard Stock)','10mm Auto Pistol (Automatic Receiver)','Double-Barreled Shotgun','.44 Pistol','Combat Rifle','Scoped Hunting Rifle (Long Barrel, Short Scope)','Combat Shotgun','Institute Laser Pistol','Laser Pistol','Minigun','Plasma Rifle (Long Barrel, Standard Stock)','Gatling Laser','Gauss Rifle','Heavy Incinerator','Heavy Incinerator','Gamma Gun','Gamma Gun']).map((r,i)=>Array.isArray(r[2])?r[2]:r),give:'weapon'},
{c:'loot',id:'melee',n:'Melee weapons',d:'2d20',p:205,rows:T2(['Deathclaw Gauntlet','Shishkebab','Shishkebab','Sledgehammer','Sledgehammer','Ripper','Ripper','Boxing Glove','Boxing Glove','Baton','Baton','Machete','Machete','Walking Cane','Walking Cane','Pool Cue','Pool Cue','Switchblade','Switchblade','Board','Board','Lead Pipe','Lead Pipe','Rolling Pin','Rolling Pin','Pipe Wrench','Pipe Wrench','Knuckles','Knuckles','Tire Iron','Tire Iron','Sword','Sword','Aluminum Baseball Bat','Aluminum Baseball Bat','Power Fist','Power Fist','Super Sledge','Super Sledge']),give:'weapon'},
{c:'loot',id:'thrown',n:'Thrown & explosive weapons',d:'2d20',p:206,rows:T2(['1 Nuka Grenade','1 Pulse Mine','1 Pulse Mine','1 Plasma Mine','1 Plasma Mine','1 Bottlecap Mine','1 Bottlecap Mine','1 Bottlecap Mine','2+1 CD Frag Grenades','2+1 CD Frag Grenades','2+1 CD Frag Grenades','2+1 CD Molotov Cocktails','2+1 CD Molotov Cocktails','2+1 CD Javelins','2+1 CD Javelins','2+1 CD Javelins','2+1 CD Javelins','2+1 CD Javelins','4+2 CD Throwing Knives','4+2 CD Throwing Knives','4+2 CD Throwing Knives','2+1 CD Baseball Grenades','2+1 CD Baseball Grenades','2+1 CD Baseball Grenades','2+1 CD Baseball Grenades','2+1 CD Baseball Grenades','2+1 CD Molotov Cocktails','2+1 CD Molotov Cocktails','2+1 CD Tomahawks','2+1 CD Tomahawks','2+1 CD Tomahawks','1 Frag Mine','1 Frag Mine','1 Frag Mine','1 Plasma Grenade','1 Plasma Grenade','1 Pulse Grenade','1 Pulse Grenade','1 Nuke Mine']),give:'thrown'},
{c:'loot',id:'odd',n:'Oddities & valuables',d:'3d20',p:207,how:'Uses 3d20, not 2d20. Containers hold an item from a category the GM picks; locked ones need PER + Lockpick (difficulty = rarity) and hold two. Keys open locks of their rarity or lower.',rows:((a)=>a.map((x,i)=>[i+3,i+3,x]))(['Regeneration Field','Regeneration Field','Pre-War Money worth 5d20 caps','Pre-War Money worth 5d20 caps','5d20 Caps','5d20 Caps','5d20 Caps','Stealth Field','Recon Sensors','Diagnosis Mod','Geiger Counter','Doctor’s Bag','Magazine (roll on Publications)','Pre-War Money worth 4d20 caps','4d20 Caps','Container','Hazard Detection Mod','Radio','Lock Pick Set','Holotape Player','Backpack, Large','Pre-War Money worth 3d20 caps','3d20 Caps','Integral Boiler Mod','1+2 CD Signal Flares','Pre-War Money worth 2d20 caps','2d20 Caps','2+1 CD Bobby Pins','1d20 Caps','Pre-War Money worth 1d20 caps','4+2 CD Bobby Pins','Backpack, Small','Torch','Note or Holotape','6+3 CD Bobby Pins','Robot Repair Kit','First Aid Kit','Lantern','Multi-Tool','Hacking Module','Lockpick Module','Container, Locked','8+4 CD Bobby Pins','Stealth Boy','Deluxe Toolkit','Flashlight','Behavioral Analysis Mod','Radiation Coils','Sensor Array','Key','Key','Key','10+5 CD Bobby Pins','10+5 CD Bobby Pins','10+5 CD Bobby Pins','Stimpak Diffuser','Stimpak Diffuser','Tesla Coils']),give:'item'},
{c:'loot',id:'junk',n:'Junk quantity',d:'2d20',p:208,how:'Roll 2d20 for how many junk items are found (2 lb and 2 caps each). Spend 1 Luck Point to add your LCK. Salvage: INT + Repair (difficulty 0), 1 CD per item; each point is 1 common material, Scrapper adds uncommon and rare materials.',rows:[[2,40,'That many junk items']],give:'junk'},
{c:'loot',id:'pub',n:'Books & magazines',d:'d20',p:172,how:'Reading one grants a one-use perk (core p.172–182); Comprehension lets you use it again. Each issue table is in the book.',rows:['¡La Fantoma!','Astoundingly Awesome Tales','Backwoodsman','Boxing Times','Duck and Cover!','Fixin’ Things','Future Weapons Today','Grognak the Barbarian','Guns and Bullets','Live & Love','Massachusetts Surgical Journal','Meeting People','Programmer’s Digest','Tales of a Junktown Jerky Vendor','Tesla Science Magazine','True Police Stories','Tumblers Today','Unstoppables','U.S. Covert Operations Manual','Wasteland Survival Guide'].map((x,i)=>[i+1,i+1,x]),give:'mag'},
// ---- ENCOUNTERS
{c:'enc',id:'cw',n:'Commonwealth encounters',d:'d20',p:308,how:'Roll when the party rests or travels.',rows:[[1,2,'Raiders have taken over some shanty huts and shout demands at the party.'],[3,4,'A wandering merchant is fleeing bloatflies. Saving them earns a small discount or a single item.'],[5,6,'A roving Eyebot drifts past, playing adverts and possible mission leads.'],[7,8,'Hungry feral dogs attack.'],[9,10,'A Yao Guai ambushes the party for straying into its territory.'],[11,12,'A pack of feral ghouls charges, a glowing one at its centre.'],[13,14,'A Brotherhood Vertibird buzzes overhead, reacting to the party’s reputation with the Brotherhood.'],[15,16,'A super mutant behemoth guards the party’s current location.'],[17,18,'A mirelurk queen and her brood defend a spawning pool.'],[19,19,'A deathclaw stands over another it has just killed.'],[20,20,'Roll on Weird Wasteland encounters.',{t:'goto',to:'weird'}]]},
{c:'enc',id:'weird',n:'Weird Wasteland encounters',d:'d20',p:308,rows:[[1,3,'Mister Gutsy robots on a mock training exercise try to recruit the party as friendly or enemy soldiers.'],[4,7,'Followers of the Pillars of the Community cult try to win converts.'],[8,10,'Fans of pre-War pop culture are organising a “convention” across groups.'],[11,14,'Super mutants puzzle over advanced tech (a plane, a robot, a tank) trying to get it working.'],[15,17,'Settlers running makeshift rickshaw “taxis” offer rides for caps.'],[18,20,'A dweller from an unknown vault asks for parts to fix their vault.']]},
{c:'enc',id:'room',n:'Vault room encounters',d:'d20',p:257,err:'room',how:'Roll for each large room or cluster of small rooms; when sheltering in an unsecured vault, roll every 2–4 days. (First printings say 2d20; the errata corrected it to 1d20.)',rows:[[1,1,'Disaster! Cave-in, purge or lethal countermeasures threaten the whole vault. Escape!'],[2,3,'Faction scouts: 7–12 humans on a faction mission. Roll d20: 1–5 friendly, 16–20 hostile, else neutral or unknown.'],[4,5,'Mutant gang: 2–4 mutants attack at once. Roll d20: on 1–4 at least one is a super mutant.'],[6,7,'Bots: security robots patrolling to kill or capture intruders.'],[8,10,'No encounter. The area is empty.'],[11,13,'The dead: signs of a fight between humans and something big. A test finds days of clean water and food equal to successes.'],[14,15,'Mole rats: three times the party’s number.'],[16,17,'Bugs! Giant radscorpions, ants or mirelurks equal to the party’s number.'],[18,19,'Ghoul pack: 2–4 feral ghouls. Roll d20: on 1–4 it includes a roamer or reaver.'],[20,20,'Conflict! Roll twice; both results are locked in combat with each other, ignoring the party.']]},
{c:'enc',id:'wacky',n:'Weird vault themes',d:'d20',p:257,err:'room',how:'Limit to one per vault.',rows:[[1,4,'Rampant AI: a reawakened computer or robot imprints on the party to finish its mission, by any means.'],[5,8,'Forgotten tinkers: a tribe of young inventors fills the vault with Rube Goldberg contraptions.'],[9,12,'On the record: empty but spotless, music playing in a bar, footsteps always one room away.'],[13,16,'Experiment continued: a supersoldier vault whose robot Overseer is thrilled to have new subjects.'],[17,20,'Mars station: a Mars-mission test vault with altered gravity and VR “outdoors”; descendants may remain.']]},
// ---- COMBAT
{c:'combat',id:'hit',n:'Hit location',d:'d20',p:28,rows:[[1,2,'Head'],[3,8,'Torso'],[9,11,'Left arm'],[12,14,'Right arm'],[15,17,'Left leg'],[18,20,'Right leg']]},
{c:'combat',id:'hitquad',n:'Hit location (quadruped)',d:'d20',p:28,err:'hitloc',rows:[[1,2,'Head'],[3,8,'Torso'],[9,11,'Left front leg'],[12,14,'Right front leg'],[15,17,'Left hind leg'],[18,20,'Right hind leg']]},
{c:'combat',id:'hitfly',n:'Hit location (flying insect)',d:'d20',p:28,err:'hitloc',how:'Wings count as legs.',rows:[[1,2,'Head'],[3,8,'Torso'],[9,11,'Left wing'],[12,14,'Right wing'],[15,20,'Legs']]},
{c:'combat',id:'hithandy',n:'Hit location (Mister Handy)',d:'d20',p:56,rows:[[1,2,'Optics'],[3,8,'Main body'],[9,11,'Arm 1'],[12,14,'Arm 2'],[15,17,'Arm 3'],[18,20,'Thruster']]},
{c:'combat',id:'cd',n:'Combat Dice',d:'CD',p:25,how:'Set how many dice to roll. Each 5 or 6 is an Effect.',rows:[[1,1,'1 damage'],[2,2,'2 damage'],[3,4,'0 damage'],[5,6,'1 damage + Effect']]},
{c:'combat',id:'range',n:'Range difficulty',d:'',p:28,how:'Reference: extra difficulty for shooting outside a weapon’s ideal range.',ref:[['Target at','Close','Medium','Long','Extreme'],['Close (same zone)','0','+1','+2','+3'],['Medium (next zone)','+1','0','+1','+2'],['Long (2 zones)','+2','+1','0','+1'],['Extreme (3+ zones)','+3','+2','+1','0']]},
// ---- SURVIVAL
{c:'surv',id:'disease',n:'Diseases',d:'d20',p:193,how:'At the end of a scene with risky events (bites, dirty water, raw meat, toxic fumes, contagious company, sleeping rough), test END + Survival at difficulty = number of events (max 5). On a failure, roll here. Symptoms start the next day and cause 1 Fatigue until cured. Duration is in days.',rows:[[1,1,'Blood Worms: attacks against you deal +2 CD. (1)'],[2,2,'Bone Worms: hits to your arms or legs deal +4 CD. (1)'],[3,3,'Buzz Brain: INT tests +1 difficulty. (4)'],[4,4,'Dysentery: thirst track steps take half as long. (1)'],[5,5,'Fever Claw: your ranged attacks deal 2 CD less (min 1). (1)'],[6,6,'Flop Limb: STR tests +1 difficulty. (4)'],[7,7,'Glowing Pustules: when you’re injured, everyone in Reach takes 1 CD radiation. (1)'],[8,8,'Heat Flashes: END tests +1 difficulty. (3)'],[9,9,'Jelly Fingers: ranged attacks cost 1 AP. (1)'],[10,10,'Lock Joint: melee attacks cost 1 AP. (1)'],[11,11,'Needle Spine: −10 carry weight. (1)'],[12,12,'Parasites: hunger track steps take half as long. (1)'],[13,13,'Rad Worms: +2 to any radiation damage you take. (1)'],[14,14,'Shell Shock: each injury you take costs the group 1 AP. (3)'],[15,15,'Sludge Lung: gain 1 Fatigue; the group can only save AP while it holds 3 or fewer. (4)'],[16,16,'Snot Ear: PER tests +1 difficulty. (1)'],[17,17,'Swamp Gas: CHA tests +1 difficulty. (1)'],[18,18,'Swamp Itch: AGI tests +1 difficulty. (1)'],[19,19,'The Whoopsies: Effects cost twice as many Luck Points. (1)'],[20,20,'Weeping Sores: physical damage hits you again for +1 at the start of your next turn, ignoring DR. (3)']],give:'disease'},
// ---- CHARACTERS
{c:'chars',id:'trinket',n:'Personal trinkets',d:'d20',p:82,how:'Once per quest, a quiet moment with it restores 1 Luck Point.',rows:null,give:'trinket'}];
GMT.find(t=>t.id==='trinket').rows=TRINK.map((x,i)=>[i+1,i+1,x]);
GMT.find(t=>t.id==='ranged').rows=GMT.find(t=>t.id==='ranged').rows.map(r=>r.length===3&&Array.isArray(r[2])?r[2]:r);
export const GMC:[string, string][]=[['camp','Campaign'],['loot','Loot'],['enc','Encounters'],['combat','Combat'],['surv','Survival'],['chars','Characters']];
export const rollD=s=>{let m=String(s).match(/^(\d*)d(\d+)$/);let t=0;for(let i=0;i<(+m[1]||1);i++)t+=1+Math.floor(Math.random()*+m[2]);return t};
export const rCDn=n=>{let t=0,e=0;for(let i=0;i<n;i++){const r=1+Math.floor(Math.random()*6);t+=[1,2,0,0,1,1][r-1];if(r>=5)e++}return{t,e}};
// resolve "N+M CD", "NdX" in an entry
export function resolveQty(s){
  let note=[];let out=s.replace(/(\d+)\+(\d+) CD/g,(m,a,b)=>{const r=rCDn(+b).t;note.push(m+' → '+(+a+r));return String(+a+r)});
  out=out.replace(/\b(\d+)d20\b/g,(m)=>{const r=rollD(m);note.push(m+' → '+r);return String(r)});
  return{out,note};
}
export function gmRoll(t){
  if(t.id==='cd'){const n=Math.max(1,Math.min(30,+(st.gmCD||4)));const dice=[];let tot=0,eff=0;for(let i=0;i<n;i++){const r=1+Math.floor(Math.random()*6);dice.push(r);tot+=[1,2,0,0,1,1][r-1];if(r>=5)eff++}return{roll:dice.join(', '),txt:tot+' damage, '+eff+' Effect'+(eff===1?'':'s'),rows:[]}}
  if(t.id==='junk'){const r=rollD('2d20');return{roll:r,txt:r+' junk items ('+(r*2)+' lb, worth '+(r*2)+' caps)',rows:[0],qty:r}}
  const reps=t.twice?2:1,res=[];
  for(let k=0;k<reps;k++){
    let r,row,guard=0;
    do{r=rollD(t.d);row=t.rows.findIndex(x=>r>=x[0]&&r<=x[1]);guard++}while(t.reroll&&t.reroll.includes(r)&&guard<20);
    res.push({r,row});
  }
  return{roll:res.map(x=>x.r).join(' & '),rows:res.map(x=>x.row)};
}
// ---- give to character
export const WEAP_MAP:Record<string, any>={'Laser Rifle':['Laser Pistol',{Stock:'Standard Stock'}],'Auto Pipe Rifle':['Pipe Gun',{Receiver:'Automatic',Stock:'Full Stock'}],'Plasma Pistol':['Plasma Gun',{}],'Institute Laser Rifle':['Institute Laser',{Barrel:'Long Barrel',Stock:'Standard Stock'}],'Pipe Rifle':['Pipe Gun',{Barrel:'Long Barrel',Stock:'Full Stock'}],'Auto Pipe Gun':['Pipe Gun',{Receiver:'Automatic'}],'Pipe Bolt Action Rifle':['Pipe Bolt-Action',{Barrel:'Long Barrel',Stock:'Full Stock'}],'Pipe Bolt Action':['Pipe Bolt-Action',{}],'10mm Auto Pistol':['10mm Pistol',{Receiver:'Automatic'}],'Double-Barreled Shotgun':['Double-Barrel Shotgun',{}],'Scoped Hunting Rifle':['Hunting Rifle',{Barrel:'Long Barrel',Sights:'Short Scope'}],'Institute Laser Pistol':['Institute Laser',{}],'Plasma Rifle':['Plasma Gun',{Stock:'Standard Stock'}]};
export function gmGiveDesc(t,txt){
  if(!O())return null;const g=t.give;
  if(!g||g==='goto')return null;
  if(/^Not in the printed|^Empty$|^Container|^Key$|^Note or Holotape|Magazine \(roll/.test(txt))return null;
  return true;
}
export function addInv(n:string,q:number,extra?:any){st.invAdd=(st.invAdd||[]).concat([Object.assign({id:'add:'+Date.now()+Math.random().toString(36).slice(2,6),n,q},extra||{})])}
export function gmGive(t,txt,qty){
  const g=t.give,msg=[];
  if(g==='ammo'){const m=txt.match(/^(.*?) \((\d+)(?: ×10)?\)/)||txt.match(/^(.*?) \((\d+)/);if(!m)return'';let q=+m[2];if(/×10/.test(txt))q*=10;const n=AMMO_NAME[m[1]]||m[1];setAmmo(n,ammoCount(n)+q);return 'Added '+q+' '+n+' to ammo.'}
  if(g==='apparel'){if(!APN(txt))return'';st.added=(st.added||[]).concat([{id:'add:'+Date.now(),n:txt}]);return 'Added '+txt+' to Armour (tap Equip to wear it).'}
  if(g==='armor'){
    if(txt==='Power Armor Frame'){st.added=(st.added||[]).concat([{id:'add:'+Date.now(),n:txt}]);return 'Added a Power Armor Frame to Armour (no fusion core).'}
    const pam=txt.match(/^(.+) Power Armor Piece$/);if(pam){const loc=1+Math.floor(Math.random()*20),piece=loc<=2?'Helm':loc<=8?'Chest Piece':loc<=14?'Arm':'Leg',n=pam[1]+' Power Armor '+piece;if(!APN(n))return'';st.added=(st.added||[]).concat([{id:'add:'+Date.now(),n}]);return 'Rolled location '+loc+': '+n+'. Added to Armour (it needs a frame).'}
    if(/Dog Armor/.test(txt)){addInv(txt,1,{w:0,note:'For the Dogmeat perk’s dog (core p.123)'});return 'Added '+txt+' to Inventory. Dog armour isn’t modelled; see the core book.'}
    const set=txt.replace(/ Armor$/,'').replace('Vault-Tec','Vault-Tec Security');
    if(set==='Vault-Tec Security'){const loc=1+Math.floor(Math.random()*20);const n=loc<=2?'Vault-Tec Security Helmet':'Vault-Tec Security Armor';st.added=(st.added||[]).concat([{id:'add:'+Date.now(),n}]);return 'Rolled location '+loc+': '+n+'. Added to Armour.'}
    let loc,piece,guard=0;do{loc=1+Math.floor(Math.random()*20);piece=loc<=2?'Helmet':loc<=8?'Chest Piece':loc<=14?'Arm':'Leg';guard++}while(piece==='Helmet'&&/Raider|Leather/.test(set)&&guard<30);
    const n=set+' '+piece;if(!APN(n))return'';st.added=(st.added||[]).concat([{id:'add:'+Date.now(),n}]);return 'Rolled location '+loc+': '+n+'. Added to Armour (tap Equip to wear it).'}
  if(g==='weapon'){const base=txt.replace(/ \(.*\)$/,'');let n=base,mods={};if(WEAP_MAP[base]){n=WEAP_MAP[base][0];mods=Object.assign({},WEAP_MAP[base][1])}
    if(!W[n])return'';const id='add:'+Date.now();st.wadd=(st.wadd||[]).concat([{id,n}]);st.weq=st.weq||{};st.weq[id]=true;
    const wm=WM[n];if(wm){Object.keys(mods).forEach(sl=>{if(!(wm[1][sl]||[]).includes(mods[sl]))delete mods[sl]});st.wmods=st.wmods||{};st.wmods[id]=mods}
    const am=AMMO[n];let extra='';if(am&&STD_AMMO[am]){const s=STD_AMMO[am].match(/(\d+)\+(\d+) CD/)||STD_AMMO[am].match(/(\d+)/);let q=s[2]?+s[1]+rCDn(+s[2]).t:+s[1];if(/×10/.test(STD_AMMO[am]))q*=10;setAmmo(am,ammoCount(am)+q);extra=' plus '+q+' '+am+' (standard ammo)'}
    return 'Added '+n+(Object.keys(mods).length?' ('+Object.values(mods).join(', ')+')':'')+' to Weapons'+extra+'.'}
  if(g==='thrown'){const m=txt.match(/^(\d+) (.*)$/);const q=+m[1];let nm=m[2].replace(/s$/,'');if(nm==='Throwing Knife'||nm==='Throwing Knive')nm='Throwing Knives';if(nm==='Molotov Cocktail'||nm==='Javelin'||nm==='Tomahawk'||W[nm]){if(!W[nm])return'';if(!winv().some(i=>i.n===nm)){const id='add:'+Date.now();st.wadd=(st.wadd||[]).concat([{id,n:nm}]);st.weq=st.weq||{};st.weq[id]=true}setAmmo(nm,ammoCount(nm)+q);return 'Added '+q+' × '+nm+' to Weapons.'}
    addInv(m[2],q,{w:q?1:0,note:'Explosive (core p.120)'});return 'Added '+q+' × '+m[2]+' to Inventory.'}
  if(g==='junk'){addInv('Junk',qty,{w:2,note:'2 caps each; salvage for materials'});return 'Added '+qty+' junk to Inventory.'}
  if(g==='mag'){addInv('Magazine: '+txt,1,{w:0,note:'One-use perk (core p.172–182)'});return 'Added '+txt+' to Inventory.'}
  if(g==='trinket'){st.trinket=txt;return 'Set your trinket to “'+txt+'”.'}
  if(g==='disease'){const m=txt.match(/^(.*?): (.*) \((\d+)\)$/);st.fx=(st.fx||[]).concat([{id:'fx'+Date.now(),n:'Disease: '+m[1],dur:m[3]+' day'+(m[3]==='1'?'':'s'),note:m[2]}]);return 'Added '+m[1]+' to your active effects.'}
  if(g==='item'){
    // multi (Nuka machine)
    if(t.id==='nuka'){const parts=txt.split(', ');parts.forEach(p=>{const m=p.match(/^(\d+) (.*?)(?: \(|$)/);if(!m)return;const q=+m[1];let n=m[2];if(/glass bottles/.test(p)){addInv('Junk (glass bottle)',q,{w:2,note:'Scavenge for 2 common materials each'});msg.push(q+' glass bottles');return}if(ITN(n)){addInv(n,q);msg.push(q+' × '+n)}});return msg.length?'Added '+msg.join(', ')+' to Inventory.':''}
    let q=1,n=txt;const m=txt.match(/^(\d+) (.*)$/);if(m){q=+m[1];n=m[2]}
    const safe=/\((preserved|non-irradiated)\)/.test(n);n=n.replace(/ \((preserved|non-irradiated)\)/,'');
    if(/^Pre-War Money worth (\d+) caps/.test(txt)){const v=+txt.match(/(\d+) caps/)[1];addInv('Pre-War Money',1,{w:0,note:'Worth '+v+' caps'});return 'Added Pre-War Money (worth '+v+' caps) to Inventory.'}
    if(/^(\d+) Caps$/.test(txt)){st.capsAdj=(st.capsAdj||0)+q;return 'Added '+q+' caps.'}
    n=n.replace(/^Bobby Pins$/,'Bobby Pin').replace(/^Signal Flares$/,'Signal Flare');
    if(ITN(n)){addInv(n,q,safe?{noirr:1}:null);return 'Added '+(q>1?q+' × ':'')+n+(safe?' (not irradiated)':'')+' to Inventory.'}
    addInv(n,q,{w:0,note:'Found item (core p.207)'});return 'Added '+n+' to Inventory as a custom item.'}
  return '';
}
// ---------- what a rolled item is (shown under GM roll results, so the GM can describe it) ----------
export const RNGN={C:'Close',M:'Medium',L:'Long',X:'Extreme'};
export const itemEff=x=>{const e=x.e,o=[];if(e.hp)o.push('+'+e.hp+' HP');if(e.rh)o.push('−'+e.rh+' rads');if(e.mhp)o.push('+'+e.mhp+' max HP');if(e.dr)Object.entries(e.dr).forEach(([k,v])=>o.push('+'+v+' '+{p:'physical',e:'energy',r:'radiation'}[k]+' DR'));if(e.cd)o.push('+'+e.cd+' CD all attacks');if(e.mcd)o.push('+'+e.mcd+' CD melee');if(e.carry)o.push('+'+e.carry+' lb carry');if(e.pack)o.push('+'+e.pack+'×STR carry');if(e.note)o.push(e.note);if(e.cure)o.push('cures addictions');if(e.irr)o.push('irradiated (roll CD for rads)');if(e.alc)o.push('alcoholic');if(e.add)o.push('addictive '+e.add);if(e.dur&&e.dur!=='Instant')o.push('lasts: '+e.dur);return o};
export const lbs=w=>w==null?'':w===0?'under 1 lb':w+' lb';
export function lootInfo(raw){
  let name=String(raw||'').replace(/\*+$/,'').replace(/\s*\(.*\)$/,'').replace(/\*+$/,'').trim();const lead=name.match(/^(\d+) (.*)$/);if(lead)name=lead[2];if(!name)return null;
  const low=name.toLowerCase();
  const wk=Object.keys(W).find(w=>w.toLowerCase()===low||w.toLowerCase()===low.replace(/s$/,''))||(WEAP_MAP[name]&&WEAP_MAP[name][0]);
  if(wk){const [sk,dm,ef,ty,fr,rg,q,x]=W[wk],mods=WEAP_MAP[name]&&Object.values(WEAP_MAP[name][1]).join(', ');
    const facts=[['Skill',sk],['Damage',dm+' CD'+(ef?' '+ef:'')+' '+ty],fr!==''?['Fire rate',fr]:null,rg?['Range',RNGN[rg]||rg]:null,q?['Qualities',q]:null,AMMO[wk]?['Ammo',AMMO[wk]]:null,WW[wk]!=null?['Weight',lbs(WW[wk])]:null,mods?['Mods fitted',mods]:null].filter(Boolean);
    return{title:name+(wk!==name?' ('+wk+')':''),kind:'Weapon',facts,note:x}}
  const fixA=name.replace(/Armor Piece$/,'Chest Piece').replace(/Chest piece$/,'Chest Piece').replace(/^Combat Armor (Chest Piece|Leg|Arm)$/,'Combat $1').replace(/^Leather (Leg|Arm)$/,'Leather $1').replace(/Brotherhood Scribe's Armor/,'Brotherhood Scribe’s Armor');
  const ap=APN(fixA)||APN(name);
  if(ap){const typ={cloth:'Clothing',outfit:'Outfit',head:'Headgear',piece:'Armour piece',plating:'Plating',rarm:'Robot armour'}[ap.t]||'Apparel';
    const cov=({body:'arms, legs, torso',headbody:'head, arms, legs, torso',head:'head',torso:'torso',allbody:'arms, legs, torso',all:'everything',arm:'one arm',leg:'one leg',arms:'one arm'})[ap.L]||ap.L;
    const facts=[['Covers',cov],['DR',`${ap.p} physical / ${ap.e} energy / ${ap.r==='Imm'||ap.r===IMM?'immune to':ap.r} radiation`],ap.cw?['Carry',(ap.cw>0?'+':'')+ap.cw+' lb']:null,AW[ap.n]!=null?['Weight',lbs(AW[ap.n])]:null].filter(Boolean);
    return{title:ap.n,kind:typ,facts,note:ap.x}}
  const itn=ITN(name)||ITN(name.replace(/s$/,''))||ITEMS.find(i=>i.n.toLowerCase()===low);
  if(itn){const eff=itemEff(itn);return{title:itn.n,kind:ICAT[itn.cat]||'Item',facts:[eff.length?['Effect',eff.join(' · ')]:null,['Weight',lbs(itn.w)]].filter(Boolean)}}
  const set=/^(.+?) Armor(?: Piece)?$/.exec(name);if(set){const pre=set[1].replace(/^Vault-Tec$/,'Vault-Tec Security');const ps=AP.filter(a=>a.n.startsWith(pre+' ')&&a.n!==name&&/(Chest Piece|Arm|Leg|Helmet|Helm|Armor)$/.test(a.n));
    if(ps.length)return{title:name,kind:'Armour set — roll a hit location for the piece',facts:ps.map(a=>[a.n.slice(pre.length+1)||a.n,`DR ${a.p} / ${a.e} / ${a.r===IMM?'Imm':a.r}${AW[a.n]!=null?' · '+lbs(AW[a.n]):''}`]),note:'DR is physical / energy / radiation.'}}
  const amk=Object.values(AMMO).find(a=>{const l=a.toLowerCase(),n=low.replace(/ (rounds?|ammo)$/,'');return [low,n,low.replace(/s$/,'')].includes(l)||l+'s'===n});
  if(amk){const users=Object.keys(AMMO).filter(w=>AMMO[w]===amk);return{title:amk,kind:'Ammunition',facts:[['Used by',users.join(', ')]]}}
  return null;
}
export function gmSet(t,rowsIdx,roll,picked,qty?){
  const txts=rowsIdx.map(i=>t.rows[i][2]);
  let txt=txts.join(' + '),note=[];
  const resolved=txts.map(s=>{if(/^Errata-added weapon/.test(s)){const k=1+Math.floor(Math.random()*3);const w=['Laser Rifle','Auto Pipe Rifle','Combat Rifle'][k-1];note.push('d3 → '+k);return w}const q=resolveQty(s);note.push(...q.note);return q.out});
  if(t.id!=='junk')txt=resolved.join(' + ');
  st.gmRes=st.gmRes||{};
  st.gmRes[t.id]={roll,txt:t.id==='junk'?(qty+' junk items ('+qty*2+' lb, worth '+qty*2+' caps)'):txt,rows:rowsIdx,picked,note:note.join(' · '),give:!!(t.give&&t.give!=='goto'&&!(t.id==='nuka'&&resolved.every(s=>s==='Empty'))&&resolved.some(s=>!/^Not in the printed|^Empty$|^Container|^Key$|^Note or Holotape|Magazine \(roll|Roll on Weird/.test(s))),parts:resolved,qty};
}


// ---------- GM combat encounter tracker ----------
export const FOECAT:string[]=['Creatures','Ghouls','Robots & turrets','Synths','Super mutants','Raiders','Brotherhood of Steel','Wastelanders'];
export const DRT:string[]=['Physical','Energy','Radiation','Poison'];
export const isRobotFoe=f=>/Robot/.test(f.t||'');
export function encList(){return st.enc||(st.enc=[])}
export function addFoe(n,count){
  const f=FOES.find(x=>x.n===n);if(!f)return;
  const same=encList().filter(e=>e.n===n).length;
  for(let k=0;k<count;k++){const num=same+k+1;encList().push({id:'e'+Date.now()+k+Math.random().toString(36).slice(2,5),n,label:f.n+(same+count>1?' '+num:''),hp:f.hp,max:f.hp,i:f.i,loot:null,log:''})}
}
export function foeOf(e){return e.custom||FOES.find(x=>x.n===e.n)}
// split an inventory string on commas outside parentheses
export function splitInv(s){const out=[];let d=0,cur='';for(const ch of String(s||'')){if(ch==='(')d++;if(ch===')')d--;if(ch===','&&d===0){out.push(cur.trim());cur=''}else cur+=ch}if(cur.trim())out.push(cur.trim());return out.filter(Boolean)}
export function rollExpr(s){
  const note=[];
  let o=s.replace(/(\d+)\+(\d+) CD/g,(m,a,b)=>{const r=+a+rCDn(+b).t;note.push(m+' → '+r);return r});
  o=o.replace(/\b(\d+)d20\b/g,m=>{const r=rollD(m);note.push(m+' → '+r);return r});
  o=o.replace(/\b(\d+) CD\b/g,(m,a)=>{const r=rCDn(+a).t;note.push(m+' → '+r);return r});
  return{o,note:note.join(', ')};
}
export function weaponFromAttack(a){const nm=a.split(':')[0].trim();const k=Object.keys(W).find(w=>w.toLowerCase()===nm.toLowerCase())||Object.keys(W).find(w=>nm.toLowerCase().includes(w.toLowerCase()));return k&&['Small Guns','Energy Weapons','Big Guns'].includes(W[k][0])?k:null}
export function rollLoot(e){
  const f=foeOf(e),L=[];
  const parts=splitInv(f.inv);
  parts.forEach(p=>{
    if(/^(Butchery|Salvage|Scavenging)/i.test(p)){L.push({t:p,kind:'note'});return}
    const w=p.match(/^Wealth (\d+)$/i);
    if(w){const r=rollD(w[1]+'d20');L.push({t:r+' caps',kind:'caps',q:r,note:'Wealth '+w[1]+' → '+w[1]+'d20'});return}
    const x=p.match(/^(.*) x(\d+)$/);
    const r=rollExpr(x?x[1]:p);L.push({t:r.o,kind:'item',q:x?+x[2]:1,note:r.note})});
  // ammo for ranged weapons carried (p.335)
  if(!isRobotFoe(f)&&/Character|Human|Raider|Synth|Alien/.test(f.t)){
    const seen=new Set();(f.a||[]).forEach(a=>{const k=weaponFromAttack(a);const am=k&&AMMO[k];if(am&&STD_AMMO[am]&&!seen.has(am)){seen.add(am);const s=STD_AMMO[am].match(/(\d+)\+(\d+) CD/);let q=s?+s[1]+rCDn(+s[2]).t:+(STD_AMMO[am].match(/\d+/)||[1])[0];if(/×10/.test(STD_AMMO[am]))q*=10;L.push({t:q+' '+am,kind:'ammo',am,q,note:'standard ammo for '+k})}});
    if(/Character/.test(f.t)){const j=rCDn(1);if(j.t)L.push({t:j.t+' junk',kind:'junk',q:j.t,note:'1 CD junk (p.335)'})}
  }
  e.loot=L.map((x,i)=>Object.assign({k:i},x));
}
export function giveLoot(x){
  const s=x.t;if(x.kind==='caps'){st.capsAdj=(st.capsAdj||0)+x.q;return 'Added '+x.q+' caps.'}
  if(x.kind==='ammo'){setAmmo(x.am,ammoCount(x.am)+x.q);return 'Added '+x.q+' '+x.am+'.'}
  if(x.kind==='junk'){addInv('Junk',x.q,{w:2,note:'2 caps each; salvage for materials'});return 'Added '+x.q+' junk.'}
  let name=s.replace(/\s*\(.*\)$/,'').trim(),q=x.q||1;const lead=name.match(/^(\d+) (.*)$/);if(lead){q*=+lead[1];name=lead[2]}
  const wk=Object.keys(W).find(w=>w.toLowerCase()===name.toLowerCase()||w.toLowerCase()===name.toLowerCase().replace(/s$/,''))||(WEAP_MAP[name]&&WEAP_MAP[name][0]);
  if(wk&&!RW[wk]){if(['Throwing','Explosives'].includes(W[wk][0])){if(!winv().some(i=>i.n===wk)){const id='add:'+Date.now();st.wadd=(st.wadd||[]).concat([{id,n:wk}]);st.weq=st.weq||{};st.weq[id]=true}setAmmo(wk,ammoCount(wk)+q);return 'Added '+q+' × '+wk+'.'}
    for(let k=0;k<q;k++){const id='add:'+Date.now()+k;st.wadd=(st.wadd||[]).concat([{id,n:wk}]);st.weq=st.weq||{};st.weq[id]=false;if(WEAP_MAP[name]){st.wmods=st.wmods||{};st.wmods[id]=Object.assign({},WEAP_MAP[name][1])}}return 'Added '+wk+' to Weapons (unequipped).'}
  const fixA=name.replace(/Armor Piece$/,'Chest Piece').replace(/Chest piece$/,'Chest Piece').replace(/^Combat Armor (Chest Piece|Leg|Arm)$/,'Combat $1').replace(/^Leather (Leg|Arm)$/,'Leather $1').replace(/Brotherhood Scribe's Armor/,'Brotherhood Scribe’s Armor');
  const ap=APN(fixA)||APN(name);
  if(ap){for(let k=0;k<q;k++)st.added=(st.added||[]).concat([{id:'add:'+Date.now()+k,n:ap.n}]);return 'Added '+(q>1?q+' × ':'')+ap.n+' to Armour.'}
  const itn=ITN(name.replace(/s$/,''))||ITN(name);
  if(itn){addInv(itn.n,q);return 'Added '+(q>1?q+' × ':'')+itn.n+' to Inventory.'}
  if(/^(\d+) (.+)$/.test(s)&&/rounds|cells|ammo/i.test(s)){const m=s.match(/^(\d+) (.+)$/);let am=m[2].replace(/ rounds$/i,'').replace(/^Fusion Cells$/i,'Fusion Cell').replace(/^Gamma Rounds$/i,'Gamma Round').replace(/^10mm$/,'10mm');if(/alien blaster/i.test(am))am='Alien Blaster Round';setAmmo(am,ammoCount(am)+(+m[1]));return 'Added '+m[1]+' '+am+' to ammo.'}
  addInv(name,q,{w:0,note:'Looted'});return 'Added '+name+' to Inventory.';
}
export const LOCS=['head','torso','arm','leg'];
// d20 hit location tables (core p.28; Mister Handy p.54). [highest roll, name, DR location]
export function drMap(v){v=String(v);if(/Imm/i.test(v))return null;const m={};let any=false;
  const re=/(\d+)\s*\(?([a-z ,\/]*)\)?/gi;let x;
  while((x=re.exec(v))){const n=+x[1],w=x[2].toLowerCase();const locs=LOCS.filter(l=>w.includes(l)||(l==='head'&&w.includes('face')));
    if(!locs.length||/all/.test(w)){LOCS.forEach(l=>{if(m[l]==null)m[l]=n})}else{locs.forEach(l=>m[l]=n);any=true}}
  LOCS.forEach(l=>{if(m[l]==null)m[l]=0});return m}
export function drVaries(f){return f.dr.some(v=>{const m=drMap(v);return m&&new Set(Object.values(m)).size>1})}
export function drVal(f,ti,loc){const v=String(f.dr[ti]);const m=drMap(v);if(!m)return{imm:1};return{n:m[loc||'torso'],txt:v}}
export function hitFoe(e,dmg,ti,loc,where,key,lname){
  const f=foeOf(e),vary=drVaries(f),dv=drVal(f,ti,loc);let msg=where?where+'. ':'';e.loc=loc||'torso';if(key)e.last=key;
  if(dv.imm){msg+=DRT[ti]+' damage: immune, no effect.'}
  else{const d=Math.max(0,dmg-dv.n);e.hp=Math.max(0,e.hp-d);msg+=dmg+' '+DRT[ti]+' − '+dv.n+' DR'+(vary?' ('+(loc||'torso')+')':'')+' = '+d+' damage.';if(key&&d>=critThr(f)){e.inj=[...new Set([...(e.inj||[]),key])];msg+=' Critical hit! '+(lname||'That location')+' injured.'}}
  if(e.hp===0&&!e.dead){e.dead=1;msg+=' Defeated!'}
  e.log=msg;
}
export const SPL:string[]=['S','P','E','C','I','A','L'];
export const critRange=n=>n>1?'1–'+Math.min(20,n):'1';
// which skill an attack uses, its rank and crit range: creatures use Melee/Guns (tagged) or Other; characters their skill list
export function atkSkill(f,a){const m=String(a).match(/\b(?:STR|PER|END|CHA|INT|AGI|LCK|BODY|MIND)\s*\+\s*([A-Za-z ]+?)\s*(?:,|$)/i);if(!m)return null;const sk=m[1].trim();
  if(f.bm){const i={melee:2,guns:3,other:4}[sk.toLowerCase()];if(i==null)return null;const v=f.bm[i];if(v==null)return null;return{sk,r:v,crit:i<4?critRange(+v):'1',tag:i<4}}
  const e=Object.entries(f.sk||{}).find(([k])=>k.toLowerCase()===sk.toLowerCase())||Object.entries(f.sk||{}).find(([k])=>k.toLowerCase().startsWith(sk.toLowerCase()+' '));const r=e?+e[1][0]:0,tag=!!(e&&e[1][1]);return{sk,r,crit:tag?critRange(r):'1',tag}}
// ---------- campaign sync (Supabase) ----------
export const SB_URL='https://hwwmftxnpawtkbuxaetf.supabase.co',SB_KEY='sb_publishable_OfgR9n-SbDEDI_9r8IcyEw_3MwefDeO';
export async function rpc(fn,args){
  let r;try{r=await fetch(SB_URL+'/rest/v1/rpc/'+fn,{method:'POST',headers:{apikey:SB_KEY,'Content-Type':'application/json'},body:JSON.stringify(args||{})})}
  catch(e){throw new Error('Can’t reach the campaign server'+(window.claude?' from inside Claude. Open the creator from your GitHub link to use campaigns.':'. Check your internet connection.'))}
  const t=await r.text();let j=null;try{j=JSON.parse(t)}catch(e){}
  if(!r.ok)throw new Error((j&&(j.message||j.hint))||('Server error '+r.status));return j;
}
export const uuid=()=>(crypto.randomUUID?crypto.randomUUID():'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>{const r=Math.random()*16|0;return(c==='x'?r:(r&3|8)).toString(16)}));
export const rsecret=()=>{const a=new Uint8Array(18);crypto.getRandomValues(a);return Array.from(a,b=>b.toString(16).padStart(2,'0')).join('')};
export const fmtTime=t=>{try{return new Date(t).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})}catch(e){return''}};
// --- what the GM sees of a character
export function snapshot(){
  const s=summary(),D=d();
  return{level:level(),origin:s.origin,xp:st.xp||0,xpNext:s.xpNext,hp:curHP(),hpMax:D.hp,rads:st.rads||0,luck:luckCur(),luckMax:D.luck,caps:capsNow(),
    def:D.def,init:D.init,carry:D.carry,weight:Math.round(weightInfo().total),special:s.special,
    skills:s.skills.filter(k=>k.rank>0||k.tag).map(k=>[k.name,k.rank,k.tag,k.tn]),
    weapons:weapons().map(w=>[w[0],w[2],w[4],w[5],w[10]]),dr:drTable().map(r=>[r.n,r.p,r.e,r.r]),
    worn:worn().map(w=>w.a.n),inv:invList().filter(i=>i.q>0).map(i=>[i.n,i.q]),ammo:ammoTypes().map(t=>[t,ammoCount(t)]),
    fx:FX().map(f=>f.n),addict:st.addict||[],perks:[...new Set([...st.perks,...st.lv.map(e=>e.perk).filter(Boolean)])].map(n=>n+(perkRank(n)>1?' '+perkRank(n):''))};
}
export let syncT=0,syncBusy=false,syncInfo=null;
export function syncSoon(){if(!st.sync||!O())return;clearTimeout(syncT);syncT=setTimeout(pushSync,1500)}
export async function pushSync(){
  const s=st.sync;if(!s||syncBusy)return;syncBusy=true;
  try{await rpc('save_character',{p_code:s.code,p_id:s.id,p_secret:s.secret,p_name:st.name||'Unnamed',p_data:snapshot()});s.last=Date.now();s.err='';saveLocal()}
  catch(e){s.err=e.message;saveLocal()}
  syncBusy=false;campRender();
}
export async function pullGifts(){
  const s=st.sync;if(!s)return;
  let g;try{g=await rpc('claim_gifts',{p_id:s.id,p_secret:s.secret})}catch(e){return}
  if(!Array.isArray(g)||!g.length)return;
  const msgs=[];g.forEach(x=>{const m=applyGift(x.payload);msgs.push((x.label||'Item')+(m?': '+m:''));st.giftLog=[{t:Date.now(),m:(x.label||'Item')}].concat(st.giftLog||[]).slice(0,20)});
  all();toast('From your GM — '+msgs.join(' · '));syncSoon();
}
export function applyGift(p){
  try{
    if(!p)return'';
    if(p.src==='xp'){st.xp=(st.xp||0)+(+p.q||0);return '+'+p.q+' XP'}
    if(p.src==='table'){const tb=GMT.find(t=>t.id===p.tid);return tb?gmGive(tb,p.part,p.qty):''}
    if(p.x)return giveLoot(p.x);
  }catch(e){return''}
  return'';
}
export async function joinCampaign(code){
  code=String(code||'').trim().toUpperCase();if(!code){campMsg='Enter the campaign code from your GM.';campRender();return}
  campMsg='Joining…';campRender();
  try{const info=await rpc('campaign_info',{p_code:code});if(!info){campMsg='No campaign with that code. Check it with your GM.';campRender();return}
    st.sync={code:info.code,name:info.name,id:(st.sync&&st.sync.id)||uuid(),secret:(st.sync&&st.sync.secret)||rsecret()};syncInfo=info;campMsg='';
    await pushSync();if(st.sync&&!st.sync.err){campMsg='Joined '+info.name+'. Your GM can now see '+(st.name||'your character')+'.';refreshInfo()}
  }catch(e){campMsg=e.message}
  saveLocal();campRender();
}
export async function refreshInfo(){if(!st.sync)return;try{syncInfo=await rpc('campaign_info',{p_code:st.sync.code})}catch(e){}campRender()}
export async function leaveCampaign(){const s=st.sync;if(!s)return;try{await rpc('leave_campaign',{p_id:s.id,p_secret:s.secret})}catch(e){}st.sync=null;syncInfo=null;campMsg='You left the campaign.';saveLocal();campRender()}
export let campMsg='';
// the join box lives on Build step 1 (so a brand-new player can join straight away) and on Play → Sheet
// ---------- GM side ----------
export const GKEY='fo2d20-gm-v1';
export let G:any={};try{G=JSON.parse(localStorage.getItem(GKEY)||'{}')||{}}catch(e){G={}}
export const saveG=()=>{try{localStorage.setItem(GKEY,JSON.stringify(G))}catch(e){}};
export let roster=null,rosterErr='',rosterT=0,gmMsg='',newCodes=null;
export async function loadRoster(){
  if(!G.code)return;
  try{roster=await rpc('gm_roster',{p_code:G.code,p_gm:G.gm});rosterErr='';G.rosterAt=Date.now()}catch(e){rosterErr=e.message}
  if(st.mode==='gm')gmPaint();
}
export function remoteTarget(){if(!G.code||!G.target||G.target==='local'||!roster)return null;return roster.find(c=>c.id===G.target)||null}
export const targetName=()=>{const r=remoteTarget();return r?(r.name||'Unnamed'):(st.name||'my character')};
export const canGive=()=>!!remoteTarget()||!!O();
export async function sendGift(payload,label){const r=remoteTarget();if(!r)return false;
  try{await rpc('gm_send',{p_code:G.code,p_gm:G.gm,p_char:r.id,p_payload:payload,p_label:label});toast('Sent '+label+' to '+(r.name||'player')+'. They’ll get it within about 20 seconds.');loadRoster();return true}
  catch(e){toast('Couldn’t send: '+e.message);return false}}
export const SENDCAT=():[string,string[]][]=>[['Weapons',Object.keys(W).filter(n=>!RW[n]&&n!=='Unarmed Strike'&&!VAR[n])],['Armour & clothing',AP.map(a=>a.n)],['Items',ITEMS.map(i=>i.n)],['Ammo',[...new Set(Object.values(AMMO))]]];
// ---------- icons & indicators (toggle in the header) ----------
export const UIKEY='fo2d20-ui-v1';
export let UI={icons:true};try{UI=Object.assign(UI,JSON.parse(localStorage.getItem(UIKEY)||'{}'))}catch(e){}
export const saveUI=()=>{try{localStorage.setItem(UIKEY,JSON.stringify(UI))}catch(e){}};
export const SV=(b,vb='0 0 24 24')=>`<svg class="ic" viewBox="${vb}" aria-hidden="true" focusable="false">${b}</svg>`;
export const IC:Record<string, string>={
  physical:SV('<path d="M12 2l2.2 5.6L20 6l-3.2 5 4.6 3.6-5.9.6.7 5.8L12 17.4 7.8 21l.7-5.8-5.9-.6L7.2 11 4 6l5.8 1.6z" fill="currentColor"/>'),
  energy:SV('<path d="M13.5 2L5 13.5h5.5L9.5 22 19 9.5h-5.6z" fill="currentColor"/>'),
  radiation:SV('<circle cx="12" cy="12" r="2.2" fill="currentColor"/><path d="M12 9.2L8.6 3.4A10 10 0 0 0 2.6 13.2h6.6a2.8 2.8 0 0 1 2.8-4zM14.8 13.2h6.6a10 10 0 0 0-6-9.8L12 9.2a2.8 2.8 0 0 1 2.8 4zM13.4 14.4a2.8 2.8 0 0 1-2.8 0l-3.3 5.8a10 10 0 0 0 9.4 0z" fill="currentColor"/>'),
  poison:SV('<path d="M12 2.5S5.5 10 5.5 14.5a6.5 6.5 0 0 0 13 0C18.5 10 12 2.5 12 2.5z" fill="currentColor"/><circle cx="10" cy="15" r="1.3" fill="#fff"/><circle cx="14" cy="13" r="1" fill="#fff"/>'),
  piercing:SV('<path d="M3 21l11-11M14 4h6v6M20 4L10 14" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'),
  vicious:SV('<path d="M5 3c2 5 2 10 0 18M12 2c2.4 6 2.4 13 0 20M19 3c2 5 2 10 0 18" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round"/>'),
  stun:SV('<path d="M12 3l1.8 4.6L18.5 6l-2.3 4.3L21 12l-4.8 1.7 2.3 4.3-4.7-1.6L12 21l-1.8-4.6-4.7 1.6 2.3-4.3L3 12l4.8-1.7L5.5 6l4.7 1.6z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>'),
  burst:SV('<circle cx="5" cy="12" r="2.6" fill="currentColor"/><circle cx="12" cy="12" r="2.6" fill="currentColor"/><circle cx="19" cy="12" r="2.6" fill="currentColor"/>'),
  spread:SV('<path d="M3 12h4M7 12l13-7M7 12h14M7 12l13 7" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round"/>'),
  persistent:SV('<path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4.5 2-7 2 1.5 2.5 3 2.5 4.5C13 9.5 12.5 5 12 2z" fill="currentColor"/>'),
  breaking:SV('<path d="M4 4h16v16H4z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 4l-2 5 4 3-3 4 1 4" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linejoin="round"/>'),
  blast:SV('<circle cx="12" cy="12" r="4" fill="currentColor"/><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="3 2.5"/>'),
  heart:SV('<path d="M12 21s-8-5.2-8-11a4.6 4.6 0 0 1 8-3 4.6 4.6 0 0 1 8 3c0 5.8-8 11-8 11z" fill="currentColor"/>'),
  shield:SV('<path d="M12 2l8 3v6c0 5-3.4 9.3-8 11-4.6-1.7-8-6-8-11V5z" fill="currentColor"/>'),
  init:SV('<circle cx="12" cy="13.5" r="7.5" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M12 13.5V9.5M10 2.5h4M18.5 6l1.5-1.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>'),
  carry:SV('<path d="M8 7V5a4 4 0 0 1 8 0v2" fill="none" stroke="currentColor" stroke-width="2.2"/><rect x="4" y="7" width="16" height="14" rx="3" fill="currentColor"/><rect x="9" y="12" width="6" height="2.4" rx="1" fill="#fff"/>'),
  melee:SV('<path d="M14.5 3H21v6.5L9 21.5 2.5 15z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M6 12l6 6" stroke="currentColor" stroke-width="2.2"/>'),
  luck:SV('<circle cx="8.5" cy="8.5" r="4" fill="currentColor"/><circle cx="15.5" cy="8.5" r="4" fill="currentColor"/><circle cx="8.5" cy="15.5" r="4" fill="currentColor"/><circle cx="15.5" cy="15.5" r="4" fill="currentColor"/><path d="M15 15l5 6" stroke="currentColor" stroke-width="2"/>'),
  check:SV('<path d="M4 12.5l5 5L20 6.5" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'),
  star:SV('<path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17l-5.9 3.3 1.3-6.5-4.9-4.5 6.6-.8z" fill="currentColor"/>'),
  good:SV('<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M8 12.5l3 3 5-6" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round"/>'),
  bad:SV('<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M12 7v6M12 16.5v.5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>'),
  hands:SV('<rect x="2" y="9" width="7" height="9" rx="2.5" fill="currentColor"/><rect x="15" y="9" width="7" height="9" rx="2.5" fill="currentColor"/><path d="M9 13.5h6" stroke="currentColor" stroke-width="2.2"/>'),
  // tabs
  gun:SV('<path d="M2 7h17l2 2v3h-9l-1 2H9l-1.5 6H3l2-7H2z" fill="currentColor"/>'),
  armour:SV('<path d="M8 2l4 2 4-2 5 3-2 5-2-1v13H7V9L5 10 3 5z" fill="currentColor"/>'),
  bag:SV('<path d="M7 8V6a5 5 0 0 1 10 0v2" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M3.5 8h17l-1.5 13H5z" fill="currentColor"/>'),
  up:SV('<path d="M12 3l8 8h-5v10H9V11H4z" fill="currentColor"/>'),
  doc:SV('<path d="M6 2h8l5 5v15H6z" fill="currentColor"/><path d="M9 12h7M9 16h7" stroke="#fff" stroke-width="1.8"/>'),
  people:SV('<circle cx="8" cy="8" r="3.5" fill="currentColor"/><circle cx="17" cy="9" r="3" fill="currentColor"/><path d="M1.5 20a6.5 6.5 0 0 1 13 0zM13.5 20a5 5 0 0 1 9 0z" fill="currentColor"/>'),
  crate:SV('<path d="M3 7l9-4 9 4v10l-9 4-9-4z" fill="currentColor"/><path d="M3 7l9 4 9-4M12 11v10" stroke="#fff" stroke-width="1.6" fill="none"/>'),
  pin:SV('<path d="M12 22s7-7.5 7-12.5a7 7 0 0 0-14 0C5 14.5 12 22 12 22z" fill="currentColor"/><circle cx="12" cy="9.5" r="2.6" fill="#fff"/>'),
  swords:SV('<path d="M4 3l9 9M3 4l1-1M20 3l-9 9M21 4l-1-1M9 15l-4 4M15 15l4 4M7 13l4 4M17 13l-4 4" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>'),
  fire:SV('<path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4.5 2-7 2 1.5 2.5 3 2.5 4.5C13 9.5 12.5 5 12 2z" fill="currentColor"/>'),
  person:SV('<circle cx="12" cy="7" r="4" fill="currentColor"/><path d="M4 22a8 8 0 0 1 16 0z" fill="currentColor"/>'),
  imm:SV('<path d="M12 2l8 3v6c0 5-3.4 9.3-8 11-4.6-1.7-8-6-8-11V5z" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M8.5 12l2.5 2.5 4.5-5" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round"/>'),
};
// body figure with one part lit up. Seen from behind, so "left arm" is on the left.
export const PARTS:Record<string, string[]>={'head':['head'],'optics':['head'],'face':['head'],'torso':['torso'],'main body':['torso'],
  'left arm':['larm'],'right arm':['rarm'],'arm 1':['larm'],'arm 2':['rarm'],'arm 3':['larm','rarm'],'arm':['larm','rarm'],'arms':['larm','rarm'],
  'left leg':['lleg'],'right leg':['rleg'],'leg':['lleg','rleg'],'legs':['lleg','rleg'],'thruster':['lleg','rleg'],'all':['head','torso','larm','rarm','lleg','rleg']};
// exact labels → [icon, colour key]
export const KW:Record<string, [string, string]>={physical:['physical','physical'],phys:['physical','physical'],energy:['energy','energy'],radiation:['radiation','radiation'],rad:['radiation','radiation'],
  poison:['poison','poison'],'poison dr':['poison','poison'],radioactive:['radiation','radioactive'],piercing:['piercing','piercing'],vicious:['vicious','vicious'],
  stun:['stun','stun'],burst:['burst','burst'],spread:['spread','spread'],persistent:['persistent','persistent'],breaking:['breaking','breaking'],blast:['blast','blast'],
  hp:['heart','hp'],'max hp':['heart','hp'],defense:['shield','def'],initiative:['init','init'],carry:['carry','carry'],'carry weight':['carry','carry'],
  'melee bonus':['melee','melee'],'melee damage bonus':['melee','melee'],'luck points':['luck','luck'],luck:['luck','luck'],
  equipped:['check','ok'],worn:['check','ok'],tag:['star','tag'],tagged:['star','tag'],imm:['imm','imm'],
  reliable:['good','good'],accurate:['good','good'],'close quarters':['good','good'],'night vision':['good','good'],recon:['good','good'],silent:['good','good'],suppressed:['good','good'],
  unreliable:['bad','bad'],inaccurate:['bad','bad'],'two-handed':['hands','neutral'],throwing:['neutral','neutral'],thrown:['neutral','neutral'],gatling:['burst','neutral'],mine:['blast','neutral'],debilitating:['bad','vicious']};
export const SHORT:Record<string, string>={physical:'Phys',energy:'Enrg',radiation:'Rad',poison:'Pois','poison dr':'Pois DR',initiative:'Init',defense:'Def','carry weight':'Carry','melee bonus':'Melee','melee damage bonus':'Melee','luck points':'Luck','max hp':'HP',
  'left arm':'L arm','right arm':'R arm','left leg':'L leg','right leg':'R leg','left front leg':'L front','right front leg':'R front','left hind leg':'L hind','right hind leg':'R hind','main body':'Body'};
// put the short form on screen and keep the full word (visually hidden) in the page text
export const TABIC:Record<string, string>={status:'heart',weapons:'gun',armour:'armour',inventory:'bag',level:'up',sheet:'doc',camp:'people',loot:'crate',enc:'pin',combat:'swords',surv:'fire',chars:'person'};
export const kwKey=t=>{t=t.trim().toLowerCase().replace(/^(hp|luck) · max \d+$/,'$1').replace(/\s+\d+$/,'');return KW[t]?t:''};
export const KWRE=/\b(Physical|Energy(?! Weapons)|Radiation|Radioactive|Poison|Piercing(?: \d+)?|Vicious|Stun|Burst|Spread|Persistent|Breaking|Blast)\b/g,KWT=new RegExp(KWRE.source);
export function partsOf(txt){const dot=String(txt).match(/· ([a-z ,\/]+)$/i);if(dot){const ps=[...new Set(dot[1].toLowerCase().split(/,|\//).flatMap(x=>PARTS[x.trim()]||[]))];if(ps.length)return ps}const m=String(txt).toLowerCase().match(/(?:location d20 \d+: |aimed at |· )(head|optics|face|torso|main body|left arm|right arm|arm [123]|left leg|right leg|thruster|arms?|legs?)\b/);return m?PARTS[m[1]]:null}
// ---------- game-icons.net icons (CC BY 3.0: Lorc, Delapouite, sbed, Carl Olsen) ----------
export function gi(k,o){o=o||{};if(!GI[k])return'';const m=o.mirror?' transform="matrix(-1 0 0 1 512 0)"':'';
  // the L/R badge is drawn with CSS (attr content) so it never ends up in the page text
  const svg=`<svg class="gi ${o.letter?'':o.cls||''}" viewBox="0 0 512 512" aria-hidden="true" focusable="false"><g${m}>${GI[k]}</g></svg>`;
  return o.letter?`<span class="giw ${o.cls||''}" aria-hidden="true">${svg}<span class="gil" data-l="${o.letter}"></span></span>`:svg}
// ---------- hit locations by body type ----------
export const LOCROLL:number[]=[2,8,11,14,17,20],LOCDR=['head','torso','arm','arm','leg','leg'];
export const LOCSET:Record<string,string[][]>={
  human:[['head','Head','Head'],['torso','Torso','Torso'],['larm','Left arm','L arm'],['rarm','Right arm','R arm'],['lleg','Left leg','L leg'],['rleg','Right leg','R leg']],
  quad:[['head','Head','Head'],['torso','Body','Body'],['larm','Left front leg','L front'],['rarm','Right front leg','R front'],['lleg','Left hind leg','L hind'],['rleg','Right hind leg','R hind']],
  handy:[['head','Optics','Optics'],['torso','Main body','Body'],['larm','Arm 1','Arm 1'],['rarm','Arm 2','Arm 2'],['arm3','Arm 3','Arm 3'],['thr','Thruster','Thruster']]};
LOCSET.robot=LOCSET.human;
export const LOCICON:Record<string, Record<string, any[]>>={
  human:{head:['head'],torso:['torso'],larm:['hand',{letter:'L',mirror:1}],rarm:['hand',{letter:'R'}],lleg:['foot',{letter:'L',mirror:1}],rleg:['foot',{letter:'R'}]},
  quad:{head:['qhead'],torso:['qbody'],larm:['qfront',{letter:'L'}],rarm:['qfront',{letter:'R'}],lleg:['qhind',{letter:'L'}],rleg:['qhind',{letter:'R'}]},
  robot:{head:['rhead'],torso:['rbody'],larm:['rarm',{letter:'L',mirror:1}],rarm:['rarm',{letter:'R'}],lleg:['rleg',{letter:'L',mirror:1}],rleg:['rleg',{letter:'R'}]},
  handy:{head:['rhead'],torso:['rbody'],larm:['rarm',{letter:'1'}],rarm:['rarm',{letter:'2'}],arm3:['rarm',{letter:'3'}],thr:['thruster']}};
export function foeKind(f){if(/^Mister (Handy|Gutsy)/.test(f.n||''))return'handy';const t=f.t||'';if(/\bRobot\b/.test(t)&&!/Synth/.test(t))return'robot';if(/Mammal|Insect|Crustacean|Arachnid/.test(t))return'quad';return'human'}
export const meKind=()=>robot()?'handy':'human';
export function locIco(kind,key,cls){const x=(LOCICON[kind]||LOCICON.human)[key];return x?gi(x[0],Object.assign({},x[1]||{},{cls:'ic loc '+(cls||'')})):''}
// [highest d20, name, DR location, key, short name]
export function locTable(f){return LOCSET[foeKind(f)].map((x,i)=>[LOCROLL[i],x[1],LOCDR[i],x[0],x[2]])}
export const rollLoc=f=>{const r=1+Math.floor(Math.random()*20);return{r,l:locTable(f).find(x=>r<=+x[0])}};
export function locByName(txt,kind){const t=String(txt).trim().toLowerCase();for(const k of [kind,'human','quad','handy'].filter(Boolean)){const x=LOCSET[k].find(l=>l[1].toLowerCase()===t);if(x)return{kind:k===kind?k:(kind||k),key:x[0],short:x[2]}}return null}
export const INJ:Record<string, string>={head:'Dazed: loses its normal actions next turn; +2 difficulty to tests that need clear sight.',torso:'Bleeding heavily: 2 CD physical damage at the end of each of its turns, ignoring DR.',arm:'Drops what that hand holds; the arm can’t be used.',leg:'Falls prone; can’t Sprint, and Move becomes a major action.'};
export const CONDS:any[]=[['prone','Prone','prone','Knocked down. Standing up takes a minor action.'],['stunned','Stunned','stunned','Loses its normal actions on its next turn (Stun).'],['bleeding','Bleeding','bleeding','2 CD physical at the end of each turn, ignoring DR (torso injury).'],['burning','Burning','burning','Persistent energy damage each turn until put out.'],['poisoned','Poisoned','poisoned','Persistent poison damage each turn.'],['irradiated','Irradiated','irradiated','Persistent radiation damage each turn.'],['unconscious','Unconscious','unconscious','Out of the fight until woken or healed.'],['dying','Dying','dying','At 0 HP: each turn an END + Survival test (difficulty = injuries, complication 19–20) or die. Any damage adds an injury.']];
export const critThr=f=>/Critical Hit if an attack inflicts 7\+/i.test((f.s||'')+(f.x||''))?7:5;
export const DRK:[string, string][]=[['physical','Physical'],['energy','Energy'],['radiation','Radiation'],['poison','Poison']];
// enemy card: body map with per-location DR, injuries, conditions
// ---------- dice roller ----------
export const R:any={label:'',n:2,tn:'',crit:1,comp:20,diff:1,dice:[],sel:[],ctx:'player',cd:0,cdd:[],open:false,extra:0};
export const d6=()=>1+Math.floor(Math.random()*6);
export const CDF:Record<number, number[]>={1:[1,0],2:[2,0],3:[0,0],4:[0,0],5:[1,1],6:[1,1]};
export function rollSum(){const tn=+R.tn||0;let s=0,c=0;R.dice.forEach(v=>{if(tn&&v<=Math.min(R.crit,tn))s+=2;else if(tn&&v<=tn)s+=1;if(v>=R.comp)c++});return{s,c}}
export function openRoller(o){Object.assign(R,{label:'',n:2,tn:'',crit:1,comp:20,diff:1,cd:0,ctx:st.mode==='gm'?'gm':'player'},o||{},{dice:[],sel:[],cdd:[],open:true});paintRoller()}
// ---------- Action Points ----------
// ---------- survival needs ----------
export const NEEDS:any[]=[['h','Hunger','hunger',['Full','Sated','Peckish','Hungry','Starving'],'Full → sated after 1 hour, sated → peckish after 4, peckish → hungry after 8, hungry → starving after 16 (+1 Fatigue). Each day starving: +1 Fatigue.'],
  ['t','Thirst','thirst',['Quenched','Hydrated','Thirsty','Dehydrated'],'Quenched → hydrated after 1 hour, hydrated → thirsty after 2, thirsty → dehydrated after 4 (+1 Fatigue). Every 8 hours dehydrated: +1 Fatigue.'],
  ['s','Sleep','sleep',['Rested','Tired','Weary','Exhausted'],'Rested → tired after 8 hours, tired → weary after 8 (+1 Fatigue), weary → exhausted after 8 (+1 Fatigue). Every 4 hours exhausted: +1 Fatigue.']];
export const SURV=()=>st.surv||(st.surv={h:1,t:1,s:0,f:0});
export function needAfterUse(it){if(robot()||!it)return'';const S=SURV(),m=[],n=it.n;
  if(it.cat==='food'){const st_=it.e.irr?1:2;S.h=Math.max(0,S.h-st_);m.push('Hunger: '+NEEDS[0][3][S.h]);if(/soup|stew/i.test(n)){S.t=Math.max(0,S.t-1);m.push('Thirst: '+NEEDS[1][3][S.t])}}
  if(it.cat==='drink'){const st_=/^Purified Water$/i.test(n)?2:1;S.t=Math.max(0,S.t-st_);m.push('Thirst: '+NEEDS[1][3][S.t])}
  return m.join(' · ')}
// ---------- status tab (player) ----------
// ---------- power armour (core p.138–140) ----------
[['Raider',[[6,4,7,7,14],[8,6,9,10,22],[4,3,7,7,16],[4,3,7,7,17]]],['T-45',[[6,4,7,7,12],[8,7,9,14,20],[4,3,7,7,15],[4,3,7,7,15]]],['T-51',[[6,5,7,9,12],[8,7,9,18,20],[5,4,7,9,15],[5,4,7,9,15]]],['T-60',[[7,6,7,10,12],[9,8,9,21,20],[6,5,7,10,15],[6,5,7,10,15]]],['X-01',[[8,7,7,12,12],[10,8,9,24,20],[7,6,7,12,15],[7,6,7,12,15]]]]
  .forEach(([m,rows]:any[])=>['Helm','Chest Piece','Arm','Leg'].forEach((p,i)=>{const [ph,en,ra,hp,w]=rows[i],n=m+' Power Armor '+p;AP.push({n,t:'pa',L:['head','torso','arm','leg'][i],p:ph,e:en,r:ra,cw:0,hp,x:''});AW[n]=w}));
AP.push({n:'Power Armor Frame',t:'frame',L:'frame',p:0,e:0,r:0,cw:0,x:'STR 11 while powered; frame and pieces weigh nothing while powered.'});AW['Power Armor Frame']=150;
export const paFrame=()=>worn().find(w=>w.a.t==='frame');
export const paOn=()=>!robot()&&!!st.eq&&!!paFrame()&&!st.paOff;
export const paHP=w=>Math.max(0,w.a.hp-((st.paDmg||{})[w.id]||0));
export const paBroken=w=>paHP(w)<=0||!!(st.paBrk||{})[w.id];
export function paHit(dmg:number,ty:string,li:number){const loc=LOCN()[li];
  const w=worn().find(w=>w.a.t==='pa'&&occ(w.a,w.s).includes(li));
  if(!w||paBroken(w)){st.paMsg=`No working piece on the ${loc.toLowerCase()}: the hit goes to you.`;return}
  const after=Math.max(0,dmg-w.a[ty]);st.paDmg=st.paDmg||{};st.paDmg[w.id]=Math.min(w.a.hp,(st.paDmg[w.id]||0)+after);
  if(after>=5){st.paBrk=st.paBrk||{};st.paBrk[w.id]=1}
  st.paMsg=`${dmg} − ${w.a[ty]} DR = ${after} to the ${w.a.n}.`+(paBroken(w)?' It’s damaged and no longer protects.':` ${paHP(w)}/${w.a.hp} HP left.`)}
// ---------- errata notes ----------
// ---------- render ----------
export function itemsFor(){
  const P=(PACKS[O()?.pack]||[]).find(p=>p.n===st.pack); if(!P)return{pack:[],tag:[]};
  const res=(arr,pre)=>arr.map((it,i)=>{if(typeof it==='string')return it;const k=pre+i;if(!st.picks[k]||!it.p.includes(st.picks[k]))st.picks[k]=it.p[0];return st.picks[k]});
  const pack=res(P.i,P.n+':');
  const tag=[...st.tags,freeTag()].filter(Boolean).map(s=>{const t=TAGITEMS[s];if(typeof t==='string')return t;const k='tag:'+s;if(!st.picks[k]||!t.p.includes(st.picks[k]))st.picks[k]=t.p[0];return st.picks[k]});
  return{pack,tag,P};
}
export const CDV=[1,2,0,0,1,1],rCD=n=>{let t=0;for(let i=0;i<n;i++)t+=CDV[Math.floor(Math.random()*6)];return t},d20=()=>1+Math.floor(Math.random()*20);
export function rolled(s){
  return s.replace(/(\d+) \+ (\d+) CD/g,(m,a,b)=>st.rolls[s]!==undefined?`${+a+st.rolls[s]}`:m).replace(/^2d20 extra caps$/,m=>st.rolls[s]!==undefined?`${st.rolls[s]} extra caps (2d20)`:m);
}
export function rollAll(){
  const{pack,tag}=itemsFor();[...pack,...tag].forEach(s=>{const m=s.match(/(\d+) \+ (\d+) CD/);if(m)st.rolls[s]=rCD(+m[2]);if(s==='2d20 extra caps')st.rolls[s]=d20()+d20()});
  if(needsTrinket()&&!st.trinket)st.trinket=TRINK[d20()-1];
}
export const needsTrinket=()=>itemsFor().pack.includes('Personal trinket');
// ---------- weapon mods ----------
// e: d dmg delta, set dmg, fr, rg (range steps), add[], rem[], ty, ammo, shots, bay [cd,eff], shred, note
export const MODS:any={};const md=(cat,list)=>list.forEach(([n,p,e,k])=>MODS[cat+':'+n]={n,p,e,k:k||''});
md('sg',[['Hardened','Hardened',{d:1}],['Powerful','Powerful',{d:2},'Gun Nut 1'],['Advanced','Advanced',{d:3,fr:1},'Gun Nut 2'],['Calibrated','Calibrated',{add:['Vicious']}],['Automatic','Auto',{d:-1,fr:2,add:['Burst','Inaccurate']},'Gun Nut 1'],['Hair Trigger','Hair Trigger',{fr:1},'Gun Nut 2'],['.38 Receiver','.38',{set:4,ammo:'.38'},'Gun Nut 4'],['.308 Receiver','.308',{set:7,ammo:'.308'},'Gun Nut 4'],['.45 Receiver','.45',{set:4,fr:1,ammo:'.45'},'Gun Nut 2'],['.50 Receiver','.50',{set:8,add:['Vicious'],ammo:'.50'},'Gun Nut 4'],['Automatic Piston','Automatic',{fr:2,rg:-1},'Gun Nut 2'],
['Snubnose Barrel','Snub-nosed',{add:['Inaccurate']}],['Bull Barrel','Bull Barrel',{add:['Reliable']},'Gun Nut 3'],['Long Barrel','Long',{rg:1},'Gun Nut 1'],['Ported Barrel','Ported',{rg:1,fr:1},'Gun Nut 4'],['Vented Barrel','Vented',{rg:1,fr:1,add:['Reliable']},'Gun Nut 4'],['Sawed-off Barrel','Sawed Off',{rem:['Two-Handed'],add:['Close Quarters']}],['Finned Barrel','Finned',{d:1,rg:1},'Gun Nut 2'],
['Comfort Grip','Comfort',{rem:['Inaccurate']}],['Sharpshooter’s Grip','Sharpshooter’s',{rem:['Inaccurate'],add:['Piercing']},'Gun Nut 1'],
['Full Stock','',{add:['Two-Handed'],rem:['Inaccurate']}],['Marksman’s Stock','Marksman’s',{add:['Two-Handed','Accurate'],rem:['Inaccurate']},'Gun Nut 2'],['Recoil-Compensating Stock','Recoil Compensated',{add:['Two-Handed'],rem:['Inaccurate'],fr:1},'Gun Nut 3'],
['Reflex Sight','Tactical',{note:'May re-roll the hit location die.'}],['Short Scope','Scoped',{add:['Accurate']}],['Long Scope','Scoped',{add:['Accurate'],rg:1},'Science! 2'],['Short Night Vision Scope','Night Vision',{add:['Accurate','Night Vision']},'Science! 2'],['Long Night Vision Scope','Night Vision',{add:['Accurate','Night Vision'],rg:1},'Science! 3'],['Recon Scope','Recon',{add:['Accurate','Recon']},'Science! 3'],
['Full Capacitors','High Capacity',{add:['Vicious']},'Gun Nut 3, Science! 2'],['Capacitor Boosting Coil','Maximum Capacity',{d:1,add:['Vicious']},'Gun Nut 4, Science! 3'],
['Bayonet','Bayoneted',{bay:[4,'Piercing 1']}],['Compensator','Compensated',{rem:['Inaccurate']},'Gun Nut 1'],['Muzzle Brake','Muzzled',{rem:['Inaccurate'],fr:1},'Gun Nut 1'],['Suppressor','Suppressed',{add:['Suppressed']},'Gun Nut 2']]);
md('en',[['Beta Wave Tuner','Incendiary',{add:['Persistent']}],['Boosted Capacitor','Boosted',{d:1,fr:-1}],['Photon Exciter','Excited',{add:['Vicious']},'Science! 1'],['Photon Agitator','Agitated',{d:1,add:['Vicious']},'Science! 2'],
['Bracketed Short Barrel','',{note:'Lets the weapon take a Muzzle mod.'}],['Long Barrel','Long',{rem:['Close Quarters'],rg:1}],['Splitter','Scattergun',{d:-1,add:['Spread','Inaccurate']}],['Automatic Barrel','Automatic',{d:-1,rem:['Close Quarters'],rg:1,fr:1},'Science! 1'],['Bracketed Long Barrel','',{rem:['Close Quarters'],rg:1,note:'Lets the weapon take a Muzzle mod.'},'Science! 1'],['Improved Barrel','Improved',{d:1},'Science! 1'],['Sniper Barrel','Sniper',{d:2,rem:['Close Quarters'],rg:1,fr:-1},'Science! 1'],['Flamer Barrel','Thrower',{d:-2,fr:2,add:['Burst','Spread','Inaccurate'],rg:-1},'Science! 2'],
['Sharpshooter’s Grip','Sharpshooter’s',{rem:['Inaccurate'],add:['Piercing']},'Gun Nut 1'],
['Standard Stock','',{add:['Two-Handed'],rem:['Inaccurate','Close Quarters']}],['Full Stock','',{add:['Piercing','Two-Handed'],rem:['Close Quarters']}],['Marksman’s Stock','Marksman’s',{add:['Two-Handed','Accurate'],rem:['Inaccurate','Close Quarters']},'Gun Nut 2'],['Recoil-Compensating Stock','Recoil Compensated',{add:['Two-Handed'],rem:['Inaccurate','Close Quarters'],fr:1},'Gun Nut 3'],
['Reflex Sight','Tactical',{note:'May re-roll the hit location die.'}],['Short Scope','Scoped',{add:['Accurate']}],['Long Scope','Scoped',{add:['Accurate'],rg:1},'Science! 2'],['Short Night Vision Scope','Night Vision',{add:['Accurate','Night Vision']},'Science! 2'],['Long Night Vision Scope','Night Vision',{add:['Accurate','Night Vision'],rg:1},'Science! 3'],['Recon Scope','Recon',{add:['Accurate','Recon']},'Science! 3'],
['Beam Splitter','Scattered',{d:-1,add:['Spread','Inaccurate'],fr:-1,rg:-1},'Science! 1'],['Beam Focuser','Focused',{rg:1},'Science! 1'],['Gyro-Compensating Lens','Targeting',{fr:1,rem:['Inaccurate']},'Science! 1'],
['Three-Crank Capacitor','Three-crank',{d:1,shots:3}],['Four-Crank Capacitor','Four-crank',{d:2,shots:4},'Science! 1'],['Five-Crank Capacitor','Five-crank',{d:3,shots:5},'Science! 2'],['Six-Crank Capacitor','Six-crank',{d:4,shots:6},'Science! 3'],
['Deep Dish','Long',{d:1,rg:1},'Science! 4'],['Electric Signal Carrier Antennae','Electrified',{set:7,ty:'Energy',add:['Radioactive']},'Science! 3'],['Signal Repeater','Automatic',{fr:2,add:['Burst'],rem:['Blast']},'Science! 4']]);
md('fl',[['Napalm','Napalmer',{d:1},'Gun Nut 1'],['Long Barrel','Long',{rem:['Inaccurate']},'Gun Nut 1'],['Large Tank','High Capacity',{fr:1},'Gun Nut 1'],['Huge Tank','Max. Capacity',{fr:2},'Gun Nut 2'],['Compression Nozzle','Compressed',{d:1},'Gun Nut 1'],['Vaporization Nozzle','Vaporizing',{d:1,add:['Vicious']},'Gun Nut 2']]);
md('gl',[['Photon Exciter','Excited',{add:['Vicious']},'Science! 3'],['Beta Wave Tuner','Incendiary',{add:['Persistent']}],['Boosted Capacitor','Boosted',{d:1}],['Photon Agitator','Agitated',{d:1,add:['Vicious']},'Science! 3'],['Charging Barrels','Charging',{d:4,fr:-3,rg:1},'Science! 4'],['Reflex Sight','Tactical',{rem:['Inaccurate']},'Science! 4'],['Beam Focuser','Focused',{add:['Piercing'],rg:1}]]);
md('jj',[['Long Barrel','Long',{rg:1},'Gun Nut 1'],['Recoil Compensating Stock','Recoil Compensated',{fr:1}],['Gunner Sight','Tactical',{note:'May re-roll the hit location die.'}],['Electrification Module','Electrified',{add:['Vicious'],ty:'Energy'},'Gun Nut 2, Science! 1'],['Ignition Module','Flaming',{add:['Persistent']},'Gun Nut 3, Science! 1']]);
md('mg',[['Accelerated Barrel','High-Speed',{d:1,fr:1,rg:-1},'Gun Nut 3'],['Tri-Barrel','High-Powered',{d:2,fr:-2},'Gun Nut 4'],['Gunner Sight','Tactical',{rem:['Inaccurate']}],['Shredder','Shredding',{shred:1},'Gun Nut 2']]);
md('ml',[['Triple Barrel','Triple Barrel',{fr:1},'Gun Nut 2'],['Quad Barrel','Quad Barrel',{fr:2},'Gun Nut 3'],['Scope','Scoped',{add:['Accurate']},'Gun Nut 2'],['Night Vision Scope','Night-vision',{add:['Accurate','Night Vision']},'Gun Nut 4, Science! 1'],['Targeting Computer','Targeting',{note:'Aimed-at targets get no benefit from cover, and the Aim bonus carries to later turns this scene.'},'Gun Nut 2, Science! 2'],['Bayonet','Bayoneted',{bay:[4,'Piercing 1']}],['Stabilizer','Muzzled',{add:['Piercing']},'Gun Nut 2']]);
// melee & unarmed (one mod each)
export const mm=(w,list)=>md('m_'+w,list);
mm('Sword',[['Serrated Blade','Serrated',{add:['Persistent']},'Blacksmith 2'],['Electrified Blade','Electrified',{d:1,ty:'Energy'},'Blacksmith 2, Science! 1'],['Electrified Serrated Blade','Electrified Serrated',{d:1,ty:'Energy',add:['Persistent']},'Blacksmith 3, Science! 1'],['Stun Pack','Stunning',{d:2,ty:'Energy',add:['Stun']},'Blacksmith 3, Science! 1']]);
mm('Combat Knife',[['Serrated Blade','Serrated',{d:1,add:['Persistent']},'Blacksmith 1'],['Stealth Blade','Stealth',{d:1,add:['Persistent'],note:'+2 CD on sneak attacks.'},'Blacksmith 2']]);
mm('Machete',[['Serrated Blade','Serrated',{d:2,add:['Persistent']},'Blacksmith 2']]);
mm('Ripper',[['Curved Blade','Curved',{d:1,note:'On a hit, spend 2 AP to disarm the target.'}],['Extended Blade','Extended',{d:1,add:['Persistent']},'Blacksmith 3']]);
mm('Shishkebab',[['Extra Flame Jets','Searing',{d:1,add:['Persistent']},'Blacksmith 3']]);
mm('Switchblade',[['Serrated Blade','Serrated',{d:1,add:['Persistent']},'Blacksmith 1']]);
export const BAT=[['Barbed','Barbed',{add:['Piercing']}],['Spiked','Spiked',{d:1,add:['Piercing']}],['Sharp','Sharp',{d:1,add:['Persistent']}],['Chain-Wrapped','Chain-Wrapped',{d:2},'Blacksmith 1'],['Bladed','Bladed',{d:2,add:['Persistent']},'Blacksmith 2']];
mm('Baseball Bat',BAT);mm('Aluminum Baseball Bat',BAT.map(([a,b,c,k])=>[a,b,c,k?k:'Blacksmith 1']));
mm('Board',[['Spiked','Spiked',{d:1,add:['Piercing']}],['Puncturing','Puncturing',{d:2},'Blacksmith 1'],['Bladed','Bladed',{d:2,add:['Persistent']},'Blacksmith 1']]);
mm('Lead Pipe',[['Spiked','Spiked',{d:1,add:['Piercing']}],['Heavy','Heavy',{d:2},'Blacksmith 2']]);
mm('Pipe Wrench',[['Hooked','Hooked',{d:1,note:'On a hit, spend 2 AP to disarm the target.'}],['Heavy','Weighted',{d:2},'Blacksmith 1'],['Puncturing','Puncturing',{d:2,add:['Piercing']},'Blacksmith 1'],['Extra Heavy','Heavy',{d:3},'Blacksmith 2']]);
mm('Pool Cue',[['Barbed','Barbed',{d:1,add:['Piercing']}],['Sharp','Sharp',{d:1,add:['Persistent']}]]);
mm('Rolling Pin',[['Spiked','Barbed',{d:1,add:['Piercing']}],['Sharp','Sharp',{d:1,add:['Persistent']}]]);
mm('Baton',[['Electrified','Shock',{d:2,ty:'Energy'},'Blacksmith 2, Science! 1'],['Stun Pack','Stun',{d:3,add:['Stun'],ty:'Energy'},'Blacksmith 2, Science! 1']]);
mm('Sledgehammer',[['Puncturing','Puncturing',{d:1,add:['Piercing']},'Blacksmith 2'],['Heavy','Heavy',{d:2},'Blacksmith 2']]);
mm('Super Sledge',[['Heating Coil','Heated',{d:1,ty:'Energy'},'Blacksmith 2'],['Stun Pack','Stunning',{d:2,add:['Stun'],ty:'Energy'},'Blacksmith 3, Science! 1']]);
mm('Tire Iron',[['Bladed','Bladed',{d:1,add:['Persistent']},'Blacksmith 2']]);
mm('Walking Cane',[['Barbed','Barbed',{add:['Piercing']}],['Spiked','Spiked',{d:1,add:['Piercing']}]]);
mm('Boxing Glove',[['Spiked','Spiked',{add:['Piercing']}],['Puncturing','Puncturing',{d:1,add:['Piercing']},'Blacksmith 1'],['Lead Lining','Lead-lined',{d:2},'Blacksmith 1']]);
mm('Deathclaw Gauntlet',[['Extra Claw','Large',{d:1,note:'On a hit, spend 2 AP to disarm the target.'}]]);
mm('Power Fist',[['Puncturing','Puncturing',{d:2,add:['Piercing']},'Blacksmith 2'],['Heating Coil','Heated',{d:2,ty:'Energy'},'Blacksmith 3']]);
mm('Knuckles',[['Sharp','Sharp',{add:['Persistent']}],['Spiked','Spiked',{add:['Piercing']}],['Puncturing','Puncturing',{d:1,add:['Piercing']},'Blacksmith 1'],['Bladed','Bladed',{d:1,add:['Persistent']},'Blacksmith 1']]);
export const SIGHTS=['Reflex Sight','Short Scope','Long Scope','Short Night Vision Scope','Long Night Vision Scope','Recon Scope'];
export const R6=['Calibrated','Hardened','Automatic','Hair Trigger','Powerful','Advanced'],ST3=['Full Stock','Marksman’s Stock','Recoil-Compensating Stock'],PST=['Full Stock','Marksman’s Stock','Recoil-Compensating Stock'],M4=['Bayonet','Compensator','Muzzle Brake','Suppressor'];
export const CAP=['Photon Exciter','Beta Wave Tuner','Boosted Capacitor','Photon Agitator'],EMZ=['Beam Splitter','Beam Focuser','Gyro-Compensating Lens'];
export const WM:any={
'.44 Pistol':['sg',{Receiver:['Hardened','Powerful','Advanced'],Barrel:['Snubnose Barrel','Bull Barrel'],Grip:['Comfort Grip'],Sights:['Short Scope','Reflex Sight','Recon Scope']}],
'10mm Pistol':['sg',{Receiver:R6,Barrel:['Long Barrel','Ported Barrel'],Grip:['Comfort Grip','Sharpshooter’s Grip'],Sights:['Reflex Sight','Recon Scope'],Muzzle:['Compensator','Suppressor']}],
'Assault Rifle':['sg',{Receiver:R6,Barrel:['Long Barrel','Ported Barrel','Vented Barrel'],Stock:ST3,Sights:SIGHTS,Muzzle:['Compensator','Suppressor']}],
'Combat Rifle':['sg',{Receiver:[...R6,'.38 Receiver','.308 Receiver'],Barrel:['Long Barrel','Ported Barrel','Vented Barrel'],Stock:ST3,Sights:SIGHTS,Muzzle:['Bayonet','Compensator','Suppressor']}],
'Gauss Rifle':['sg',{Stock:['Recoil-Compensating Stock'],Capacitors:['Full Capacitors','Capacitor Boosting Coil'],Sights:SIGHTS,Muzzle:['Suppressor']}],
'Hunting Rifle':['sg',{Receiver:['Hair Trigger','Calibrated','Hardened','Powerful','.38 Receiver','.50 Receiver'],Barrel:['Long Barrel','Ported Barrel','Vented Barrel'],Stock:['Full Stock','Marksman’s Stock'],Sights:SIGHTS,Muzzle:['Bayonet','Suppressor']}],
'Submachine Gun':['sg',{Receiver:['Hardened','Hair Trigger','Powerful'],Stock:['Full Stock','Recoil-Compensating Stock'],Sights:['Reflex Sight'],Muzzle:['Compensator','Muzzle Brake','Suppressor']}],
'Combat Shotgun':['sg',{Receiver:R6,Barrel:['Long Barrel','Ported Barrel'],Stock:ST3,Sights:SIGHTS,Muzzle:M4}],
'Double-Barrel Shotgun':['sg',{Receiver:['Hardened','Hair Trigger','Powerful','Advanced'],Barrel:['Long Barrel','Sawed-off Barrel'],Stock:['Full Stock'],Sights:['Reflex Sight'],Muzzle:['Muzzle Brake']}],
'Pipe Bolt-Action':['sg',{Receiver:['Calibrated','Hardened','Powerful','.38 Receiver','.50 Receiver'],Barrel:['Long Barrel','Ported Barrel','Finned Barrel'],Grip:['Sharpshooter’s Grip'],Stock:PST,Sights:SIGHTS,Muzzle:M4}],
'Pipe Gun':['sg',{Receiver:['Calibrated','Hardened','Automatic','Hair Trigger','Powerful','.45 Receiver'],Barrel:['Long Barrel','Ported Barrel','Finned Barrel'],Grip:['Sharpshooter’s Grip'],Stock:PST,Sights:SIGHTS,Muzzle:M4}],
'Pipe Revolver':['sg',{Receiver:['Calibrated','Hardened','Powerful','.38 Receiver','.308 Receiver'],Barrel:['Long Barrel','Ported Barrel','Finned Barrel'],Grip:['Sharpshooter’s Grip'],Stock:PST,Sights:SIGHTS,Muzzle:M4}],
'Railway Rifle':['sg',{Receiver:['Automatic Piston'],Barrel:['Long Barrel'],Stock:['Recoil-Compensating Stock'],Sights:SIGHTS,Muzzle:['Bayonet']}],
'Syringer':['sg',{Barrel:['Long Barrel'],Stock:['Marksman’s Stock','Recoil-Compensating Stock'],Sights:SIGHTS}],
'Laser Pistol':['en',{Capacitor:CAP,Barrel:['Long Barrel','Automatic Barrel','Sniper Barrel','Improved Barrel'],Grip:['Sharpshooter’s Grip'],Stock:['Standard Stock','Marksman’s Stock','Recoil-Compensating Stock'],Sights:SIGHTS,Muzzle:EMZ}],
'Institute Laser':['en',{Capacitor:CAP,Barrel:['Long Barrel','Automatic Barrel','Improved Barrel'],Stock:['Standard Stock'],Sights:SIGHTS,Muzzle:EMZ}],
'Laser Musket':['en',{Capacitor:['Three-Crank Capacitor','Four-Crank Capacitor','Five-Crank Capacitor','Six-Crank Capacitor'],Barrel:['Long Barrel','Bracketed Short Barrel','Bracketed Long Barrel'],Stock:['Full Stock'],Sights:SIGHTS,Muzzle:EMZ}],
'Plasma Gun':['en',{Capacitor:CAP,Barrel:['Splitter','Automatic Barrel','Sniper Barrel','Flamer Barrel','Improved Barrel'],Stock:['Standard Stock','Marksman’s Stock','Recoil-Compensating Stock'],Sights:SIGHTS}],
'Gamma Gun':['en',{Dish:['Deep Dish'],Muzzle:['Electric Signal Carrier Antennae','Signal Repeater']}],
'Flamer':['fl',{Fuel:['Napalm'],Barrel:['Long Barrel'],Tank:['Large Tank','Huge Tank'],Nozzle:['Compression Nozzle','Vaporization Nozzle']}],
'Gatling Laser':['gl',{Capacitor:['Photon Exciter','Beta Wave Tuner','Boosted Capacitor','Photon Agitator'],Barrel:['Charging Barrels'],Sight:['Reflex Sight'],Nozzle:['Beam Focuser']}],
'Junk Jet':['jj',{Barrel:['Long Barrel'],Stock:['Recoil Compensating Stock'],Sight:['Gunner Sight'],Muzzle:['Electrification Module','Ignition Module']}],
'Minigun':['mg',{Barrel:['Accelerated Barrel','Tri-Barrel'],Sight:['Gunner Sight'],Muzzle:['Shredder']}],
'Missile Launcher':['ml',{Barrel:['Triple Barrel','Quad Barrel'],Sight:['Scope','Night Vision Scope','Targeting Computer'],Muzzle:['Bayonet','Stabilizer']}]};
['Sword','Combat Knife','Machete','Ripper','Shishkebab','Switchblade','Baseball Bat','Aluminum Baseball Bat','Board','Lead Pipe','Pipe Wrench','Pool Cue','Rolling Pin','Baton','Sledgehammer','Super Sledge','Tire Iron','Walking Cane','Boxing Glove','Deathclaw Gauntlet','Knuckles','Power Fist'].forEach(w=>WM[w]=['m_'+w,{Mod:Object.keys(MODS).filter(k=>k.startsWith('m_'+w+':')).map(k=>MODS[k].n)}]);
export const VAR:Record<string, any>={'10mm Auto Pistol':['10mm Pistol',{Receiver:'Automatic'}],'Pipe Rifle':['Pipe Gun',{Stock:'Full Stock'}],'Skirmisher Pipe Rifle':['Pipe Gun',{Barrel:'Long Barrel',Stock:'Full Stock'},'Errata (Sept 2022): pipe gun with long barrel and full stock mods. The errata lists .308 ammo for it, but a pipe gun fires .38 unless it has a .308-type receiver; ask your GM which applies.']};
// ---------- ammo ----------
export const AMMO:Record<string, string>={'.44 Pistol':'.44 Magnum','10mm Pistol':'10mm','Flare Gun':'Flare','Assault Rifle':'5.56mm','Combat Rifle':'.45','Gauss Rifle':'2mm EC','Hunting Rifle':'.308','Submachine Gun':'.45','Combat Shotgun':'Shotgun Shell','Double-Barrel Shotgun':'Shotgun Shell','Pipe Bolt-Action':'.308','Pipe Gun':'.38','Pipe Revolver':'.45','Railway Rifle':'Railway Spike','Syringer':'Syringer Ammo','Laser Pistol':'Fusion Cell','Institute Laser':'Fusion Cell','Laser Musket':'Fusion Cell','Plasma Gun':'Plasma Cartridge','Gamma Gun':'Gamma Round','Fat Man':'Mini-Nuke','Flamer':'Flamer Fuel','Gatling Laser':'Fusion Core','Heavy Incinerator':'Flamer Fuel','Junk Jet':'Junk (anything carried)','Minigun':'5mm','Missile Launcher':'Missile'};

export function winv(){
  const {pack,tag}=itemsFor(),out=[],cnt={};
  [...pack,...tag].forEach(it=>{const lo=it.toLowerCase();const hit=KITW.find(([k])=>k.startsWith('^')?new RegExp(k).test(lo):lo.includes(k));if(!hit)return;const lab=hit[1];cnt[lab]=(cnt[lab]||0)+1;const v=VAR[lab];
    out.push({id:'kit:'+lab+'#'+cnt[lab],n:v?v[0]:lab,label:lab,pre:v?v[1]:null,vnote:v&&v[2]||'',kit:1,src:it})});
  if(!robot())out.unshift({id:'base:unarmed',n:'Unarmed Strike',label:'Unarmed Strike',kit:1});
  (st.wadd||[]).forEach(x=>{if(W[x.n])out.push({id:x.id,n:x.n,label:x.n})});
  return out;
}
export function wsync(){st.weq=st.weq||{};st.wseen=st.wseen||{};st.wmods=st.wmods||{};const I=winv();
  I.filter(i=>i.kit&&!st.wseen[i.id]).forEach(i=>{st.wseen[i.id]=1;st.weq[i.id]=true;if(i.pre)st.wmods[i.id]=Object.assign({},i.pre)});
  const ids=new Set(I.map(i=>i.id));for(const k in st.weq)if(!ids.has(k))delete st.weq[k];for(const k in st.wmods)if(!ids.has(k))delete st.wmods[k]}
export const RG=['C','M','L','X'];
export const EFF=['Burst','Breaking','Persistent','Piercing','Radioactive','Spread','Stun','Vicious'];
export function applyMods(n,mods){
  const [sk,base,ef0,ty0,fr0,rg0,q0,note]=W[n],wm=WM[n],cat=wm&&wm[0];
  let dmg=base,fr=fr0,rg=rg0,ty=ty0,ammo=AMMO[n]||null,shots=n==='Laser Musket'?2:1,bay=null,shred=false;const notes=[],used=[],perks=[];
  const eff:any={},q=new Set<string>(q0?q0.split(', '):[]);(ef0?ef0.split(', '):[]).forEach(e=>{const m=e.match(/Piercing (\d)/);if(m)eff.Piercing=+m[1];else eff[e]=1});
  const addQ=x=>{if(EFF.includes(x)){if(x==='Piercing')eff.Piercing=(eff.Piercing||0)+1;else eff[x]=1;return}
    if(x==='Accurate'&&q.has('Inaccurate')){q.delete('Inaccurate');return}if(x==='Inaccurate'&&q.has('Accurate')){q.delete('Accurate');return}q.add(x)};
  const slotsOrder=wm?Object.keys(wm[1]):[];
  slotsOrder.forEach(sl=>{const mn=mods&&mods[sl];if(!mn)return;const M=MODS[cat+':'+mn];if(!M)return;const e=M.e;used.push({sl,M});if(M.k)perks.push(M.k);
    if(e.set!=null)dmg=e.set;if(e.d)dmg+=e.d;if(e.fr&&fr!=='')fr=Math.max(0,+fr+e.fr);if(e.rg&&rg)rg=RG[Math.max(0,Math.min(3,RG.indexOf(rg)+e.rg))];
    (e.rem||[]).forEach(x=>{q.delete(x);delete eff[x]});(e.add||[]).forEach(addQ);if(e.ty)ty=e.ty;if(e.ammo)ammo=e.ammo;if(e.shots)shots=e.shots;if(e.bay)bay=e.bay;if(e.shred)shred=true;if(e.note)notes.push(mn+': '+e.note)});
  if(note)notes.push(note);
  const pre=used.map(u=>u.M.p).filter(Boolean);let name=n;
  if(used.some(u=>u.sl==='Stock')){if(/ Gun$/.test(n))name=n.replace(/ Gun$/,' Rifle');else if(/Pistol$/.test(n))name=n.replace(/Pistol$/,'Rifle');else if(n==='Pipe Bolt-Action'||n==='Pipe Revolver')name=n+' Rifle'}
  return{sk,dmg,fr,rg,ty,ammo,shots,bay,shred,eff,q:[...q],notes,used,perks,name:[...new Set(pre)].join(' ')+(pre.length?' ':'')+name};
}
export function ammoOf(i){const n=i.n;if(RW[n])return n.replace(/ Arm$/,'')+' arm ammo';const sk=W[n][0];if(sk==='Throwing'||sk==='Explosives')return n;if(sk==='Melee Weapons'||sk==='Unarmed')return null;return applyMods(n,st.wmods[i.id]).ammo}
export const valP=k=>k==='STR'&&paOn()?11:val(k); // Power Armor frame: STR 11 while powered
export function wcalc(i){
  const n=i.n,A=applyMods(n,st.wmods&&st.wmods[i.id]),{sk,ty,fr,rg}=A,a=SK.find(x=>x[0]===sk)[1],D=d(),r=rank(sk),tag=isTag(sk);
  const q=A.q,th=q.includes('Two-Handed'),melee=sk==='Melee Weapons'||sk==='Unarmed',ranged=!melee,heavy=sk==='Big Guns';
  const parts=[[W[n][1],'base']];if(A.dmg!==W[n][1])parts.push([A.dmg-W[n][1],'mods']);
  const eff=Object.assign({},A.eff),gained=[];
  const addE=(e,why)=>{if(e==='Piercing'){eff.Piercing=(eff.Piercing||0)+1}else if(!eff[e])eff[e]=1;else return;gained.push(e==='Piercing'?'+Piercing 1 ('+why+')':e+' ('+why+')')};
  const pr=x=>perkRank(x);
  if(melee&&D.melee)parts.push([D.melee,has('heavy')?'STR + Heavy Handed':'STR bonus']);
  if(pr('Commando')&&ranged&&!heavy&&+fr>=3)parts.push([pr('Commando'),'Commando']);
  if(pr('Gunslinger')&&ranged&&!th&&fr!==''&&+fr<=2&&['Small Guns','Energy Weapons'].includes(sk))parts.push([pr('Gunslinger'),'Gunslinger']);
  if(pr('Rifleman')&&ranged&&th&&!heavy&&fr!==''&&+fr<=2&&['Small Guns','Energy Weapons'].includes(sk)){parts.push([pr('Rifleman'),'Rifleman']);if(pr('Rifleman')>1)addE('Piercing','Rifleman 2')}
  if(pr('Laser Commander')&&sk==='Energy Weapons')parts.push([pr('Laser Commander'),'Laser Commander']);
  if(pr('Size Matters')&&heavy)parts.push([pr('Size Matters'),'Size Matters']);
  if(pr('Pyromaniac')&&(FIRE.includes(n)||/Flamer Barrel|Napalm|Ignition/.test(JSON.stringify(st.wmods[i.id]||{}))))parts.push([pr('Pyromaniac'),'Pyromaniac']);
  if(pr('Iron Fist')&&sk==='Unarmed'){parts.push([1,'Iron Fist']);if(pr('Iron Fist')>1)addE('Vicious','Iron Fist 2')}
  if(hasPerk('Big Leagues')&&sk==='Melee Weapons'&&th)addE('Vicious','Big Leagues');
  if(hasPerk('Piercing Strike')&&(sk==='Unarmed'||BLADED.includes(n)))addE('Piercing','Piercing Strike');
  if(hasPerk('Shotgun Surgeon')&&SHOTGUN.includes(n))addE('Piercing','Shotgun Surgeon');
  if(hasPerk('Demolition Expert')&&q.includes('Blast'))addE('Vicious','Demolition Expert');
  FX().forEach(f=>{if(f.cd)parts.push([f.cd,f.n]);if(f.mcd&&melee)parts.push([f.mcd,f.n])});
  const total=parts.reduce((x,[v])=>x+v,0);
  const sit:string[]=[];const P=(p:string,t:string)=>hasPerk(p)&&sit.push(p+': '+t);
  if(FX().some(f=>f.n==='Calmex'))sit.push('Calmex: +2 CD on sneak attacks');
  if(melee){P('Ninja','+2 CD on sneak attacks');P('Blitz','re-roll 1d20 if you moved into reach this turn');P('Slayer','spend 1 Luck to make a hit a critical');P('Adrenalin Rush','count STR as 10 while hurt');if(sk==='Unarmed')P('Paralyzing Palm','aimed strikes gain Stun')}
  if(ranged){P('Center Mass','torso shots at no penalty, re-roll 1d20');P('Awareness','Aim at a close target: next attack +Piercing 1');P('Concentrated Fire','re-roll up to 3 CD when spending extra ammo');P('Gun Fu','spend AP + ammo to hit extra targets');P('Quick Hands','2 AP for +2 Fire Rate');if(q.includes('Suppressed'))P('Mister Sandman','+2 CD on sneak attacks');if(th&&q.includes('Accurate'))P('Sniper','Aim to pick hit location free');if(q.some(x=>/Thrown/.test(x)))P('Heave Ho!','1 AP for one more range step')}
  P('Steady Aim','Aim for extra re-rolls');P('Finesse','once per fight re-roll all damage dice');P('Better Criticals','spend 1 Luck to make a hit a critical');P('Nerd Rage!','+'+pr('Nerd Rage!')+' CD below ¼ HP');P('Black Widow / Lady Killer','+1 CD vs your chosen gender');P('Entomologist','+Piercing 1 vs insects');P('Hunter','Vicious vs mutated animals');
  if(ty==='Radiation'||eff.Radioactive)P('Nuclear Physicist','+1 rad damage per Effect');
  if(has('fast')&&ranged)sit.push('Fast Shot: a second ranged attack costs 1 AP, but you can’t Aim');
  let comp=20;if(q.includes('Unreliable'))comp--;if(has('heavy')&&melee)comp--;
  const effs=Object.keys(eff).map(k=>k==='Piercing'?'Piercing '+eff.Piercing:k);
  // gun bash / bayonet
  let bash=null;const gun=['Small Guns','Energy Weapons','Big Guns'].includes(sk)&&!RW[n];
  if(gun){const btn=rank('Melee Weapons')+valP('STR'),bc=19+(has('heavy')?0:1);
    if(A.bay)bash={n:'Bayonet',tn:btn,dmg:A.bay[0]+D.melee,eff:['Piercing 1'],comp:bc};
    else if(A.shred)bash={n:'Shredder',tn:btn,dmg:(+fr||0)+D.melee,eff:[],comp:bc};
    else bash={n:'Gun bash',tn:btn,dmg:(th?3:2)+D.melee,eff:['Stun'].concat(hasPerk('Basher')?['Vicious']:[]),comp:bc};
    bash.parts=(bash.n==='Gun bash'?(th?'3 two-handed':'2 one-handed'):bash.n==='Shredder'?fr+' (fire rate)':'4 bayonet')+(D.melee?' +'+D.melee+' STR':'')}
  const gat=q.includes('Gatling');
  return{n,name:i.label&&VAR[i.label]&&!(st.wmods[i.id]&&Object.keys(st.wmods[i.id]).length>Object.keys(VAR[i.label][1]).length)?i.label:A.name,sk,a,av:valP(a),r,tn:valP(a)+r,tag,crit:tag&&r>0?r:1,comp,parts,total,effs,gained,ty,fr,rg,q,note:A.notes.join(' '),sit,ranged,melee,bash,A,gat,ammo:ammoOf(i),shots:A.shots,perks:A.perks};
}
// ---- ammo
export function amtOf(s){const m=s.match(/(\d+) \+ (\d+) CD/);if(m)return{n:+m[1]+(st.rolls[s]??0),unrolled:st.rolls[s]===undefined};const c=s.match(/^(\d+) /);return{n:c?+c[1]:1,unrolled:false}}
export function ammoStart(){
  wsync();const {pack,tag}=itemsFor(),I=winv(),out={},un={};
  const put=(t,s)=>{if(!t)return;const a=amtOf(s);out[t]=(out[t]||0)+a.n;if(a.unrolled)un[t]=1};
  const firstGun=sk=>{const g=I.find(i=>W[i.n]&&W[i.n][0]===sk&&st.weq[i.id]);return g?ammoOf(g):null};
  [...pack,...tag].forEach(s=>{const lo=s.toLowerCase();
    if(/fusion cell/.test(lo))put('Fusion Cell',s);
    else if(/rounds of ammo for that gun/.test(lo)){const g=I.find(i=>i.kit&&W[i.n]&&W[i.n][0]==='Small Guns');put(g?ammoOf(g):'Gun ammo',s)}
    else if(/extra rounds for a gun/.test(lo))put(firstGun('Small Guns')||'Small Guns ammo',s);
    else if(/rounds of (\S+) ammo/.test(lo))put(lo.match(/rounds of (\S+) ammo/)[1],s);
    else if(/flamer fuel/.test(lo))put('Flamer Fuel',s);
    else{const hit=KITW.find(([k])=>!k.startsWith('^')&&lo.includes(k));if(hit&&W[hit[1]]&&['Throwing','Explosives'].includes(W[hit[1]][0]))put(hit[1],s)}});
  I.filter(i=>RW[i.n]&&ammoOf(i)).forEach(i=>{out[ammoOf(i)]=(out[ammoOf(i)]||0)+20});
  return{start:out,un};
}
export function ammoCount(t){const s=ammoStart().start[t]||0;return Math.max(0,s+((st.ammoAdj||{})[t]||0))}
export function ammoTypes(){const s=ammoStart().start,t=new Set(Object.keys(s));winv().filter(i=>st.weq[i.id]).forEach(i=>{const a=ammoOf(i);if(a)t.add(a)});Object.keys(st.ammoAdj||{}).forEach(k=>t.add(k));return[...t]}
export function setAmmo(t,v){st.ammoAdj=st.ammoAdj||{};st.ammoAdj[t]=Math.max(0,v)-(ammoStart().start[t]||0)}

export const modSum=e=>{const o=[];if(e.set!=null)o.push('damage becomes '+e.set+' CD');if(e.d)o.push((e.d>0?'+':'')+e.d+' CD');if(e.fr)o.push((e.fr>0?'+':'')+e.fr+' Fire Rate');if(e.rg)o.push((e.rg>0?'+':'')+e.rg+' range');(e.add||[]).forEach(x=>o.push('gain '+(x==='Piercing'?'Piercing 1':x)));(e.rem||[]).forEach(x=>o.push('remove '+x));if(e.ty)o.push(e.ty+' damage');if(e.ammo)o.push(e.ammo+' ammo');if(e.shots)o.push(e.shots+' shots per attack');if(e.bay)o.push('bayonet: '+e.bay[0]+' CD melee');if(e.shred)o.push('melee damage = Fire Rate');if(e.note&&!o.length)o.push(e.note.replace(/\.$/,''));return o.join(', ')};
export let wmsg={};
/** tooltip text for a weapon quality or effect */
export const tipQ=(x:string):string=>{const k=/^Piercing/.test(x)?'Piercing':x;return QD[k]||''};
export function weapons(){wsync();const out=[];winv().filter(i=>st.weq[i.id]).forEach(i=>{const c=wcalc(i);out.push([c.name,c.sk,c.tn,c.tag?'Yes':'',c.total+' CD',c.effs.join(', '),c.ty,c.fr,c.rg,c.q.join(', '),c.ammo?String(ammoCount(c.ammo)):'']);
  if(c.bash&&st.weq[i.id])out.push(['  '+c.bash.n,'Melee Weapons',c.bash.tn,isTag('Melee Weapons')?'Yes':'',c.bash.dmg+' CD',c.bash.eff.join(', '),'Physical','','','',''])});return out}

export const noDraft=f=>{const k=st.lu;st.lu=null;try{return f()}finally{st.lu=k}};
export function luDone(lu){const p=lu.perk;if(!p)return true;if(p==='Intense Training')return!!lu.it;if(p==='Skilled')return lu.sk2.length===2;if(p==='Tag!')return!!lu.tagp;return true}
export function lvText(e){const o=[];if(e.hp)o.push('+1 max HP');if(e.skill)o.push('+1 '+e.skill);if(e.perk){let t='Perk: '+e.perk;if(e.it)t+=' ('+e.it+' +1)';if(e.sk2&&e.sk2.length)t+=' ('+e.sk2.join(', ')+')';if(e.tagp)t+=' (tagged '+e.tagp+')';o.push(t)}(e.skipped||[]).forEach(x=>o.push(x+' skipped'));return o.join('; ')||'nothing applied'}
// ---------- events ----------
export function gmPick(id:string,i:number){const tb=GMT.find(x=>x.id===id);const x=tb.rows[i];gmSet(tb,[i],x[0]===x[1]?x[0]:x[0]+'–'+x[1],true);all()}
// ---------- PDF ----------
export let dl=null;const getDl=()=>{try{return window.claude?Promise.race([window.claude.use('downloads'),new Promise(r=>setTimeout(()=>r(null),4000))]).then(x=>dl=x||dl,()=>dl):Promise.resolve(dl)}catch(e){return Promise.resolve(dl)}};setTimeout(getDl,50);
export function summary(){
  const o=O(),D=d(),{pack,tag}=itemsFor();
  const hand=robot()?[['Optics','1-2'],['Main body','3-8'],['Arm 1','9-11'],['Arm 2','12-14'],['Arm 3','15-17'],['Thruster','18-20']]:[['Head','1-2'],['Torso','3-8'],['Left arm','9-11'],['Right arm','12-14'],['Left leg','15-17'],['Right leg','18-20']];
  const tr=st.origin==='surv'?st.traits.map(t=>TRAITS.find(x=>x.id===t)).filter(t=>t.id!=='perk').map(t=>`${t.n}: ${t.g} Catch: ${t.b}`).join('\n'):'';
  const caps=capsNow();
  return{name:st.name,origin:o?o.n:'',level:level(),xp:st.xp,xpNext:xpFor(level()+1),special:D.S,
    skills:SK.map(([s,a])=>({name:s,attr:a,tag:isTag(s),rank:rank(s),tn:val(a)+rank(s)})),
    hp:D.hp,hpNow:curHP(),rads:st.rads||0,luckPts:D.luck,defense:D.def,initiative:D.init,melee:D.melee?'+'+D.melee+' CD':'-',carry:D.carry,caps,
    dr:{poison:D.poison==='Immune'?'Immune':D.poison},drLoc:drTable().map(r=>({phys:r.p,energy:r.e,rad:r.r==='Immune'?'Imm.':r.r})),locations:hand,armorText:worn().map(w=>`${w.a.n}${w.s!=null&&slots(w.a)[0]!=null?' ('+LOCN()[w.s]+')':''}: ${drs(w.a)}`).join('\n'),
    weapons:weapons(),
    traitText:o?`${o.trait}\n${o.tt}${tr?'\n\nSurvivor traits\n'+tr:''}`:'',
    perksText:[...new Set([...st.perks,...st.lv.map(e=>e.perk).filter(Boolean)])].map(n=>{const p=PERKS.find(x=>x[0]===n);return `${n} (rank ${perkRank(n)}/${p[1]}): ${p[3]}`}).join('\n\n')+(st.lv.length?'\n\nLEVEL LOG\n'+st.lv.map(e=>`L${e.to}: ${lvText(e)}`).join('\n'):''),
    gearText:(()=>{const L=invList().filter(i=>i.q>0);const tools=L.filter(i=>!i.it||i.it.cat==='tool').map(i=>(i.q>1?i.q+' × ':'')+i.n+(i.it&&i.it.e.note?' ('+i.it.e.note+')':'')+(i.it&&i.it.e.pack?' (+'+i.it.e.pack+'×STR carry)':''));return [...tools,...(st.trinket&&needsTrinket()?['','Trinket: '+st.trinket+' (once per quest, out of combat, reflect on it to regain 1 Luck Point)']:[]),'','Carrying '+Math.round(weightInfo().total)+' / '+D.carry+' lb'].join('\n')})(),
    ammoText:[...ammoTypes().map(t=>t+': '+ammoCount(t)),'',...invList().filter(i=>i.q>0&&i.it&&i.it.cat!=='tool').map(i=>i.q+' × '+i.n)].join('\n'),
    conditions:[...FX().map(f=>f.n+' ('+(f.dur||'active')+')'),...(st.addict||[]).map(a=>'Addicted: '+a)].join('\n'),
    notes:[st.concept,st.notes].filter(Boolean).join('\n\n')};
}
export function goPlay(){st.mode='play';st.played=1;st.tab=st.tab||'weapons'}
export function saveCode(){return btoa(unescape(encodeURIComponent(JSON.stringify(st))))}
export function loadSave(txt){
  txt=String(txt||'').trim();if(!txt){status('Paste a save code first.');return}
  let o=null;try{o=txt.startsWith('{')?JSON.parse(txt):JSON.parse(decodeURIComponent(escape(atob(txt.replace(/\s+/g,'')))))}catch(e){}
  if(!o||typeof o!=='object'||!('origin' in o)||!o.d){status('That doesn’t look like a save code from this creator — check you copied all of it.');return}
  st=Object.assign(blank(),o);if(st.step>5)st.step=5;st.mode='play';st.played=1;st.tab='sheet';all();request({open:'loaded'});
  status('Loaded '+(st.name||'your character')+'.');
}
// outside Claude (opened as a plain .html file or hosted elsewhere): use a normal browser download
export const standalone=()=>!window.claude;
export function plainDownload(data:any,fn:string,type?:string){const b=data instanceof Blob?data:new Blob([data],{type});const u=URL.createObjectURL(b);const a=document.createElement('a');a.href=u;a.download=fn;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000)}
export const dlFail=e=>{const c=e&&e.code;return c==='declined'?'Download cancelled.':c==='host_unavailable'?'This app can’t save files. Open the creator in a web browser or on a computer to download.':c==='rate_limited'?'Another save is still waiting for your answer — try again in a moment.':'Couldn’t save the file'+(c?' ('+c+')':'')+'.'};
export async function saveFile(){
  const fn=(st.name||'character').replace(/[^\w \-]/g,'').trim().replace(/\s+/g,' ')+' - Fallout character.json';
  if(standalone()){plainDownload(JSON.stringify(st,null,1),fn,'application/json');status('Saved '+fn+' to your downloads. Use Load a save → Load from file to open it again.');return}
  if(!dl)await getDl();
  if(!dl){status('Saving files isn’t available on this shared link — use Copy save code instead.');return}
  status('Check for a prompt to allow the download…');
  try{await dl.save({filename:fn,data:JSON.stringify(st,null,1)});status('Saved '+fn+'. Use Load a save → Load from file to open it again.')}catch(e){status(dlFail(e)+' You can use Copy save code instead.')}
}
export let pdfLibP=null;
export function loadPdfLib(){
  if((window as any).PDFLib)return Promise.resolve((window as any).PDFLib);
  if(pdfLibP)return pdfLibP;
  const urls=['https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js','https://unpkg.com/pdf-lib@1.17.1/dist/pdf-lib.min.js','https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js'];
  pdfLibP=urls.reduce((p,u)=>p.catch(()=>new Promise((res,rej)=>{if((window as any).PDFLib)return res((window as any).PDFLib);const s=document.createElement('script');s.src=u;const t=setTimeout(()=>rej(new Error('timeout')),12000);s.onload=()=>{clearTimeout(t);(window as any).PDFLib?res((window as any).PDFLib):rej(new Error('no lib'))};s.onerror=()=>{clearTimeout(t);rej(new Error('load failed'))};document.head.appendChild(s)})),Promise.reject(new Error('start')));
  pdfLibP.catch(()=>{pdfLibP=null});
  return pdfLibP;
}
/** link to the built PDF when the host can't download it */
export let pdfFallback='';
export async function makePDF(){pdfFallback='';
  status('Building PDF…');
  try{await loadPdfLib()}catch(e){status('Couldn’t load the PDF tool — check your internet connection and try again.');return}
  try{
    const bytes=await buildSheet((window as any).PDFLib,summary());
    const fn=(st.name||'character').replace(/[^\w \-]/g,'').trim().replace(/\s+/g,' ')+' - Fallout sheet.pdf';
    const blob=new Blob([bytes],{type:'application/pdf'});
    if(standalone()){plainDownload(blob,fn);status('Saved '+fn+' to your downloads.');return}
    if(!dl)await getDl();
    if(dl){status('Check for a prompt to allow the download…');try{await dl.save({filename:fn,data:blob});status('Saved '+fn+'.');return}catch(e){status(dlFail(e));return}}
    pdfFallback=URL.createObjectURL(blob);status('');
  }catch(e){status('Could not build the PDF: '+e.message)}
}
// Builds a fillable A4 character sheet. c = flat character summary.
export async function buildSheet(PDFLib, c) {
  const { PDFDocument, StandardFonts, rgb } = PDFLib;
  const doc = await PDFDocument.create();
  doc.setTitle((c.name || 'Character') + ' - Fallout 2d20 character sheet');
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const form = doc.getForm();
  const BLUE = rgb(0.11, 0.23, 0.42), GOLD = rgb(0.95, 0.76, 0.19), INK = rgb(0.1, 0.1, 0.12), LINE = rgb(0.62, 0.66, 0.74), PALE = rgb(0.94, 0.95, 0.98), WHITE = rgb(1, 1, 1);
  const W = 595, H = 842, M = 28;
  let n = 0;
  const S = v => (v === undefined || v === null) ? '' : String(v);

  function page() { return doc.addPage([W, H]); }
  function txt(p, s, x, y, o: any = {}) {
    p.drawText(S(s), { x, y, size: o.size || 8, font: o.bold ? bold : font, color: o.color || INK });
  }
  function band(p, title, x, y, w) {
    p.drawRectangle({ x, y: y - 14, width: w, height: 14, color: BLUE });
    txt(p, title.toUpperCase(), x + 5, y - 10.5, { size: 8, bold: true, color: WHITE });
    return y - 14;
  }
  // text field; y is TOP edge
  function field(p, name, x, y, w, h, value, o: any = {}) {
    const f = form.createTextField(name + '_' + (n++));
    if (o.multi) f.enableMultiline();
    if (o.center) f.setAlignment(1);
    f.setText(S(value));
    f.addToPage(p, { x, y: y - h, width: w, height: h, font, borderColor: LINE, borderWidth: 0.6, backgroundColor: o.bg || WHITE, textColor: INK });
    f.setFontSize(o.size || (o.multi ? 8 : (h > 18 ? 11 : 8)));
    return f;
  }
  function box(p, name, label, x, y, w, h, value, o: any = {}) {
    txt(p, label, x, y - 8, { size: 6.5, bold: true, color: BLUE });
    field(p, name, x, y - 10, w, h, value, Object.assign({ center: true }, o));
  }
  function check(p, name, x, y, on) {
    const cb = form.createCheckBox(name + '_' + (n++));
    cb.addToPage(p, { x, y: y - 9, width: 9, height: 9, borderColor: BLUE, borderWidth: 0.8, backgroundColor: WHITE, textColor: BLUE });
    if (on) cb.check();
  }

  // ---------- PAGE 1 ----------
  const p = page();
  p.drawRectangle({ x: 0, y: H - 58, width: W, height: 58, color: BLUE });
  p.drawRectangle({ x: 0, y: H - 62, width: W, height: 4, color: GOLD });
  txt(p, 'WASTELAND CHARACTER SHEET', M, H - 26, { size: 15, bold: true, color: WHITE });
  txt(p, 'Fallout: The Roleplaying Game (2d20)', M, H - 40, { size: 8, color: GOLD });
  let y = H - 72;
  box(p, 'name', 'NAME', M, y, 200, 18, c.name, { center: false });
  box(p, 'origin', 'ORIGIN', M + 208, y, 150, 18, c.origin, { center: false });
  box(p, 'level', 'LEVEL', M + 366, y, 40, 18, c.level || 1);
  box(p, 'xp', 'XP', M + 414, y, 60, 18, c.xp || 0);
  box(p, 'xpnext', 'NEXT LEVEL', M + 482, y, 57, 18, c.xpNext || 100);

  // S.P.E.C.I.A.L.
  y -= 36;
  y = band(p, 'S.P.E.C.I.A.L.', M, y, W - 2 * M);
  const sp = ['STR', 'PER', 'END', 'CHA', 'INT', 'AGI', 'LCK'], spn = ['Strength', 'Perception', 'Endurance', 'Charisma', 'Intelligence', 'Agility', 'Luck'];
  const cw = (W - 2 * M) / 7;
  sp.forEach((k, i) => {
    const x = M + i * cw;
    p.drawRectangle({ x: x + 2, y: y - 44, width: cw - 4, height: 40, color: PALE });
    txt(p, spn[i], x + 6, y - 12, { size: 7, bold: true, color: BLUE });
    field(p, 'special_' + k, x + (cw - 34) / 2, y - 15, 34, 26, c.special && c.special[k], { center: true, size: 14 });
  });
  y -= 52;

  // Skills (left) and stats (right)
  const LW = 262, RX = M + LW + 12, RW = W - M - RX;
  let ly = band(p, 'Skills', M, y, LW);
  txt(p, 'SKILL', M + 4, ly - 9, { size: 6, bold: true, color: BLUE });
  txt(p, 'ATTR', M + 140, ly - 9, { size: 6, bold: true, color: BLUE });
  txt(p, 'TAG', M + 176, ly - 9, { size: 6, bold: true, color: BLUE });
  txt(p, 'RANK', M + 202, ly - 9, { size: 6, bold: true, color: BLUE });
  txt(p, 'TN', M + 236, ly - 9, { size: 6, bold: true, color: BLUE });
  ly -= 12;
  (c.skills || []).forEach((s, i) => {
    const rh = 15.4;
    if (i % 2 === 0) p.drawRectangle({ x: M, y: ly - rh, width: LW, height: rh, color: PALE });
    txt(p, s.name, M + 4, ly - 10.5, { size: 8 });
    txt(p, s.attr, M + 140, ly - 10.5, { size: 7.5, color: BLUE });
    check(p, 'tag_' + s.name.replace(/\W/g, ''), M + 178, ly - 3, s.tag);
    field(p, 'rank_' + s.name.replace(/\W/g, ''), M + 200, ly - 1.5, 24, rh - 3, s.rank, { center: true });
    field(p, 'tn_' + s.name.replace(/\W/g, ''), M + 230, ly - 1.5, 28, rh - 3, s.tn, { center: true });
    ly -= rh;
  });
  txt(p, 'TN = attribute + rank. Roll 2d20: each die at or under TN is a success.', M, ly - 9, { size: 6.2, color: BLUE });
  txt(p, 'Tagged skill: a die at or under the rank is a critical (2 successes).', M, ly - 17, { size: 6.2, color: BLUE });

  let ry = band(p, 'Health & stats', RX, y, RW);
  ry -= 4;
  const bw = (RW - 12) / 4;
  box(p, 'hpmax', 'MAX HP', RX, ry, bw, 22, c.hp);
  box(p, 'hpnow', 'CURRENT HP', RX + bw + 4, ry, bw, 22, c.hpNow ?? c.hp);
  box(p, 'luckmax', 'LUCK PTS', RX + 2 * (bw + 4), ry, bw, 22, c.luckPts);
  box(p, 'lucknow', 'LUCK NOW', RX + 3 * (bw + 4), ry, bw, 22, c.luckPts);
  ry -= 38;
  box(p, 'defense', 'DEFENSE', RX, ry, bw, 22, c.defense);
  box(p, 'init', 'INITIATIVE', RX + bw + 4, ry, bw, 22, c.initiative);
  box(p, 'melee', 'MELEE BONUS', RX + 2 * (bw + 4), ry, bw, 22, c.melee);
  box(p, 'carry', 'CARRY (LBS)', RX + 3 * (bw + 4), ry, bw, 22, c.carry);
  ry -= 38;
  box(p, 'rads', 'RADS TAKEN', RX, ry, bw, 22, c.rads || 0);
  box(p, 'poison', 'POISON DR', RX + bw + 4, ry, bw, 22, c.dr && c.dr.poison);
  box(p, 'caps', 'CAPS', RX + 2 * (bw + 4), ry, bw * 2 + 4, 22, c.caps);
  ry -= 40;
  ry = band(p, 'Damage resistance by location', RX, ry, RW);
  const cols = ['LOCATION', 'd20', 'PHYS', 'ENERGY', 'RAD'], cx = [RX + 4, RX + 82, RX + 116, RX + 162, RX + 208];
  cols.forEach((t, i) => txt(p, t, cx[i], ry - 9, { size: 6, bold: true, color: BLUE }));
  ry -= 12;
  (c.locations || []).forEach((L, i) => {
    const rh = 15;
    if (i % 2 === 0) p.drawRectangle({ x: RX, y: ry - rh, width: RW, height: rh, color: PALE });
    txt(p, L[0], RX + 4, ry - 10.5, { size: 8 });
    txt(p, L[1], RX + 82, ry - 10.5, { size: 7, color: BLUE });
    ['phys', 'energy', 'rad'].forEach((k, j) => field(p, 'dr_' + k + '_' + i, cx[j + 2], ry - 1.5, 36, rh - 3, (c.drLoc && c.drLoc[i] ? c.drLoc[i][k] : (c.dr && c.dr[k])) ?? 0, { center: true }));
    ry -= rh;
  });
  ry -= 6;
  ry = band(p, 'Injuries / conditions', RX, ry, RW);
  field(p, 'injuries', RX, ry - 2, RW, Math.max(30, ry - (ly - 22) - 2), c.conditions || '', { multi: true });

  // Weapons
  y = Math.min(ly - 26, ry) - 4;
  y = band(p, 'Weapons', M, y, W - 2 * M);
  const wc: [string, number][] = [['WEAPON', 128], ['SKILL', 58], ['TN', 20], ['TAG', 22], ['DAMAGE', 36], ['EFFECTS', 64], ['TYPE', 40], ['RATE', 24], ['RANGE', 30], ['QUALITIES', 86], ['AMMO', 31]];
  let x = M;
  wc.forEach(([t, w]) => { txt(p, t, x + 3, y - 9, { size: 6, bold: true, color: BLUE }); x += w; });
  y -= 12;
  const rows = Math.min(10, Math.max(4, Math.floor((y - M - 4) / 17)));
  for (let r = 0; r < rows; r++) {
    x = M;
    const wv = (c.weapons || [])[r] || [];
    wc.forEach(([t, w], j) => { field(p, 'wpn_' + r + '_' + t, x + 1, y - 1, w - 2, 15, wv[j] ?? '', { size: ['WEAPON','EFFECTS','QUALITIES'].includes(t) ? 6 : 7 }); x += w; });
    y -= 17;
  }

  // ---------- PAGE 2 ----------
  const q = page();
  q.drawRectangle({ x: 0, y: H - 34, width: W, height: 34, color: BLUE });
  q.drawRectangle({ x: 0, y: H - 37, width: W, height: 3, color: GOLD });
  txt(q, (c.name || 'Character').toUpperCase() + '  -  PERKS, TRAITS & GEAR', M, H - 23, { size: 12, bold: true, color: WHITE });
  const half = (W - 2 * M - 12) / 2;
  let ty = H - 50;
  let a = band(q, 'Origin trait', M, ty, half);
  field(q, 'trait', M, a - 2, half, 150, c.traitText, { multi: true });
  let b = band(q, 'Perks & survivor traits', M + half + 12, ty, half);
  field(q, 'perks', M + half + 12, b - 2, half, 150, c.perksText, { multi: true });
  ty = a - 162;
  a = band(q, 'Equipment', M, ty, half);
  field(q, 'gear', M, a - 2, half, 300, c.gearText, { multi: true });
  b = band(q, 'Armor & clothing worn', M + half + 12, ty, half);
  field(q, 'armor', M + half + 12, b - 2, half, 130, c.armorText || '', { multi: true });
  b = band(q, 'Ammo & consumables', M + half + 12, b - 140, half);
  field(q, 'ammo', M + half + 12, b - 2, half, 142, c.ammoText || '', { multi: true });
  ty = a - 312;
  a = band(q, 'Background, appearance & notes', M, ty, W - 2 * M);
  field(q, 'notes', M, a - 2, W - 2 * M, a - 2 - M - 14, c.notes || '', { multi: true });
  txt(q, 'Combat Dice (CD): roll d6 - 1 = 1 dmg, 2 = 2 dmg, 3-4 = 0, 5-6 = 1 dmg + an Effect.', M, M - 2, { size: 7, color: BLUE });

  form.updateFieldAppearances(font);
  return await doc.save();
}



/** background sync: pull gifts / GM roster every 20 s and when the tab becomes visible */
export function startBackground(){
  const tick=()=>{if(document.hidden)return;if(st.sync)pullGifts();if(G.code&&st.mode==='gm')loadRoster()};
  const iv=setInterval(tick,20000);document.addEventListener('visibilitychange',tick);
  const t0=setTimeout(()=>{if(st.sync){pullGifts();refreshInfo();syncSoon()}if(G.code&&st.mode==='gm')loadRoster()},800);
  return()=>{clearInterval(iv);clearTimeout(t0);document.removeEventListener('visibilitychange',tick)};
}

// ---------- actions (what the buttons and fields do) ----------
const top = () => { try { scrollTo(0, 0); } catch (e) { /* tests / no window */ } };
const toggleIn = (a: string[] | undefined, k: string) => (a || []).includes(k) ? (a || []).filter((x) => x !== k) : (a || []).concat([k]);
export const act = {
  // build
  go(step: number) { st.step = step; all(); top(); },
  back() { st.step = Math.max(0, st.step - 1); all(); top(); },
  next() { if (st.step === 5) goPlay(); else st.step++; all(); top(); },
  startPlay() { goPlay(); all(); top(); },
  setName(v: string) { st.name = v; save(); notify(); },
  setConcept(v: string) { st.concept = v; save(); notify(); },
  setNotes(v: string) { st.notes = v; save(); notify(); },
  setTrinket(v: string) { st.trinket = v; save(); notify(); },
  origin(o: string) { if (st.origin !== o) { st.origin = o; st.d = { STR: 0, PER: 0, END: 0, CHA: 0, INT: 0, AGI: 0, LCK: 0 }; st.traits = []; st.gifted = []; st.pack = ''; st.picks = {}; st.rolls = {}; st.eq = {}; st.seen = {}; st.weq = {}; st.wseen = {}; st.tags = st.tags.filter((x) => x !== 'Survival' || o !== 'ghoul'); st.perks = []; } all(); },
  trait(t: string) { const i = st.traits.indexOf(t); if (i >= 0) st.traits.splice(i, 1); else if (st.traits.length < 2) st.traits.push(t); if (!has('edu') && st.tags.length > tagMax()) st.tags.length = tagMax(); if (!has('perk') && st.perks.length > 1) st.perks.length = 1; all(); },
  gifted(g: string) { const i = st.gifted.indexOf(g); if (i >= 0) st.gifted.splice(i, 1); else if (st.gifted.length < 2 && val(g) < amax(g)) st.gifted.push(g); all(); },
  attr(k: string, v: number) { const nv = val(k) + v; if (nv >= base(k) - 1 && nv <= amax(k) && (v < 0 || spLeft() > 0)) st.d[k] += v; all(); },
  preset(name: string) {
    const arr = ({ bal: [6, 6, 6, 6, 6, 5, 5], foc: [8, 7, 6, 6, 5, 4, 4], spe: [9, 8, 5, 5, 5, 4, 4] } as any)[name];
    if (!arr) { st.d = { STR: 0, PER: 0, END: 0, CHA: 0, INT: 0, AGI: 0, LCK: 0 }; all(); return; }
    const w: any = Object.fromEntries(SP.map((k) => [k, 0])); st.tags.forEach((s) => { const a = SK.find((x) => x[0] === s)[1]; w[a] += 2; }); SP.forEach((k, i) => w[k] += (7 - i) * 0.01); if (O() && O().mod) for (const k in O().mod) w[k] += 3;
    const order = [...SP].sort((a, b) => w[b] - w[a]); order.forEach((k, i) => { st.d[k] = Math.max(-1, Math.min(amax(k), arr[i] + (base(k) - 5)) - base(k)); });
    while (spLeft() < 0) { const k = SP.filter((k) => st.d[k] > -1).sort((a, b) => val(b) - val(a))[0]; if (!k) break; st.d[k]--; }
    all();
  },
  tag(s: string) { const i = st.tags.indexOf(s); if (i >= 0) st.tags.splice(i, 1); else if (st.tags.length < tagMax()) { st.tags.push(s); st.buy[s] = Math.min(st.buy[s] || 0, 1); } all(); },
  skill(s: string, v: number) { if (v < 0 && (st.buy[s] || 0) > 0) st.buy[s]--; if (v > 0 && rank(s) < 3 && skLeft() > 0) st.buy[s] = (st.buy[s] || 0) + 1; all(); },
  perk(n: string) { const i = st.perks.indexOf(n); if (i >= 0) st.perks.splice(i, 1); else { if (st.perks.length >= perkMax()) st.perks.shift(); st.perks.push(n); } all(); },
  pack(pk: string) { if (st.pack !== pk) { st.pack = pk; st.rolls = {}; st.eq = {}; st.seen = {}; st.weq = {}; st.wseen = {}; } all(); },
  pick(k: string, v: string) { st.picks[k] = v; all(); },
  rollGear() { rollAll(); all(); },
  rollTrinket() { st.trinket = TRINK[1 + Math.floor(Math.random() * 20) - 1]; all(); },
  // modes and tabs
  tab(t: string) { st.tab = t; all(); top(); },
  gmOpen() { st.gmPrev = st.mode; st.mode = 'gm'; all(); top(); if (G.code) loadRoster(); },
  gmBack() { st.mode = st.gmPrev === 'play' ? 'play' : 'build'; all(); top(); },
  gmTab(t: string) { st.gmTab = t; all(); top(); if (G.code) loadRoster(); },
  toPlay() { st.mode = 'play'; all(); top(); },
  editChar() { st.mode = 'build'; st.step = 0; all(); top(); },
  loadHeader() { st.mode = 'play'; st.tab = 'sheet'; all(); request({ open: 'load' }); },
  wipe() { st = blank(); st.mode = 'build'; all(); top(); },
  toggleInfo(k: string) { st.info = st.info || {}; st.info[k] = !st.info[k]; all(); },
  toggleIcons() { UI.icons = !UI.icons; saveUI(); notify(); },
  // status bar
  hp(v: number) { setHP(curHP() + v); invMsg = ''; all(); },
  luck(v: number) { st.luckCur = Math.max(0, Math.min(d().luck, luckCur() + v)); all(); },
  rad(v: number) { st.rads = Math.max(0, (st.rads || 0) + v); if (st.hpCur != null) st.hpCur = Math.min(st.hpCur, d().hp); invMsg = ''; all(); },
  luckFull() { const was = luckCur(); st.luckCur = null; invMsg = ''; all(); const m = d().luck; toast(was >= m ? 'Luck Points already full (' + m + ').' : 'Luck Points refilled: ' + was + ' → ' + m + '.'); flashStat(2); },
  hpFull() { const was = curHP(); st.hpCur = null; invMsg = ''; all(); const m = d().hp; toast(was >= m ? 'HP already full (' + m + ').' : 'Healed to full: ' + was + ' → ' + m + ' HP.' + (st.rads ? ' Radiation still lowers your max; use RadAway to clear it.' : '')); flashStat(0); },
  endScene() { const gone = FX().filter((f) => f.dur === 'this scene' || f.dur === 'Brief'); gone.forEach((f) => endFx(f.id, true)); invMsg = ''; all(); toast(gone.length ? 'Scene over: ' + gone.map((f) => f.n).join(', ') + ' wore off.' : 'Scene over. No short effects were active.'); },
  newSession() { st.doses = {}; invMsg = ''; all(); toast('New session: dose counts reset.'); },
  // weapons and ammo
  weaponEquip(id: string, on: boolean) { st.weq = st.weq || {}; st.weq[id] = on; all(); },
  fire(id: string) { const i = winv().find((x) => x.id === id); if (i) { const c = wcalc(i), ext = Math.min(+(st.wext || {})[i.id] || 0, +c.fr || 0), cost = (c.gat ? 10 : c.shots) * (1 + ext), left = ammoCount(c.ammo); if (left >= cost) { setAmmo(c.ammo, left - cost); st.lastShot = { t: c.ammo, cost, name: c.name }; wmsg = {}; wmsg[i.id] = `Used ${cost} → ${left - cost} left. Roll 2d20 vs TN ${c.tn}, then ${c.total + ext * (c.gat ? 2 : 1)} CD.`; } } all(); },
  extraShots(id: string, v: number) { st.wext = st.wext || {}; st.wext[id] = Math.max(0, (+st.wext[id] || 0) + v); all(); },
  ammoAdd(t: string, v: number) { setAmmo(t, ammoCount(t) + v); st.amFlash = [t]; all(); st.amFlash = []; },
  ammoSet(t: string, v: number) { setAmmo(t, v); all(); },
  ammoUndo() { const l = st.lastShot; if (l) { setAmmo(l.t, ammoCount(l.t) + l.cost); st.lastShot = null; wmsg = {}; } all(); },
  /** returns true if anything changed */
  ammoReset() { const changed = ammoTypes().filter((x) => ((st.ammoAdj || {})[x] || 0) !== 0); st.ammoAdj = {}; st.lastShot = null; wmsg = {}; st.amFlash = ammoTypes(); all(); st.amFlash = []; return changed.length > 0; },
  ammoAuto(on: boolean) { st.ammoManual = !on; all(); },
  weaponMod(id: string, sl: string, value: string) {
    st.wmods = st.wmods || {}; st.wmods[id] = st.wmods[id] || {}; st.wmods[id][sl] = value || undefined; const i = winv().find((x) => x.id === id);
    if (i && i.n === 'Pipe Bolt-Action' && value) { if (sl === 'Grip') delete st.wmods[id].Stock; if (sl === 'Stock') delete st.wmods[id].Grip; }
    if (i && i.n === 'Laser Musket' && sl === 'Muzzle' && value && !/Bracketed/.test(st.wmods[id].Barrel || '')) { st.wmods[id].Muzzle = undefined; wmsg = {}; wmsg[id] = 'Fit a bracketed barrel before a muzzle mod.'; }
    st.wopen = id; all();
  },
  weaponOpen(id: string, open: boolean) { if (open) st.wopen = id; else if (st.wopen === id) st.wopen = null; },
  weaponAdd(n: string) { const id = 'add:' + Date.now(); st.wadd = (st.wadd || []).concat([{ id, n }]); st.weq = st.weq || {}; st.weq[id] = true; all(); request({ scroll: true, focus: 'weapons' }); },
  weaponRemove(id: string) { st.wadd = (st.wadd || []).filter((x) => x.id !== id); all(); },
  fav(id: string) { st.fav = st.fav || {}; if (st.fav[id]) delete st.fav[id]; else st.fav[id] = 1; all(); },
  stash(id: string) { st.stash = st.stash || {}; if (st.stash[id]) delete st.stash[id]; else { st.stash[id] = 1; if (st.weq) delete st.weq[id]; } all(); },
  // armour
  equip(id: string, slot: number | null) { equip(id, slot); all(); },
  unequip(id: string) { const fr = inv().find((i) => i.id === id); delete st.eq[id]; if (fr && fr.a.t === 'frame') worn().forEach((w) => { if (w.a.t === 'pa') delete st.eq[w.id]; }); flash(''); all(); },
  apparelRemove(id: string) { st.added = (st.added || []).filter((x) => x.id !== id); flash(''); all(); },
  apparelAdd(n: string) { st.added = (st.added || []).concat([{ id: 'add:' + Date.now(), n }]); flash('Added ' + n + '. Tap Equip to wear it.'); all(); request({ scroll: true, focus: 'armour' }); },
  gmOK(on: boolean) { st.gmOK = on; flash(''); all(); },
  paPower(on: boolean) { st.paOff = !on; all(); },
  paHP(id: string, v: number) { st.paDmg = st.paDmg || {}; const w = worn().find((x) => x.id === id); if (w) { st.paDmg[w.id] = Math.max(0, Math.min(w.a.hp, (st.paDmg[w.id] || 0) - v)); if (paHP(w) > 0 && v > 0 && st.paBrk) delete st.paBrk[w.id]; } all(); },
  paRepair(id: string) { if (st.paDmg) delete st.paDmg[id]; if (st.paBrk) delete st.paBrk[id]; st.paMsg = ''; all(); },
  paHit(dmg: number, ty: string, li: number) { paHit(dmg, ty, li); all(); },
  // inventory
  use(id: string) { useItem(id); all(); },
  invQty(id: string, v: number) { const i = invList().find((x) => x.id === id); if (i) { st.invAdj = st.invAdj || {}; if (!(v < 0 && i.q <= 0)) st.invAdj[id] = (st.invAdj[id] || 0) + v; } all(); },
  invRemove(id: string) { st.invAdd = (st.invAdd || []).filter((x) => x.id !== id); all(); },
  invAdd(n: string, q: number) { q = Math.max(1, q || 1); st.invAdd = (st.invAdd || []).concat([{ id: 'add:' + Date.now(), n, q }]); invMsg = 'Added ' + q + ' × ' + n + '.'; all(); request({ scroll: true, focus: 'inventory' }); },
  invCustom(o: { n: string; q: number; w: number; note: string }) { const n = o.n.trim(); if (!n) { invMsg = 'Give the item a name.'; all(); return false; } st.invAdd = (st.invAdd || []).concat([{ id: 'add:' + Date.now(), n, q: Math.max(1, o.q || 1), w: Math.max(0, o.w || 0), note: o.note.trim() }]); invMsg = 'Added ' + n + '.'; all(); return true; },
  toolEquip(id: string, on: boolean) { st.tooleq = st.tooleq || {}; st.tooleq[id] = on; all(); },
  endFx(id: string) { endFx(id); all(); },
  unaddict(a: string) { st.addict = (st.addict || []).filter((x) => x !== a); all(); },
  caps(v: number) { if (capsNow() + v >= 0) st.capsAdj = (st.capsAdj || 0) + v; all(); },
  capsSet(v: number) { st.capsAdj = (st.capsAdj || 0) + ((v || 0) - capsNow()); all(); },
  // status tab
  injury(key: string) { st.inj = toggleIn(st.inj, key); all(); },
  condition(key: string) { st.cond = toggleIn(st.cond, key); all(); },
  ap(v: number) { st.ap = Math.max(0, Math.min(6, (st.ap || 0) + v)); all(); },
  apGM(v: number) { st.apGM = Math.max(0, (st.apGM || 0) + v); all(); },
  need(k: string, v: number) { const S = SURV(), L = NEEDS.find((x) => x[0] === k)[3]; S[k] = Math.max(0, Math.min(L.length - 1, S[k] + v)); all(); },
  fatigue(v: number) { const S = SURV(); S.f = Math.max(0, S.f + v); all(); },
  afterCombat() { const S = SURV(); S.t = Math.min(3, S.t + 1); S.s = Math.min(3, S.s + 1); all(); },
  slept() { SURV().s = 0; all(); },
  // level up
  xpAdd(v: number) { if (v > 0) st.xp += v; all(); },
  xpSet(v: number) { st.xp = Math.max(0, v || 0); all(); },
  lvStart() { st.lu = { to: level() + 1, i: 0, hp: false, skill: null, perk: null, it: null, sk2: [], tagp: null, skipped: [] }; st.justLevelled = false; all(); },
  lvUndo() { st.lv.pop(); st.justLevelled = false; all(); },
  lu(cmd: string) {
    const lu = st.lu; if (!lu) return;
    if (cmd === 'hp') { lu.hp = true; lu.i = 1; }
    else if (cmd === 'skip') { const nm = ['Max HP', 'Skill rank', 'Perk'][lu.i]; lu.skipped = lu.skipped.filter((x) => x !== nm).concat([nm]); if (lu.i === 0) lu.hp = false; if (lu.i === 1) lu.skill = null; if (lu.i === 2) { lu.perk = null; lu.it = null; lu.sk2 = []; lu.tagp = null; } lu.i++; }
    else if (cmd === 'next') { const nm = ['Max HP', 'Skill rank', 'Perk'][lu.i]; lu.skipped = lu.skipped.filter((x) => x !== nm); lu.i++; }
    else if (cmd === 'back') lu.i--;
    else if (cmd === 'cancel') st.lu = null;
    else if (cmd === 'finish') { const e = { to: lu.to, hp: lu.hp, skill: lu.skill, perk: lu.perk, it: lu.it, sk2: lu.sk2, tagp: lu.tagp, skipped: lu.skipped }; st.lu = null; st.lv.push(e); st.justLevelled = true; }
    else if (cmd === 'sk2clear') lu.sk2 = [];
    all();
  },
  luSkill(s: string) { const lu = st.lu; lu.skill = lu.skill === s ? null : s; all(); },
  luPerk(p: string) { const lu = st.lu; lu.perk = lu.perk === p ? null : p; lu.it = null; lu.sk2 = []; lu.tagp = null; all(); },
  luAttr(k: string) { st.lu.it = k; all(); },
  luSkilled(s: string) { if (st.lu.sk2.length < 2) st.lu.sk2.push(s); all(); },
  luTag(s: string) { const lu = st.lu; lu.tagp = lu.tagp === s ? null : s; all(); },
  luFilter(q: string, showAll: boolean) { st.luq = q; st.luall = showAll; all(); },
  // sheet: saves and PDF
  pdf() { makePDF(); },
  /** the save code; also tries to copy it */
  copyCode() { const code = saveCode(); try { navigator.clipboard.writeText(code).then(() => status('Save code copied — it’s also shown below.'), () => status('Couldn’t copy automatically here — copy the code from the box below.')); } catch (e) { status('Couldn’t copy automatically here — copy the code from the box below.'); } return code; },
  saveFile() { saveFile(); },
  load(txt: string) { loadSave(txt); },
  loadFile(f: File) { f.text().then(loadSave, () => status('Couldn’t read that file.')); },
  // GM: tables
  gmRollTable(id: string) { const tb = GMT.find((x) => x.id === id); const r = gmRoll(tb); if (tb.id === 'cd') { st.gmRes = st.gmRes || {}; st.gmRes.cd = { roll: r.roll, txt: r.txt, rows: [] }; } else gmSet(tb, r.rows, r.roll, false, r.qty); all(); },
  gmPickRow(id: string, i: number) { gmPick(id, i); },
  gmCD(v: number) { st.gmCD = Math.max(1, Math.min(30, v || 1)); save(); notify(); },
  gmTableOpen(id: string, open: boolean) { st.gmOpen = st.gmOpen || {}; st.gmOpen[id] = open; save(); },
  gmGiveResult(id: string) {
    const tb = GMT.find((x) => x.id === id), r = st.gmRes[tb.id];
    if (remoteTarget()) { (async () => { let ok = true; const parts = tb.id === 'nuka' ? [r.parts.join(', ')] : r.parts; for (const p of parts) ok = (await sendGift({ src: 'table', tid: tb.id, part: p, qty: r.qty }, p)) && ok; if (ok) { r.given = true; r.gmsg = 'Sent to ' + targetName() + '.'; } all(); })(); return; }
    const m: string[] = []; if (tb.id === 'nuka') m.push(gmGive(tb, r.parts.join(', '), r.qty)); else r.parts.forEach((p) => m.push(gmGive(tb, p, r.qty)));
    r.gmsg = m.filter(Boolean).join(' ') || 'Nothing to add for this result.'; r.given = !!m.filter(Boolean).length; all();
  },
  // GM: encounter
  foeAdd(name: string, count: number) { addFoe(name, Math.max(1, Math.min(12, count || 1))); st.encFsel = name; all(); },
  foeCustom(o: { n: string; hp: number; i: number; df: number; dr: string[]; bm: (number | null)[]; a: string; inv: string }) {
    const n = o.n.trim(); if (!n || !o.hp) { toast('Give the enemy a name and HP.'); return false; }
    const cf: any = { n, t: 'Custom', hp: o.hp, i: o.i || 0, df: o.df || 1, dr: o.dr.map((x) => x.trim() || '0'), bm: o.bm, a: o.a.split('\n').map((s) => s.trim()).filter(Boolean), s: '', inv: o.inv.trim(), custom: 1 };
    cf.custom = cf; encList().push({ id: 'e' + Date.now(), n, label: n, hp: o.hp, max: o.hp, i: cf.i, custom: cf, loot: null, log: '' }); all(); return true;
  },
  foeHP(id: string, v: number) { const e = encList().find((x) => x.id === id); if (e) { e.hp = Math.max(0, Math.min(e.max, e.hp + v)); e.dead = e.hp === 0 ? 1 : 0; e.log = ''; } all(); },
  /** loc = index into the foe's location table, or null to roll it */
  foeHit(id: string, dmg: number, ti: number, loc: number | null) {
    const e = encList().find((x) => x.id === id); st.encT = ti;
    if (e && dmg >= 0) { const f = foeOf(e); let where, l; if (loc != null) { l = locTable(f)[loc]; where = 'Aimed at ' + l[1]; } else { const x = rollLoc(f); l = x.l; where = 'Location d20 ' + x.r + ': ' + l[1]; } hitFoe(e, dmg, ti, l[2], where, l[3], l[1]); }
    all();
  },
  foeRemove(id: string) { st.enc = encList().filter((x) => x.id !== id); all(); },
  foeLoot(id: string) { const e = encList().find((x) => x.id === id); if (e) { rollLoot(e); e.lmsg = ''; } all(); },
  foeGive(id: string, k: number) {
    const e = encList().find((x) => x.id === id); const x = e && e.loot.find((y) => y.k === k); if (!x || x.got) { all(); return; }
    if (remoteTarget()) { x.got = 1; sendGift({ src: 'loot', x }, x.t).then((ok) => { if (!ok) x.got = 0; e.lmsg = ok ? 'Sent ' + x.t + ' to ' + targetName() + '.' : ''; all(); }); all(); return; }
    e.lmsg = giveLoot(x); x.got = 1; all();
  },
  foeInjury(id: string, key: string) { const e = encList().find((x) => x.id === id); if (e) e.inj = toggleIn(e.inj, key); all(); },
  foeCondition(id: string, key: string) { const e = encList().find((x) => x.id === id); if (e) e.cond = toggleIn(e.cond, key); all(); },
  encXP() {
    const xp = encList().filter((e) => e.dead).reduce((a, e) => a + (foeOf(e).xp || 0), 0); const add = xp - (st.encXPGiven || 0);
    if (remoteTarget()) { sendGift({ src: 'xp', q: add }, '+' + add + ' XP').then((ok) => { if (ok) st.encXPGiven = xp; all(); }); return; }
    st.xp = (st.xp || 0) + Math.max(0, add); st.encXPGiven = xp; toast('Added ' + add + ' XP to ' + (st.name || 'character') + '.'); all();
  },
  encClear() { st.enc = []; st.encXPGiven = 0; all(); },
  // GM: campaign
  campJoin(code: string) { joinCampaign(code); },
  campSync() { pushSync(); pullGifts(); refreshInfo(); },
  campLeave() { leaveCampaign(); },
  async gmCreate(name: string) { gmMsg = 'Creating…'; gmPaint(); try { const r = await rpc('create_campaign', { p_name: name }); G = { code: r.code, gm: r.gm_code, name: r.name, target: 'local' }; newCodes = r; saveG(); gmMsg = ''; roster = []; loadRoster(); } catch (e) { gmMsg = e.message; } gmPaint(); },
  async gmOpenCampaign(codeIn: string, gmIn: string) {
    const code = codeIn.trim().toUpperCase(), gm = gmIn.trim().toUpperCase();
    if (!/^GM-/.test(gm)) { gmMsg = gm === code || !gm ? 'Opening a campaign needs the GM code too (it starts with GM-). If you’re a player, tap “Join as a player” instead.' : 'That isn’t a GM code — GM codes start with GM-. If you’re a player, tap “Join as a player” instead.'; gmPaint(); return; }
    gmMsg = 'Checking…'; gmPaint();
    try { const ok = await rpc('gm_check', { p_code: code, p_gm: gm }); if (!ok) { gmMsg = 'That player code and GM code don’t match a campaign.'; gmPaint(); return; } const info = await rpc('campaign_info', { p_code: code }); G = { code, gm, name: (info && info.name) || 'Campaign', target: 'local' }; saveG(); gmMsg = ''; loadRoster(); } catch (e) { gmMsg = e.message; }
    gmPaint();
  },
  gmAsPlayer() { st.mode = st.gmPrev === 'play' ? 'play' : 'build'; if (st.mode === 'play') st.tab = 'sheet'; else st.step = 0; gmMsg = ''; all(); request({ open: 'join', focus: 'campcode' }); },
  gmCodesOk() { newCodes = null; gmPaint(); },
  gmRefresh() { loadRoster(); },
  gmClose() { G = {}; roster = null; saveG(); gmPaint(); },
  gmTarget(id: string, announce: boolean) { G.target = id; saveG(); gmPaint(); if (announce) toast('Loot, table results and XP now go to ' + targetName() + '.'); },
  gmRemovePlayer(id: string) { rpc('gm_remove', { p_code: G.code, p_gm: G.gm, p_char: id }).then(loadRoster, (e) => toast(e.message)); },
  gmPlayerOpen(id: string, open: boolean) { G.open = open ? id : (G.open === id ? null : G.open); saveG(); },
  gmSend(id: string, choice: string, qIn: number) {
    const [g, n] = choice.split('|'), q = Math.max(1, qIn || 1); const prev = G.target; G.target = id;
    const x = g === 'Caps' ? { kind: 'caps', q, t: q + ' caps' } : g === 'Ammo' ? { kind: 'ammo', am: n, q, t: q + ' ' + n } : { kind: 'item', t: n, q };
    const p = g === 'XP' ? { src: 'xp', q } : { src: 'custom', x }; const label = g === 'XP' ? '+' + q + ' XP' : g === 'Caps' ? q + ' caps' : (q > 1 ? q + ' × ' : '') + n;
    sendGift(p, label).then(() => { G.target = prev; saveG(); });
  },
  // dice roller
  openRoller(o: any) { openRoller(o || {}); },
  rollWeapon(id: string) { const i = winv().find((x) => x.id === id); if (i) { const c = wcalc(i), ext = Math.min(+(st.wext || {})[i.id] || 0, +c.fr || 0); openRoller({ label: c.name + ' · ' + c.sk, tn: c.tn, crit: c.crit, comp: c.comp, cd: c.total + ext * (c.gat ? 2 : 1), ctx: 'player' }); } },
  rollAttack(id: string, ai: number) { const e = encList().find((x) => x.id === id); if (e) { const f = foeOf(e), a = String((f.a || [])[ai] || ''), k = atkSkill(f, a), cd = (a.match(/(\d+)\s*CD/) || [])[1]; openRoller({ label: e.label + ': ' + a.split(':')[0] + (k ? ' (' + k.sk + ' ' + k.r + ')' : ''), crit: k ? (k.tag ? Math.max(1, +k.r || 1) : 1) : 1, cd: +cd || 0, ctx: 'gm' }); } },
  // dice roller panel
  rollerToggle() { if (R.open) { R.open = false; notify(); } else openRoller({}); },
  rollerClose() { R.open = false; notify(); },
  rollerDice(v: number) { R.n = Math.max(1, Math.min(5, R.n + v)); R.dice = []; R.sel = []; notify(); },
  rollerDiff(v: number) { R.diff = Math.max(0, Math.min(5, R.diff + v)); notify(); },
  rollerSet(k: 'tn' | 'crit' | 'comp' | 'cd', v: any) { if (k === 'crit') R.crit = Math.max(1, +v || 1); else if (k === 'comp') R.comp = +v; else if (k === 'cd') R.cd = +v || 0; else R.tn = v; notify(); },
  rollerRoll() { R.dice = Array.from({ length: R.n }, () => 1 + Math.floor(Math.random() * 20)); R.sel = []; notify(); },
  rollerReroll() { R.sel.forEach((i) => R.dice[i] = 1 + Math.floor(Math.random() * 20)); R.sel = []; notify(); },
  rollerSelect(i: number) { R.sel = R.sel.includes(i) ? R.sel.filter((x) => x !== i) : R.sel.concat([i]); notify(); },
  rollerDamage() { const n = Math.max(1, Math.min(30, R.cd || 1)); R.cd = n; R.cdd = Array.from({ length: n }, d6); notify(); },
  rollerMoreDamage() { R.cdd = R.cdd.concat([d6()]); R.cd = R.cdd.length; notify(); },
  rollerSaveAP(pool: 'party' | 'gm') { const { s } = rollSum(), fat = R.ctx === 'player' && !robot() ? ((st.surv || { f: 0 }).f || 0) : 0, ap = Math.max(0, s - R.diff - fat); if (pool === 'gm') st.apGM = (st.apGM || 0) + ap; else st.ap = Math.min(6, (st.ap || 0) + ap); R.dice = []; save(); toast(pool === 'gm' ? 'GM pool now ' + st.apGM + ' AP' : 'Party pool now ' + st.ap + ' AP' + ((st.ap || 0) >= 6 ? ' (max 6)' : '')); all(); },
};
export function problems(i:number):string[]{
  const p=[];
  if(i>=0&&!st.origin)p.push('Choose an origin.');
  if(st.origin==='surv'&&st.traits.length<2)p.push('Pick two Survivor traits (or one + Extra perk).');
  if(i>=1&&i!==0){if(spLeft()>0)p.push(`You have ${spLeft()} S.P.E.C.I.A.L. point(s) left.`);if(spLeft()<0)p.push('Too many S.P.E.C.I.A.L. points spent.');if(has('gift')&&st.gifted.length<2)p.push('Gifted: pick two attributes.')}
  if(i>=2){if(st.tags.length<tagMax())p.push(`Tag ${tagMax()-st.tags.length} more skill(s).`);if(skLeft()>0)p.push(`You have ${skLeft()} skill point(s) left.`);if(skLeft()<0)p.push('Too many skill points spent (your INT changed?).');if(st.origin==='bos'&&!st.tags.some(t=>['Energy Weapons','Science','Repair'].includes(t)))p.push('Brotherhood: tag Energy Weapons, Science or Repair.')}
  if(i>=3){if(st.perks.length<perkMax())p.push('Choose your perk.');st.perks.forEach(n=>{const pk=PERKS.find(x=>x[0]===n);if(pk&&perkMiss(pk,1,0).length)p.push(n+': you no longer meet its requirements.')})}
  if(i>=4&&!st.pack)p.push('Choose an equipment pack.');
  return i===0?p.slice(0,2):p;
}
