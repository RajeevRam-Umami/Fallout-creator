// Campaign sync through the Supabase server.
// Players push their character and pull items the GM sends; the GM reads the roster and sends gifts.
// GM codes stay on the GM's device. Each device playing a character holds a secret for it; anyone with the
// player code can open a campaign character on another device, which issues that device its own secret.
import { APPAREL } from '../data/apparel';
import { ITEMS } from '../data/items';
import { ROLL_TABLES } from '../data/roll-tables';
import { ROBOT_ARM_WEAPONS, WEAPONS, WEAPON_AMMO, WEAPON_VARIANTS } from '../data/weapons';
import { damageResistanceTable, wornApparel } from './apparel';
import { characterLevel, currentOrigin, derivedStats, perkRank } from './character';
import { giveLoot } from './encounter';
import { activeEffects, currentCaps, currentHP, currentLuck, itemInventory, weightInfo } from './inventory';
import { sheetSummary } from './pdf';
import { giveTableResult } from './roll-tables';
import {
  character,
  commitChange,
  newCharacter,
  notify,
  replaceCharacter,
  requestUi,
  saveCharacterLocally,
  showToast,
  startPlaying,
} from './store';
import { ammoCount, ammoTypes, weaponSheetRows } from './weapons';

// ---------- player side ----------
const SUPABASE_URL = 'https://hwwmftxnpawtkbuxaetf.supabase.co',
  SUPABASE_KEY = 'sb_publishable_OfgR9n-SbDEDI_9r8IcyEw_3MwefDeO';
/** call a server function; throws a readable error */
export async function callServer(functionName, params) {
  let r;
  try {
    r = await fetch(SUPABASE_URL + '/rest/v1/rpc/' + functionName, {
      method: 'POST',
      headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify(params || {}),
    });
  } catch (e) {
    throw new Error(
      'Can’t reach the campaign server' +
        (window.claude
          ? ' from inside Claude. Open the creator from your GitHub link to use campaigns.'
          : '. Check your internet connection.'),
    );
  }
  const t = await r.text();
  let j = null;
  try {
    j = JSON.parse(t);
  } catch (e) {}
  if (!r.ok) throw new Error((j && (j.message || j.hint)) || 'Server error ' + r.status);
  return j;
}
const uuid = () =>
  crypto.randomUUID
    ? crypto.randomUUID()
    : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
        const r = (Math.random() * 16) | 0;
        return (c === 'x' ? r : (r & 3) | 8).toString(16);
      });
const randomSecret = () => {
  const a = new Uint8Array(18);
  crypto.getRandomValues(a);
  return Array.from(a, (b) => b.toString(16).padStart(2, '0')).join('');
};
/** a time as '3:05 pm' */
export const formatTime = (time) => {
  try {
    return new Date(time).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  } catch (e) {
    return '';
  }
};
// --- what the GM sees of a character
function characterSnapshot() {
  const sheet = sheetSummary(),
    stats = derivedStats();
  return {
    level: characterLevel(),
    origin: sheet.origin,
    xp: character.xp || 0,
    xpNext: sheet.xpNext,
    hp: currentHP(),
    hpMax: stats.hp,
    rads: character.rads || 0,
    luck: currentLuck(),
    luckMax: stats.luck,
    caps: currentCaps(),
    def: stats.def,
    init: stats.init,
    carry: stats.carry,
    weight: Math.round(weightInfo().total),
    special: sheet.special,
    skills: sheet.skills.filter((k) => k.rank > 0 || k.tag).map((k) => [k.name, k.rank, k.tag, k.tn]),
    weapons: weaponSheetRows().map((w) => [w[0], w[2], w[4], w[5], w[10]]),
    dr: damageResistanceTable().map((r) => [r.n, r.p, r.e, r.r]),
    worn: wornApparel().map((w) => w.a.n),
    inv: itemInventory()
      .filter((i) => i.q > 0)
      .map((i) => [i.n, i.q]),
    ammo: ammoTypes().map((t) => [t, ammoCount(t)]),
    fx: activeEffects().map((f) => f.n),
    addict: character.addict || [],
    perks: [...new Set([...character.perks, ...character.lv.map((e) => e.perk).filter(Boolean)])].map(
      (n) => n + (perkRank(n) > 1 ? ' ' + perkRank(n) : ''),
    ),
  };
}
let syncTimer: any = 0;
let syncInProgress = false;
/** the joined campaign's name and party list, as last fetched */
export let campaignInfo = null;
/** push the character soon (changes are batched) */
export function scheduleSync() {
  if (!character.sync || !currentOrigin()) return;
  clearTimeout(syncTimer);
  syncTimer = setTimeout(pushCharacter, 1500);
}
/** send the character's current sheet to the campaign */
export async function pushCharacter() {
  const s = character.sync;
  if (!s || syncInProgress) return;
  syncInProgress = true;
  try {
    await callServer('save_character_v2', {
      p_code: s.code,
      p_id: s.id,
      p_secret: s.secret,
      p_name: character.name || 'Unnamed',
      p_data: characterSnapshot(),
      p_save: characterSave(),
    });
    s.last = Date.now();
    s.err = '';
    saveCharacterLocally();
  } catch (e) {
    if (/unknown campaign|not your character/.test(e.message)) removedFromCampaign();
    else {
      s.err = e.message;
      saveCharacterLocally();
    }
  }
  syncInProgress = false;
  notify();
}

/**
 * The GM changed the player code (or this device lost its access): stop syncing and remember which character
 * this was, so joining again with the new code carries on with it instead of adding a copy.
 */
function removedFromCampaign() {
  const s = character.sync;
  if (!s) return;
  character.kickedFrom = { id: s.id, name: s.name, code: s.code };
  character.sync = null;
  campaignInfo = null;
  forgetCampaign(s.code);
  campaignMessage = '';
  saveCharacterLocally();
  showToast('Signed out of ' + s.name + ': your GM changed the campaign code.');
}
/** collect items and XP the GM has sent and apply them */
export async function pullGifts() {
  const s = character.sync;
  if (!s) return;
  let g;
  try {
    g = await callServer('claim_gifts', { p_id: s.id, p_secret: s.secret });
  } catch (e) {
    return;
  }
  if (!Array.isArray(g) || !g.length) return;
  const msgs = [];
  g.forEach((x) => {
    const m = applyGift(x.payload);
    msgs.push((x.label || 'Item') + (m ? ': ' + m : ''));
    character.giftLog = [{ t: Date.now(), m: x.label || 'Item' }]
      .concat(character.giftLog || [])
      .slice(0, 20);
  });
  commitChange();
  showToast('From your GM — ' + msgs.join(' · '));
  scheduleSync();
}
function applyGift(p) {
  try {
    if (!p) return '';
    if (p.src === 'xp') {
      character.xp = (character.xp || 0) + (+p.q || 0);
      return '+' + p.q + ' XP';
    }
    if (p.src === 'table') {
      const tb = ROLL_TABLES.find((t) => t.id === p.tid);
      return tb ? giveTableResult(tb, p.part, p.qty) : '';
    }
    if (p.x) return giveLoot(p.x);
  } catch (e) {
    return '';
  }
  return '';
}
/** join with a player code */
export async function joinCampaign(code) {
  code = String(code || '')
    .trim()
    .toUpperCase();
  if (!code) {
    campaignMessage = 'Enter the campaign code from your GM.';
    notify();
    return;
  }
  campaignMessage = 'Joining…';
  notify();
  try {
    const info = await callServer('campaign_info', { p_code: code });
    if (!info) {
      campaignMessage = 'No campaign with that code. Check it with your GM.';
      notify();
      return;
    }
    let id = (character.sync && character.sync.id) || uuid();
    let secret = (character.sync && character.sync.secret) || randomSecret();
    // rejoining after the GM changed the code: carry on as the same character rather than adding a copy
    const previous = character.kickedFrom;
    if (previous && !character.sync) {
      const members: CampaignCharacter[] = await callServer('campaign_characters', { p_code: info.code });
      if (members.some((m) => m.id === previous.id)) {
        const opened = await callServer('open_character', { p_code: info.code, p_id: previous.id }).catch(
          () => null,
        );
        if (opened) {
          id = previous.id;
          secret = opened.secret;
        }
      }
    }
    character.kickedFrom = null;
    character.sync = { code: info.code, name: info.name, id, secret };
    campaignInfo = info;
    campaignMessage = '';
    rememberCampaign(info.code, info.name);
    await pushCharacter();
    if (character.sync && !character.sync.err) {
      campaignMessage =
        'Joined ' + info.name + '. Your GM can now see ' + (character.name || 'your character') + '.';
      refreshCampaignInfo();
    }
  } catch (e) {
    campaignMessage = e.message;
  }
  saveCharacterLocally();
  notify();
}
/** fetch the campaign's name and party list */
export async function refreshCampaignInfo() {
  if (!character.sync) return;
  try {
    const info = await callServer('campaign_info', { p_code: character.sync.code });
    // no campaign with this code any more: the GM changed it
    if (!info) return removedFromCampaign();
    campaignInfo = info;
  } catch (e) {
    /* offline: keep what we had */
  }
  notify();
}
/** leave the campaign and remove the character from it */
export async function leaveCampaign() {
  const s = character.sync;
  if (!s) return;
  try {
    await callServer('leave_campaign', { p_id: s.id, p_secret: s.secret });
  } catch (e) {}
  character.sync = null;
  campaignInfo = null;
  campaignMessage = 'You left the campaign.';
  saveCharacterLocally();
  notify();
}
/** result of the last join/leave, shown on the join card */
export let campaignMessage = '';
// the join box lives on Build step 1 (so a brand-new player can join straight away) and on Play → Sheet
// ---------- player side: campaigns this device knows, and opening their characters ----------

const KNOWN_CAMPAIGNS_KEY = 'fo2d20-campaigns-v1';
/** campaigns joined on this device, newest first, so players can come back without the code */
export let knownCampaigns: { code: string; name: string }[] = [];
try {
  knownCampaigns = JSON.parse(localStorage.getItem(KNOWN_CAMPAIGNS_KEY) || '[]') || [];
} catch (e) {
  knownCampaigns = [];
}
function rememberCampaign(code: string, name: string) {
  knownCampaigns = [{ code, name }, ...knownCampaigns.filter((c) => c.code !== code)].slice(0, 10);
  try {
    localStorage.setItem(KNOWN_CAMPAIGNS_KEY, JSON.stringify(knownCampaigns));
  } catch (e) {
    /* storage blocked */
  }
}
export function forgetCampaign(code: string) {
  knownCampaigns = knownCampaigns.filter((c) => c.code !== code);
  try {
    localStorage.setItem(KNOWN_CAMPAIGNS_KEY, JSON.stringify(knownCampaigns));
  } catch (e) {
    /* storage blocked */
  }
  notify();
}

/** the whole character as saved on the server, minus this device's campaign secret */
function characterSave() {
  const { sync, ...rest } = character;
  return rest;
}

export interface CampaignCharacter {
  id: string;
  name: string;
  level: string | null;
  origin: string | null;
  updated_at: string;
  /** false for characters last saved by an older version (no full save on the server yet) */
  can_open: boolean;
}
/** characters in each campaign, by code, as last fetched; a string while loading or on error */
export let campaignCharacters: Record<string, CampaignCharacter[] | string> = {};

/** fetch the characters in a campaign the player has the code for */
export async function listCampaignCharacters(codeIn: string) {
  const code = String(codeIn || '')
    .trim()
    .toUpperCase();
  if (!code) {
    campaignMessage = 'Enter the campaign code from your GM.';
    notify();
    return;
  }
  campaignCharacters = { ...campaignCharacters, [code]: 'Loading…' };
  notify();
  try {
    const info = await callServer('campaign_info', { p_code: code });
    if (!info) {
      campaignCharacters = {
        ...campaignCharacters,
        [code]: 'No campaign with that code. Check it with your GM.',
      };
    } else {
      rememberCampaign(info.code, info.name);
      campaignCharacters = {
        ...campaignCharacters,
        [code]: await callServer('campaign_characters', { p_code: code }),
      };
    }
  } catch (e) {
    campaignCharacters = { ...campaignCharacters, [code]: e.message };
  }
  notify();
}

/**
 * Play a campaign character on this device: load its latest save from the server and get this device its own
 * secret for it. Replaces the character on screen (save the current one first if it isn't in a campaign).
 */
export async function openCampaignCharacter(code: string, id: string) {
  campaignMessage = 'Opening…';
  notify();
  try {
    if (character.sync) await pushCharacter();
    const opened = await callServer('open_character', { p_code: code, p_id: id });
    const known = knownCampaigns.find((c) => c.code === code);
    const campaignName =
      (known && known.name) ||
      (character.sync && character.sync.code === code && character.sync.name) ||
      code;
    rememberCampaign(code, campaignName);
    replaceCharacter(Object.assign(newCharacter(), opened.save));
    character.sync = { code, name: campaignName, id, secret: opened.secret };
    if (currentOrigin()) startPlaying();
    else character.mode = 'build';
    campaignMessage = 'Now playing ' + (character.name || 'this character') + '.';
    campaignInfo = null;
    commitChange();
    refreshCampaignInfo();
    pullGifts();
    requestUi({ scroll: true });
  } catch (e) {
    campaignMessage = e.message;
    notify();
  }
}

// ---------- GM side ----------
const GM_STORAGE_KEY = 'fo2d20-gm-v1';
/** the campaign this device runs as GM: codes, name and loot target */
export let gmCampaign: any = {};
try {
  gmCampaign = JSON.parse(localStorage.getItem(GM_STORAGE_KEY) || '{}') || {};
} catch (e) {
  gmCampaign = {};
}
/** remember the GM campaign on this device */
export const saveGmCampaign = () => {
  try {
    localStorage.setItem(GM_STORAGE_KEY, JSON.stringify(gmCampaign));
  } catch (e) {}
};
/** characters in the GM's campaign (null until loaded) */
export let roster = null,
  rosterError = '',
  gmMessage = '',
  newCampaignCodes = null;
/** fetch the campaign's characters */
export async function loadRoster() {
  if (!gmCampaign.code) return;
  try {
    roster = await callServer('gm_roster', { p_code: gmCampaign.code, p_gm: gmCampaign.gm });
    rosterError = '';
    gmCampaign.rosterAt = Date.now();
  } catch (e) {
    rosterError = e.message;
  }
  if (character.mode === 'gm') notify();
}
/** the roster character loot goes to, if it isn't this device's character */
export function remoteLootTarget() {
  if (!gmCampaign.code || !gmCampaign.target || gmCampaign.target === 'local' || !roster) return null;
  // the character on this device: give to it directly
  if (character.sync && gmCampaign.target === character.sync.id) return null;
  return roster.find((c) => c.id === gmCampaign.target) || null;
}
/** name of whoever loot goes to */
export const lootTargetName = () => {
  const r = remoteLootTarget();
  return r ? r.name || 'Unnamed' : character.name || 'my character';
};
/** there is someone to give loot to */
export const canGiveLoot = () => !!remoteLootTarget() || !!currentOrigin();
/** send items, caps or XP to a roster character */
export async function sendGift(payload, label) {
  const r = remoteLootTarget();
  if (!r) return false;
  try {
    await callServer('gm_send', {
      p_code: gmCampaign.code,
      p_gm: gmCampaign.gm,
      p_char: r.id,
      p_payload: payload,
      p_label: label,
    });
    showToast('Sent ' + label + ' to ' + (r.name || 'player') + '. They’ll get it within about 20 seconds.');
    loadRoster();
    return true;
  } catch (e) {
    showToast('Couldn’t send: ' + e.message);
    return false;
  }
}
/** everything a GM can send, grouped for the picker */
export const sendableItemGroups = (): [string, string[]][] => [
  [
    'Weapons',
    Object.keys(WEAPONS).filter(
      (n) => !ROBOT_ARM_WEAPONS[n] && n !== 'Unarmed Strike' && !WEAPON_VARIANTS[n],
    ),
  ],
  ['Armour & clothing', APPAREL.map((a) => a.n)],
  ['Items', ITEMS.map((i) => i.n)],
  ['Ammo', [...new Set(Object.values(WEAPON_AMMO))]],
];

/** sync every 20 s and when the tab comes back into view; returns a stop function */
export function startBackgroundSync() {
  const tick = () => {
    if (document.hidden) return;
    if (character.sync) {
      pullGifts();
      refreshCampaignInfo();
    }
    if (gmCampaign.code && character.mode === 'gm') loadRoster();
  };
  const iv = setInterval(tick, 20000);
  document.addEventListener('visibilitychange', tick);
  const t0 = setTimeout(() => {
    if (character.sync) {
      pullGifts();
      refreshCampaignInfo();
      scheduleSync();
    }
    if (gmCampaign.code && character.mode === 'gm') loadRoster();
  }, 800);
  return () => {
    clearInterval(iv);
    clearTimeout(t0);
    document.removeEventListener('visibilitychange', tick);
  };
}

// ---------- GM: create, open and close a campaign on this device ----------
/** message on the GM's Campaign tab */
export function setGmMessage(message: string) {
  gmMessage = message;
}
/** start a new campaign and show its codes */
export async function createGmCampaign(name: string) {
  gmMessage = 'Creating…';
  notify();
  try {
    const r = await callServer('create_campaign', { p_name: name });
    gmCampaign = { code: r.code, gm: r.gm_code, name: r.name, target: 'local' };
    newCampaignCodes = r;
    saveGmCampaign();
    gmMessage = '';
    roster = [];
    loadRoster();
  } catch (e) {
    gmMessage = e.message;
  }
  notify();
}
/** open an existing campaign with its player and GM codes */
export async function openGmCampaign(codeIn: string, gmIn: string) {
  const code = codeIn.trim().toUpperCase(),
    gm = gmIn.trim().toUpperCase();
  if (!/^GM-/.test(gm)) {
    gmMessage =
      gm === code || !gm
        ? 'Opening a campaign needs the GM code too (it starts with GM-). If you’re a player, tap “Join as a player” instead.'
        : 'That isn’t a GM code — GM codes start with GM-. If you’re a player, tap “Join as a player” instead.';
    notify();
    return;
  }
  gmMessage = 'Checking…';
  notify();
  try {
    const ok = await callServer('gm_check', { p_code: code, p_gm: gm });
    if (!ok) {
      gmMessage = 'That player code and GM code don’t match a campaign.';
      notify();
      return;
    }
    const info = await callServer('campaign_info', { p_code: code });
    gmCampaign = { code, gm, name: (info && info.name) || 'Campaign', target: 'local' };
    saveGmCampaign();
    gmMessage = '';
    loadRoster();
  } catch (e) {
    gmMessage = e.message;
  }
  notify();
}

/** hide the 'save these codes' card */
/**
 * Give the campaign a new player code (typed by the GM, or random if left blank). Every player is signed out:
 * they join again with the new code and carry on with their character. The GM code doesn't change.
 */
export async function changePlayerCode(requested: string) {
  const wanted = String(requested || '')
    .trim()
    .toUpperCase();
  if (wanted && !/^[A-Z0-9][A-Z0-9-]{3,19}$/.test(wanted)) {
    gmMessage = 'Codes are 4–20 letters, numbers and dashes, e.g. FROS-7Q2K.';
    notify();
    return;
  }
  gmMessage = 'Changing the code…';
  notify();
  try {
    const result = await callServer('gm_change_code', {
      p_code: gmCampaign.code,
      p_gm: gmCampaign.gm,
      p_new: wanted || null,
    });
    gmCampaign = { ...gmCampaign, code: result.code };
    saveGmCampaign();
    gmMessage =
      'The player code is now ' + result.code + '. Players have been signed out and need to join with it.';
    loadRoster();
  } catch (e) {
    gmMessage = e.message;
  }
  notify();
}

export function dismissNewCampaignCodes() {
  newCampaignCodes = null;
  notify();
}

/** forget the GM campaign on this device */
export function closeGmCampaign() {
  gmCampaign = {};
  roster = null;
  saveGmCampaign();
  notify();
}
