// Every action the UI can take. Each one changes the character (or GM/campaign state), then saves and re-renders.
// Grouped by screen: Build, navigation, stats bar, weapons, apparel, items, status, level up, sheet, GM tables, encounter, campaign, dice.
import { SKILLS, SPECIAL_KEYS } from '../data/attributes';
import { TRINKETS } from '../data/gear-packs';
import { ROLL_TABLES } from '../data/roll-tables';
import { NEEDS } from '../data/survival';
import { apparelInventory, equipApparel, setApparelMessage, wornApparel } from './apparel';
import {
  callServer,
  changePlayerCode,
  closeGmCampaign,
  createGmCampaign,
  dismissNewCampaignCodes,
  forgetCampaign,
  gmCampaign,
  joinCampaign,
  leaveCampaign,
  listCampaignCharacters,
  loadRoster,
  lootTargetName,
  openCampaignCharacter,
  openGmCampaign,
  pullGifts,
  pushCharacter,
  refreshCampaignInfo,
  remoteLootTarget,
  saveGmCampaign,
  sendGift,
  setGmMessage,
} from './campaign';
import {
  attribute,
  attributeMax,
  baseAttribute,
  characterLevel,
  currentOrigin,
  derivedStats,
  hasSurvivorTrait,
  isRobot,
  maxCreationPerks,
  maxTagSkills,
  skillPointsLeft,
  skillRank,
  specialPointsLeft,
} from './character';
import { openRoller, rollD6, roller, rollerResult } from './dice';
import {
  addEnemies,
  applyHitToEnemy,
  attackSkill,
  encounterEnemies,
  enemyStats,
  giveLoot,
  hitLocationTable,
  rollHitLocation,
  rollLoot,
} from './encounter';
import { rollAllGear } from './gear';
import {
  activeEffects,
  currentCaps,
  currentHP,
  currentLuck,
  itemInventory,
  removeEffect,
  setHP,
  setInventoryMessage,
  useItemAndUpdateNeeds,
} from './inventory';
import { downloadPdfSheet } from './pdf';
import { applyHitToPowerArmour, powerArmourPieceHP } from './power-armour';
import { giveTableResult, pickTableRow, rollOnTable, setTableResult } from './roll-tables';
import { loadSaveCode, makeSaveCode, saveToFile } from './save';
import {
  character,
  commitChange,
  flashStatBox,
  newCharacter,
  notify,
  replaceCharacter,
  requestUi,
  saveCharacter,
  saveUiPrefs,
  scrollToTop,
  setSheetStatus,
  showToast,
  startPlaying,
  toggleInList,
  uiPrefs,
} from './store';
import { survivalNeeds } from './survival';
import {
  ammoCount,
  ammoTypes,
  clearWeaponMessages,
  setAmmo,
  setWeaponMessage,
  weaponInventory,
  weaponStats,
} from './weapons';

export const actions = {
  // ---------- Build mode ----------
  goToStep(step: number) {
    character.step = step;
    commitChange();
    scrollToTop();
  },
  previousStep() {
    character.step = Math.max(0, character.step - 1);
    commitChange();
    scrollToTop();
  },
  nextStep() {
    if (character.step === 5) startPlaying();
    else character.step++;
    commitChange();
    scrollToTop();
  },
  startPlaying() {
    startPlaying();
    commitChange();
    scrollToTop();
  },
  setName(v: string) {
    character.name = v;
    saveCharacter();
    notify();
  },
  setConcept(v: string) {
    character.concept = v;
    saveCharacter();
    notify();
  },
  setNotes(v: string) {
    character.notes = v;
    saveCharacter();
    notify();
  },
  setTrinket(v: string) {
    character.trinket = v;
    saveCharacter();
    notify();
  },
  chooseOrigin(o: string) {
    if (character.origin !== o) {
      character.origin = o;
      character.d = { STR: 0, PER: 0, END: 0, CHA: 0, INT: 0, AGI: 0, LCK: 0 };
      character.traits = [];
      character.gifted = [];
      character.pack = '';
      character.picks = {};
      character.rolls = {};
      character.eq = {};
      character.seen = {};
      character.weq = {};
      character.wseen = {};
      character.tags = character.tags.filter((x) => x !== 'Survival' || o !== 'ghoul');
      character.perks = [];
    }
    commitChange();
  },
  toggleTrait(t: string) {
    const i = character.traits.indexOf(t);
    if (i >= 0) character.traits.splice(i, 1);
    else if (character.traits.length < 2) character.traits.push(t);
    if (!hasSurvivorTrait('edu') && character.tags.length > maxTagSkills())
      character.tags.length = maxTagSkills();
    if (!hasSurvivorTrait('perk') && character.perks.length > 1) character.perks.length = 1;
    commitChange();
  },
  toggleGiftedAttribute(g: string) {
    const i = character.gifted.indexOf(g);
    if (i >= 0) character.gifted.splice(i, 1);
    else if (character.gifted.length < 2 && attribute(g) < attributeMax(g)) character.gifted.push(g);
    commitChange();
  },
  adjustAttribute(k: string, v: number) {
    const nv = attribute(k) + v;
    if (nv >= baseAttribute(k) - 1 && nv <= attributeMax(k) && (v < 0 || specialPointsLeft() > 0))
      character.d[k] += v;
    commitChange();
  },
  applySpecialPreset(name: string) {
    const arr = (
      { bal: [6, 6, 6, 6, 6, 5, 5], foc: [8, 7, 6, 6, 5, 4, 4], spe: [9, 8, 5, 5, 5, 4, 4] } as any
    )[name];
    if (!arr) {
      character.d = { STR: 0, PER: 0, END: 0, CHA: 0, INT: 0, AGI: 0, LCK: 0 };
      commitChange();
      return;
    }
    const w: any = Object.fromEntries(SPECIAL_KEYS.map((k) => [k, 0]));
    character.tags.forEach((s) => {
      const a = SKILLS.find((x) => x[0] === s)[1];
      w[a] += 2;
    });
    SPECIAL_KEYS.forEach((k, i) => (w[k] += (7 - i) * 0.01));
    if (currentOrigin() && currentOrigin().mod) for (const k in currentOrigin().mod) w[k] += 3;
    const order = [...SPECIAL_KEYS].sort((a, b) => w[b] - w[a]);
    order.forEach((k, i) => {
      character.d[k] = Math.max(
        -1,
        Math.min(attributeMax(k), arr[i] + (baseAttribute(k) - 5)) - baseAttribute(k),
      );
    });
    while (specialPointsLeft() < 0) {
      const k = SPECIAL_KEYS.filter((k) => character.d[k] > -1).sort(
        (a, b) => attribute(b) - attribute(a),
      )[0];
      if (!k) break;
      character.d[k]--;
    }
    commitChange();
  },
  toggleTagSkill(s: string) {
    const i = character.tags.indexOf(s);
    if (i >= 0) character.tags.splice(i, 1);
    else if (character.tags.length < maxTagSkills()) {
      character.tags.push(s);
      character.buy[s] = Math.min(character.buy[s] || 0, 1);
    }
    commitChange();
  },
  adjustSkill(s: string, v: number) {
    if (v < 0 && (character.buy[s] || 0) > 0) character.buy[s]--;
    if (v > 0 && skillRank(s) < 3 && skillPointsLeft() > 0) character.buy[s] = (character.buy[s] || 0) + 1;
    commitChange();
  },
  toggleCreationPerk(n: string) {
    const i = character.perks.indexOf(n);
    if (i >= 0) character.perks.splice(i, 1);
    else {
      if (character.perks.length >= maxCreationPerks()) character.perks.shift();
      character.perks.push(n);
    }
    commitChange();
  },
  chooseGearPack(pk: string) {
    if (character.pack !== pk) {
      character.pack = pk;
      character.rolls = {};
      character.eq = {};
      character.seen = {};
      character.weq = {};
      character.wseen = {};
    }
    commitChange();
  },
  chooseGearOption(k: string, v: string) {
    character.picks[k] = v;
    commitChange();
  },
  rollGear() {
    rollAllGear();
    commitChange();
  },
  rollTrinket() {
    character.trinket = TRINKETS[1 + Math.floor(Math.random() * 20) - 1];
    commitChange();
  },

  // ---------- Navigation and display ----------
  openPlayTab(t: string) {
    character.tab = t;
    commitChange();
    scrollToTop();
  },
  openGmTools() {
    character.gmPrev = character.mode;
    character.mode = 'gm';
    commitChange();
    scrollToTop();
    if (gmCampaign.code) loadRoster();
  },
  closeGmTools() {
    character.mode = character.gmPrev === 'play' ? 'play' : 'build';
    commitChange();
    scrollToTop();
  },
  openGmTab(t: string) {
    character.gmTab = t;
    commitChange();
    scrollToTop();
    if (gmCampaign.code) loadRoster();
  },
  returnToPlay() {
    character.mode = 'play';
    commitChange();
    scrollToTop();
  },
  editCharacter() {
    character.mode = 'build';
    character.step = 0;
    commitChange();
    scrollToTop();
  },
  openLoadSave() {
    character.mode = 'play';
    character.tab = 'sheet';
    commitChange();
    requestUi({ open: 'load' });
  },
  startNewCharacter() {
    replaceCharacter(newCharacter());
    character.mode = 'build';
    commitChange();
    scrollToTop();
  },
  toggleErrataNote(k: string) {
    character.info = character.info || {};
    character.info[k] = !character.info[k];
    commitChange();
  },
  toggleIcons() {
    uiPrefs.icons = !uiPrefs.icons;
    saveUiPrefs();
    notify();
  },

  // ---------- Stats bar: HP, Luck, radiation, scenes ----------
  adjustHP(v: number) {
    setHP(currentHP() + v);
    setInventoryMessage('');
    commitChange();
  },
  adjustLuck(v: number) {
    character.luckCur = Math.max(0, Math.min(derivedStats().luck, currentLuck() + v));
    commitChange();
  },
  adjustRadiation(v: number) {
    character.rads = Math.max(0, (character.rads || 0) + v);
    if (character.hpCur != null) character.hpCur = Math.min(character.hpCur, derivedStats().hp);
    setInventoryMessage('');
    commitChange();
  },
  refillLuck() {
    const was = currentLuck();
    character.luckCur = null;
    setInventoryMessage('');
    commitChange();
    const m = derivedStats().luck;
    showToast(
      was >= m ? 'Luck Points already full (' + m + ').' : 'Luck Points refilled: ' + was + ' → ' + m + '.',
    );
    flashStatBox(2);
  },
  healFully() {
    const was = currentHP();
    character.hpCur = null;
    setInventoryMessage('');
    commitChange();
    const m = derivedStats().hp;
    showToast(
      was >= m
        ? 'HP already full (' + m + ').'
        : 'Healed to full: ' +
            was +
            ' → ' +
            m +
            ' HP.' +
            (character.rads ? ' Radiation still lowers your max; use RadAway to clear it.' : ''),
    );
    flashStatBox(0);
  },
  endScene() {
    const gone = activeEffects().filter((f) => f.dur === 'this scene' || f.dur === 'Brief');
    gone.forEach((f) => removeEffect(f.id, true));
    setInventoryMessage('');
    commitChange();
    showToast(
      gone.length
        ? 'Scene over: ' + gone.map((f) => f.n).join(', ') + ' wore off.'
        : 'Scene over. No short effects were active.',
    );
  },
  startNewSession() {
    character.doses = {};
    setInventoryMessage('');
    commitChange();
    showToast('New session: dose counts reset.');
  },

  // ---------- Weapons and ammo ----------
  setWeaponEquipped(id: string, on: boolean) {
    character.weq = character.weq || {};
    character.weq[id] = on;
    commitChange();
  },
  fireWeapon(id: string) {
    const i = weaponInventory().find((x) => x.id === id);
    if (i) {
      const weapon = weaponStats(i),
        ext = Math.min(+(character.wext || {})[i.id] || 0, +weapon.fr || 0),
        cost = (weapon.gat ? 10 : weapon.shots) * (1 + ext),
        left = ammoCount(weapon.ammo);
      if (left >= cost) {
        setAmmo(weapon.ammo, left - cost);
        character.lastShot = { t: weapon.ammo, cost, name: weapon.name };
        setWeaponMessage(
          i.id,
          `Used ${cost} → ${left - cost} left. Roll 2d20 vs TN ${weapon.tn}, then ${weapon.total + ext * (weapon.gat ? 2 : 1)} CD.`,
        );
      }
    }
    commitChange();
  },
  adjustExtraShots(id: string, v: number) {
    character.wext = character.wext || {};
    character.wext[id] = Math.max(0, (+character.wext[id] || 0) + v);
    commitChange();
  },
  adjustAmmo(t: string, v: number) {
    setAmmo(t, ammoCount(t) + v);
    character.amFlash = [t];
    commitChange();
    character.amFlash = [];
  },
  setAmmoCount(t: string, v: number) {
    setAmmo(t, v);
    commitChange();
  },
  undoLastShot() {
    const l = character.lastShot;
    if (l) {
      setAmmo(l.t, ammoCount(l.t) + l.cost);
      character.lastShot = null;
      clearWeaponMessages();
    }
    commitChange();
  },
  /** returns true if anything changed */
  resetAmmo() {
    const changed = ammoTypes().filter((x) => ((character.ammoAdj || {})[x] || 0) !== 0);
    character.ammoAdj = {};
    character.lastShot = null;
    clearWeaponMessages();
    character.amFlash = ammoTypes();
    commitChange();
    character.amFlash = [];
    return changed.length > 0;
  },
  setAmmoAutoTracking(on: boolean) {
    character.ammoManual = !on;
    commitChange();
  },
  setWeaponMod(id: string, sl: string, value: string) {
    character.wmods = character.wmods || {};
    character.wmods[id] = character.wmods[id] || {};
    character.wmods[id][sl] = value || undefined;
    const i = weaponInventory().find((x) => x.id === id);
    if (i && i.n === 'Pipe Bolt-Action' && value) {
      if (sl === 'Grip') delete character.wmods[id].Stock;
      if (sl === 'Stock') delete character.wmods[id].Grip;
    }
    if (
      i &&
      i.n === 'Laser Musket' &&
      sl === 'Muzzle' &&
      value &&
      !/Bracketed/.test(character.wmods[id].Barrel || '')
    ) {
      character.wmods[id].Muzzle = undefined;
      setWeaponMessage(id, 'Fit a bracketed barrel before a muzzle mod.');
    }
    character.wopen = id;
    commitChange();
  },
  setWeaponModsOpen(id: string, open: boolean) {
    if (open) character.wopen = id;
    else if (character.wopen === id) character.wopen = null;
  },
  addWeapon(n: string) {
    const id = 'add:' + Date.now();
    character.wadd = (character.wadd || []).concat([{ id, n }]);
    character.weq = character.weq || {};
    character.weq[id] = true;
    commitChange();
    requestUi({ scroll: true, focus: 'weapons' });
  },
  removeWeapon(id: string) {
    character.wadd = (character.wadd || []).filter((x) => x.id !== id);
    commitChange();
  },
  toggleFavourite(id: string) {
    character.fav = character.fav || {};
    if (character.fav[id]) delete character.fav[id];
    else character.fav[id] = 1;
    commitChange();
  },
  toggleStash(id: string) {
    character.stash = character.stash || {};
    if (character.stash[id]) delete character.stash[id];
    else {
      character.stash[id] = 1;
      if (character.weq) delete character.weq[id];
    }
    commitChange();
  },

  // ---------- Apparel and power armour ----------
  equipApparel(id: string, slot: number | null) {
    equipApparel(id, slot);
    commitChange();
  },
  unequipApparel(id: string) {
    const fr = apparelInventory().find((i) => i.id === id);
    delete character.eq[id];
    if (fr && fr.a.t === 'frame')
      wornApparel().forEach((w) => {
        if (w.a.t === 'pa') delete character.eq[w.id];
      });
    setApparelMessage('');
    commitChange();
  },
  removeApparel(id: string) {
    character.added = (character.added || []).filter((x) => x.id !== id);
    setApparelMessage('');
    commitChange();
  },
  addApparel(n: string) {
    character.added = (character.added || []).concat([{ id: 'add:' + Date.now(), n }]);
    setApparelMessage('Added ' + n + '. Tap Equip to wear it.');
    commitChange();
    requestUi({ scroll: true, focus: 'armour' });
  },
  setGmAllowsAnyApparel(on: boolean) {
    character.gmOK = on;
    setApparelMessage('');
    commitChange();
  },
  setPowerArmourPowered(on: boolean) {
    character.paOff = !on;
    commitChange();
  },
  adjustPowerArmourHP(id: string, v: number) {
    character.paDmg = character.paDmg || {};
    const w = wornApparel().find((x) => x.id === id);
    if (w) {
      character.paDmg[w.id] = Math.max(0, Math.min(w.a.hp, (character.paDmg[w.id] || 0) - v));
      if (powerArmourPieceHP(w) > 0 && v > 0 && character.paBrk) delete character.paBrk[w.id];
    }
    commitChange();
  },
  repairPowerArmour(id: string) {
    if (character.paDmg) delete character.paDmg[id];
    if (character.paBrk) delete character.paBrk[id];
    character.paMsg = '';
    commitChange();
  },
  hitPowerArmour(dmg: number, ty: string, li: number) {
    applyHitToPowerArmour(dmg, ty, li);
    commitChange();
  },

  // ---------- Items, effects and caps ----------
  useItem(id: string) {
    useItemAndUpdateNeeds(id);
    commitChange();
  },
  adjustItemQuantity(id: string, v: number) {
    const i = itemInventory().find((x) => x.id === id);
    if (i) {
      character.invAdj = character.invAdj || {};
      if (!(v < 0 && i.q <= 0)) character.invAdj[id] = (character.invAdj[id] || 0) + v;
    }
    commitChange();
  },
  removeItem(id: string) {
    character.invAdd = (character.invAdd || []).filter((x) => x.id !== id);
    commitChange();
  },
  addItem(n: string, q: number) {
    q = Math.max(1, q || 1);
    character.invAdd = (character.invAdd || []).concat([{ id: 'add:' + Date.now(), n, q }]);
    setInventoryMessage('Added ' + q + ' × ' + n + '.');
    commitChange();
    requestUi({ scroll: true, focus: 'inventory' });
  },
  addCustomItem(o: { n: string; q: number; w: number; note: string }) {
    const n = o.n.trim();
    if (!n) {
      setInventoryMessage('Give the item a name.');
      commitChange();
      return false;
    }
    character.invAdd = (character.invAdd || []).concat([
      { id: 'add:' + Date.now(), n, q: Math.max(1, o.q || 1), w: Math.max(0, o.w || 0), note: o.note.trim() },
    ]);
    setInventoryMessage('Added ' + n + '.');
    commitChange();
    return true;
  },
  setToolEquipped(id: string, on: boolean) {
    character.tooleq = character.tooleq || {};
    character.tooleq[id] = on;
    commitChange();
  },
  endEffect(id: string) {
    removeEffect(id);
    commitChange();
  },
  cureAddiction(a: string) {
    character.addict = (character.addict || []).filter((x) => x !== a);
    commitChange();
  },
  adjustCaps(v: number) {
    if (currentCaps() + v >= 0) character.capsAdj = (character.capsAdj || 0) + v;
    commitChange();
  },
  setCaps(v: number) {
    character.capsAdj = (character.capsAdj || 0) + ((v || 0) - currentCaps());
    commitChange();
  },

  // ---------- Status: injuries, conditions, Action Points, needs ----------
  toggleInjury(key: string) {
    character.inj = toggleInList(character.inj, key);
    commitChange();
  },
  toggleCondition(key: string) {
    character.cond = toggleInList(character.cond, key);
    commitChange();
  },
  adjustPartyAP(v: number) {
    character.ap = Math.max(0, Math.min(6, (character.ap || 0) + v));
    commitChange();
  },
  adjustGmAP(v: number) {
    character.apGM = Math.max(0, (character.apGM || 0) + v);
    commitChange();
  },
  adjustNeed(k: string, v: number) {
    const needs = survivalNeeds(),
      L = NEEDS.find((x) => x[0] === k)[3];
    needs[k] = Math.max(0, Math.min(L.length - 1, needs[k] + v));
    commitChange();
  },
  adjustFatigue(v: number) {
    const needs = survivalNeeds();
    needs.f = Math.max(0, needs.f + v);
    commitChange();
  },
  applyAfterCombatNeeds() {
    const needs = survivalNeeds();
    needs.t = Math.min(3, needs.t + 1);
    needs.s = Math.min(3, needs.s + 1);
    commitChange();
  },
  sleep() {
    survivalNeeds().s = 0;
    commitChange();
  },

  // ---------- Level up ----------
  addXP(v: number) {
    if (v > 0) character.xp += v;
    commitChange();
  },
  setXP(v: number) {
    character.xp = Math.max(0, v || 0);
    commitChange();
  },
  startLevelUp() {
    character.lu = {
      to: characterLevel() + 1,
      i: 0,
      hp: false,
      skill: null,
      perk: null,
      it: null,
      sk2: [],
      tagp: null,
      skipped: [],
    };
    character.justLevelled = false;
    commitChange();
  },
  undoLastLevel() {
    character.lv.pop();
    character.justLevelled = false;
    commitChange();
  },
  /** a button in the level-up steps: hp, skip, next, back, cancel, finish, sk2clear (Skilled: clear picks) */
  levelUpStep(cmd: string) {
    const lu = character.lu;
    if (!lu) return;
    if (cmd === 'hp') {
      lu.hp = true;
      lu.i = 1;
    } else if (cmd === 'skip') {
      const nm = ['Max HP', 'Skill rank', 'Perk'][lu.i];
      lu.skipped = lu.skipped.filter((x) => x !== nm).concat([nm]);
      if (lu.i === 0) lu.hp = false;
      if (lu.i === 1) lu.skill = null;
      if (lu.i === 2) {
        lu.perk = null;
        lu.it = null;
        lu.sk2 = [];
        lu.tagp = null;
      }
      lu.i++;
    } else if (cmd === 'next') {
      const nm = ['Max HP', 'Skill rank', 'Perk'][lu.i];
      lu.skipped = lu.skipped.filter((x) => x !== nm);
      lu.i++;
    } else if (cmd === 'back') lu.i--;
    else if (cmd === 'cancel') character.lu = null;
    else if (cmd === 'finish') {
      const e = {
        to: lu.to,
        hp: lu.hp,
        skill: lu.skill,
        perk: lu.perk,
        it: lu.it,
        sk2: lu.sk2,
        tagp: lu.tagp,
        skipped: lu.skipped,
      };
      character.lu = null;
      character.lv.push(e);
      character.justLevelled = true;
    } else if (cmd === 'sk2clear') lu.sk2 = [];
    commitChange();
  },
  chooseLevelUpSkill(s: string) {
    const lu = character.lu;
    lu.skill = lu.skill === s ? null : s;
    commitChange();
  },
  chooseLevelUpPerk(p: string) {
    const lu = character.lu;
    lu.perk = lu.perk === p ? null : p;
    lu.it = null;
    lu.sk2 = [];
    lu.tagp = null;
    commitChange();
  },
  chooseIntenseTrainingAttribute(k: string) {
    character.lu.it = k;
    commitChange();
  },
  addSkilledPerkSkill(s: string) {
    if (character.lu.sk2.length < 2) character.lu.sk2.push(s);
    commitChange();
  },
  chooseTagPerkSkill(s: string) {
    const lu = character.lu;
    lu.tagp = lu.tagp === s ? null : s;
    commitChange();
  },
  filterLevelUpPerks(q: string, showAll: boolean) {
    character.luq = q;
    character.luall = showAll;
    commitChange();
  },

  // ---------- Sheet: PDF, save and load ----------
  downloadPdf() {
    downloadPdfSheet();
  },
  /** the save code; also tries to copy it */
  copySaveCode() {
    const code = makeSaveCode();
    try {
      navigator.clipboard.writeText(code).then(
        () => setSheetStatus('Save code copied — it’s also shown below.'),
        () => setSheetStatus('Couldn’t copy automatically here — copy the code from the box below.'),
      );
    } catch (e) {
      setSheetStatus('Couldn’t copy automatically here — copy the code from the box below.');
    }
    return code;
  },
  saveToFile() {
    saveToFile();
  },
  loadSaveCode(txt: string) {
    loadSaveCode(txt);
  },
  loadSaveFile(f: File) {
    f.text().then(loadSaveCode, () => setSheetStatus('Couldn’t read that file.'));
  },

  // ---------- GM roll tables ----------
  rollTable(id: string) {
    const tb = ROLL_TABLES.find((x) => x.id === id);
    const r = rollOnTable(tb);
    if (tb.id === 'cd') {
      character.gmRes = character.gmRes || {};
      character.gmRes.cd = { roll: r.roll, txt: r.txt, rows: [] };
    } else setTableResult(tb, r.rows, r.roll, false, r.qty);
    commitChange();
  },
  pickTableRow(id: string, i: number) {
    pickTableRow(id, i);
  },
  setCombatDiceCount(v: number) {
    character.gmCD = Math.max(1, Math.min(30, v || 1));
    saveCharacter();
    notify();
  },
  setTableOpen(id: string, open: boolean) {
    character.gmOpen = character.gmOpen || {};
    character.gmOpen[id] = open;
    saveCharacter();
  },
  giveTableResult(id: string) {
    const tb = ROLL_TABLES.find((x) => x.id === id),
      r = character.gmRes[tb.id];
    if (remoteLootTarget()) {
      (async () => {
        let ok = true;
        const parts = tb.id === 'nuka' ? [r.parts.join(', ')] : r.parts;
        for (const p of parts)
          ok = (await sendGift({ src: 'table', tid: tb.id, part: p, qty: r.qty }, p)) && ok;
        if (ok) {
          r.given = true;
          r.gmsg = 'Sent to ' + lootTargetName() + '.';
        }
        commitChange();
      })();
      return;
    }
    const m: string[] = [];
    if (tb.id === 'nuka') m.push(giveTableResult(tb, r.parts.join(', '), r.qty));
    else r.parts.forEach((p) => m.push(giveTableResult(tb, p, r.qty)));
    r.gmsg = m.filter(Boolean).join(' ') || 'Nothing to add for this result.';
    r.given = !!m.filter(Boolean).length;
    commitChange();
  },

  // ---------- GM encounter ----------
  addEnemies(name: string, count: number) {
    addEnemies(name, Math.max(1, Math.min(12, count || 1)));
    character.encFsel = name;
    commitChange();
  },
  addCustomEnemy(o: {
    n: string;
    hp: number;
    i: number;
    df: number;
    dr: string[];
    bm: (number | null)[];
    a: string;
    inv: string;
  }) {
    const n = o.n.trim();
    if (!n || !o.hp) {
      showToast('Give the enemy a name and HP.');
      return false;
    }
    const cf: any = {
      n,
      t: 'Custom',
      hp: o.hp,
      i: o.i || 0,
      df: o.df || 1,
      dr: o.dr.map((x) => x.trim() || '0'),
      bm: o.bm,
      a: o.a
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      s: '',
      inv: o.inv.trim(),
      custom: 1,
    };
    cf.custom = cf;
    encounterEnemies().push({
      id: 'e' + Date.now(),
      n,
      label: n,
      hp: o.hp,
      max: o.hp,
      i: cf.i,
      custom: cf,
      loot: null,
      log: '',
    });
    commitChange();
    return true;
  },
  adjustEnemyHP(id: string, v: number) {
    const e = encounterEnemies().find((x) => x.id === id);
    if (e) {
      e.hp = Math.max(0, Math.min(e.max, e.hp + v));
      e.dead = e.hp === 0 ? 1 : 0;
      e.log = '';
    }
    commitChange();
  },
  /** loc = index into the foe's location table, or null to roll it */
  hitEnemy(id: string, dmg: number, ti: number, loc: number | null) {
    const e = encounterEnemies().find((x) => x.id === id);
    character.encT = ti;
    if (e && dmg >= 0) {
      const enemy = enemyStats(e);
      let where, l;
      if (loc != null) {
        l = hitLocationTable(enemy)[loc];
        where = 'Aimed at ' + l[1];
      } else {
        const x = rollHitLocation(enemy);
        l = x.l;
        where = 'Location d20 ' + x.r + ': ' + l[1];
      }
      applyHitToEnemy(e, dmg, ti, l[2], where, l[3], l[1]);
    }
    commitChange();
  },
  removeEnemy(id: string) {
    character.enc = encounterEnemies().filter((x) => x.id !== id);
    commitChange();
  },
  rollEnemyLoot(id: string) {
    const e = encounterEnemies().find((x) => x.id === id);
    if (e) {
      rollLoot(e);
      e.lmsg = '';
    }
    commitChange();
  },
  giveEnemyLoot(id: string, k: number) {
    const e = encounterEnemies().find((x) => x.id === id);
    const x = e && e.loot.find((y) => y.k === k);
    if (!x || x.got) {
      commitChange();
      return;
    }
    if (remoteLootTarget()) {
      x.got = 1;
      sendGift({ src: 'loot', x }, x.t).then((ok) => {
        if (!ok) x.got = 0;
        e.lmsg = ok ? 'Sent ' + x.t + ' to ' + lootTargetName() + '.' : '';
        commitChange();
      });
      commitChange();
      return;
    }
    e.lmsg = giveLoot(x);
    x.got = 1;
    commitChange();
  },
  toggleEnemyInjury(id: string, key: string) {
    const e = encounterEnemies().find((x) => x.id === id);
    if (e) e.inj = toggleInList(e.inj, key);
    commitChange();
  },
  toggleEnemyCondition(id: string, key: string) {
    const e = encounterEnemies().find((x) => x.id === id);
    if (e) e.cond = toggleInList(e.cond, key);
    commitChange();
  },
  giveEncounterXP() {
    const xp = encounterEnemies()
      .filter((e) => e.dead)
      .reduce((a, e) => a + (enemyStats(e).xp || 0), 0);
    const add = xp - (character.encXPGiven || 0);
    if (remoteLootTarget()) {
      sendGift({ src: 'xp', q: add }, '+' + add + ' XP').then((ok) => {
        if (ok) character.encXPGiven = xp;
        commitChange();
      });
      return;
    }
    character.xp = (character.xp || 0) + Math.max(0, add);
    character.encXPGiven = xp;
    showToast('Added ' + add + ' XP to ' + (character.name || 'character') + '.');
    commitChange();
  },
  clearEncounter() {
    character.enc = [];
    character.encXPGiven = 0;
    commitChange();
  },

  // ---------- Campaign (player) ----------
  joinCampaign(code: string) {
    joinCampaign(code);
  },
  showCampaignCharacters(code: string) {
    listCampaignCharacters(code);
  },
  playCampaignCharacter(code: string, characterId: string) {
    openCampaignCharacter(code, characterId);
  },
  forgetCampaign(code: string) {
    forgetCampaign(code);
  },
  syncNow() {
    pushCharacter();
    pullGifts();
    refreshCampaignInfo();
  },
  leaveCampaign() {
    leaveCampaign();
  },

  // ---------- Campaign (GM) ----------
  createCampaign(name: string) {
    createGmCampaign(name);
  },
  openCampaign(playerCode: string, gmCode: string) {
    openGmCampaign(playerCode, gmCode);
  },
  joinAsPlayer() {
    setGmMessage('');
    actions.goToJoinCampaign();
  },
  /** show the join-a-campaign card: Play → Sheet, or the first build step */
  goToJoinCampaign() {
    if (character.mode === 'gm') character.mode = character.gmPrev === 'play' ? 'play' : 'build';
    if (character.mode === 'play') character.tab = 'sheet';
    else character.step = 0;
    commitChange();
    requestUi({ open: 'join', focus: 'campcode' });
  },
  changePlayerCode(newCode: string) {
    changePlayerCode(newCode);
  },
  dismissNewCodes() {
    dismissNewCampaignCodes();
  },
  refreshRoster() {
    loadRoster();
  },
  closeCampaign() {
    closeGmCampaign();
  },
  setLootTarget(id: string, announce: boolean) {
    gmCampaign.target = id;
    saveGmCampaign();
    notify();
    if (announce) showToast('Loot, table results and XP now go to ' + lootTargetName() + '.');
  },
  removePlayer(id: string) {
    callServer('gm_remove', { p_code: gmCampaign.code, p_gm: gmCampaign.gm, p_char: id }).then(
      loadRoster,
      (e) => showToast(e.message),
    );
  },
  setPlayerSheetOpen(id: string, open: boolean) {
    gmCampaign.open = open ? id : gmCampaign.open === id ? null : gmCampaign.open;
    saveGmCampaign();
  },
  sendToPlayer(id: string, choice: string, qIn: number) {
    const [g, n] = choice.split('|'),
      q = Math.max(1, qIn || 1);
    const prev = gmCampaign.target;
    gmCampaign.target = id;
    const x =
      g === 'Caps'
        ? { kind: 'caps', q, t: q + ' caps' }
        : g === 'Ammo'
          ? { kind: 'ammo', am: n, q, t: q + ' ' + n }
          : { kind: 'item', t: n, q };
    const p = g === 'XP' ? { src: 'xp', q } : { src: 'custom', x };
    const label = g === 'XP' ? '+' + q + ' XP' : g === 'Caps' ? q + ' caps' : (q > 1 ? q + ' × ' : '') + n;
    sendGift(p, label).then(() => {
      gmCampaign.target = prev;
      saveGmCampaign();
    });
  },

  // ---------- Dice roller ----------
  openRoller(o: any) {
    openRoller(o || {});
  },
  rollWeaponAttack(id: string) {
    const i = weaponInventory().find((x) => x.id === id);
    if (i) {
      const weapon = weaponStats(i),
        ext = Math.min(+(character.wext || {})[i.id] || 0, +weapon.fr || 0);
      openRoller({
        label: weapon.name + ' · ' + weapon.sk,
        tn: weapon.tn,
        crit: weapon.crit,
        comp: weapon.comp,
        cd: weapon.total + ext * (weapon.gat ? 2 : 1),
        ctx: 'player',
      });
    }
  },
  rollEnemyAttack(id: string, ai: number) {
    const e = encounterEnemies().find((x) => x.id === id);
    if (e) {
      const enemy = enemyStats(e),
        a = String((enemy.a || [])[ai] || ''),
        k = attackSkill(enemy, a),
        cd = (a.match(/(\d+)\s*CD/) || [])[1];
      openRoller({
        label: e.label + ': ' + a.split(':')[0] + (k ? ' (' + k.sk + ' ' + k.r + ')' : ''),
        crit: k ? (k.tag ? Math.max(1, +k.r || 1) : 1) : 1,
        cd: +cd || 0,
        ctx: 'gm',
      });
    }
  },
  toggleRoller() {
    if (roller.open) {
      roller.open = false;
      notify();
    } else openRoller({});
  },
  closeRoller() {
    roller.open = false;
    notify();
  },
  adjustRollerDice(v: number) {
    roller.n = Math.max(1, Math.min(5, roller.n + v));
    roller.dice = [];
    roller.sel = [];
    notify();
  },
  adjustRollerDifficulty(v: number) {
    roller.diff = Math.max(0, Math.min(5, roller.diff + v));
    notify();
  },
  setRollerField(k: 'tn' | 'crit' | 'comp' | 'cd', v: any) {
    if (k === 'crit') roller.crit = Math.max(1, +v || 1);
    else if (k === 'comp') roller.comp = +v;
    else if (k === 'cd') roller.cd = +v || 0;
    else roller.tn = v;
    notify();
  },
  rollD20s() {
    roller.dice = Array.from({ length: roller.n }, () => 1 + Math.floor(Math.random() * 20));
    roller.sel = [];
    notify();
  },
  rerollSelectedDice() {
    roller.sel.forEach((i) => (roller.dice[i] = 1 + Math.floor(Math.random() * 20)));
    roller.sel = [];
    notify();
  },
  toggleDieSelected(i: number) {
    roller.sel = roller.sel.includes(i) ? roller.sel.filter((x) => x !== i) : roller.sel.concat([i]);
    notify();
  },
  rollDamage() {
    const n = Math.max(1, Math.min(30, roller.cd || 1));
    roller.cd = n;
    roller.cdd = Array.from({ length: n }, rollD6);
    notify();
  },
  addDamageDie() {
    roller.cdd = roller.cdd.concat([rollD6()]);
    roller.cd = roller.cdd.length;
    notify();
  },
  saveRolledAP(pool: 'party' | 'gm') {
    const { s } = rollerResult(),
      fat = roller.ctx === 'player' && !isRobot() ? (character.surv || { f: 0 }).f || 0 : 0,
      ap = Math.max(0, s - roller.diff - fat);
    if (pool === 'gm') character.apGM = (character.apGM || 0) + ap;
    else character.ap = Math.min(6, (character.ap || 0) + ap);
    roller.dice = [];
    saveCharacter();
    showToast(
      pool === 'gm'
        ? 'GM pool now ' + character.apGM + ' AP'
        : 'Party pool now ' + character.ap + ' AP' + ((character.ap || 0) >= 6 ? ' (max 6)' : ''),
    );
    commitChange();
  },
};
