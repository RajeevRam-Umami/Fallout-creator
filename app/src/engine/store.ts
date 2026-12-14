// App state and the bridge to React.
//
// The engine keeps one mutable `character` object. Actions change it and then call `commitChange()`,
// which tidies it up, saves it and calls `notify()`. React components subscribe through `useEngine()`
// and re-render on every notify. Components read state directly but only change it through `actions`.
import { syncStartingKit } from './apparel';
import { scheduleSync } from './campaign';
import { hasSurvivorTrait, maxCreationPerks, maxTagSkills } from './character';

// ---------- change notification (read by useEngine) ----------

type Listener = () => void;
const listeners = new Set<Listener>();
let version = 0;

export const subscribe = (listener: Listener) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
export const getVersion = () => version;

/** tell React that something changed */
export function notify() {
  version++;
  listeners.forEach((listener) => listener());
}

/** tidy the character after a change (kit, tag and perk limits), save it, and re-render */
export function commitChange() {
  syncStartingKit();
  if (character.tags.length > maxTagSkills()) character.tags.length = maxTagSkills();
  if (!hasSurvivorTrait('gift')) character.gifted = [];
  if (character.perks.length > maxCreationPerks()) character.perks.length = maxCreationPerks();
  saveCharacter();
  notify();
}

// ---------- transient messages ----------

/** short message that pops up at the bottom of the screen for a couple of seconds */
export let toastMessage = '';
let toastTimer: any = 0;
export function showToast(message: string) {
  toastMessage = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastMessage = '';
    notify();
  }, 2600);
  notify();
}

/** which box in the stats bar (0 HP, 1 radiation, 2 Luck) is briefly highlighted after a change, or -1 */
export let flashedStatIndex = -1;
export function flashStatBox(index: number) {
  flashedStatIndex = index;
  notify();
  setTimeout(() => {
    flashedStatIndex = -1;
    notify();
  }, 700);
}

/** progress or result of the PDF / save buttons on the Sheet tab */
export let sheetStatus = '';
export function setSheetStatus(message: string) {
  sheetStatus = message;
  notify();
}

/** one-off requests from the engine to the page: focus a field, open a box, scroll. `seq` changes each time. */
export let uiRequest: { focus?: string; open?: string; scroll?: boolean; seq: number } = { seq: 0 };
export function requestUi(request: { focus?: string; open?: string; scroll?: boolean }) {
  uiRequest = { ...request, seq: uiRequest.seq + 1 };
}

// ---------- the character ----------

/**
 * A saved character plus its Play and GM session state, stored as JSON in localStorage and in save codes.
 * The short property names are kept from the first version so existing saves keep loading.
 */
export interface Character {
  // --- Build mode
  /** build step shown (0 Origin … 5 Review) */
  step: number;
  name: string;
  concept: string;
  /** origin id from ORIGINS, e.g. 'vault', 'sm' (super mutant), 'handy' (Mister Handy), 'surv' (survivor) */
  origin: string;
  /** survivor trait ids chosen (survivors pick two) */
  traits: string[];
  /** attributes raised by the Gifted trait */
  gifted: string[];
  /** S.P.E.C.I.A.L. points spent on each attribute, on top of the origin's base */
  d: Record<string, number>;
  /** tag skills chosen at creation */
  tags: string[];
  /** skill ranks bought with skill points, by skill name */
  buy: Record<string, number>;
  /** perks chosen at creation */
  perks: string[];
  /** name of the gear pack chosen */
  pack: string;
  /** option chosen for each "pick one" line of the gear pack, keyed by line */
  picks: Record<string, string>;
  /** dice rolled for gear lines like "10 + 5 CD rounds", keyed by the line's text */
  rolls: Record<string, number>;
  trinket: string;
  notes: string;

  // --- Levelling
  xp: number;
  /** finished level-ups, oldest first */
  lv: any[];
  /** level-up in progress (its draft choices), or null */
  lu: any;
  /** a level-up has just finished (offers a fresh PDF) */
  justLevelled?: boolean;
  /** level-up perk search text and "show locked" toggle */
  luq?: string;
  luall?: boolean;

  // --- Navigation
  mode?: 'build' | 'play' | 'gm';
  /** Play tab shown */
  tab?: string;
  /** set once the character has been played, so Build mode becomes "Edit" */
  played?: number;
  /** mode to return to when leaving GM tools */
  gmPrev?: string;
  /** GM tab shown */
  gmTab?: string;
  /** errata notes open, by note id */
  info?: Record<string, boolean>;

  // --- Apparel (inventory ids → location index, or null for pieces with no choice)
  eq?: Record<string, number | null>;
  /** starting-kit apparel already auto-equipped once (so taking it off sticks) */
  seen?: Record<string, number>;
  /** apparel added during play */
  added?: { id: string; n: string }[];
  /** "my GM allows breaking the wearing rules" */
  gmOK?: boolean;
  /** power armour: switched off, damage taken per piece, pieces broken by a big hit, last hit message */
  paOff?: boolean;
  paDmg?: Record<string, number>;
  paBrk?: Record<string, number>;
  paMsg?: string;

  // --- Weapons
  /** equipped (ready) weapons, by inventory id */
  weq?: Record<string, boolean>;
  /** starting-kit weapons already auto-equipped once */
  wseen?: Record<string, number>;
  /** fitted mods per weapon id, by slot */
  wmods?: Record<string, Record<string, string>>;
  /** extra shots chosen per weapon (+1 CD each) */
  wext?: Record<string, number>;
  /** weapon whose Mods panel is open */
  wopen?: string;
  /** weapons added during play */
  wadd?: { id: string; n: string }[];
  /** ammo gained or spent since the start, by ammo type */
  ammoAdj?: Record<string, number>;
  /** ammo tracking switched to manual */
  ammoManual?: boolean;
  /** last shot fired, for Undo */
  lastShot?: { name: string; cost: number; t: string };
  /** ammo rows to highlight after a change */
  amFlash?: string[];
  /** favourite and stashed (left behind) weapons and items, by inventory id */
  fav?: Record<string, number>;
  stash?: Record<string, number>;

  // --- Health, items and effects
  /** current HP (null = full) */
  hpCur?: number | null;
  rads?: number;
  /** current Luck points (null = full) */
  luckCur?: number | null;
  /** caps gained or spent since the start */
  capsAdj?: number;
  /** items added during play, and quantity changes to any item, by inventory id */
  invAdd?: any[];
  invAdj?: Record<string, number>;
  /** tools switched off (backpacks etc. apply only while equipped) */
  tooleq?: Record<string, boolean>;
  /** active chem / food effects */
  fx?: any[];
  /** chems the character is addicted to */
  addict?: string[];
  /** chem doses taken this session (raises addiction risk) */
  doses?: Record<string, number>;
  /** injured body locations and active conditions */
  inj?: string[];
  cond?: string[];
  /** party and GM Action Point pools */
  ap?: number;
  apGM?: number;
  /** survival needs: hunger, thirst and sleep steps, and Fatigue */
  surv?: { h: number; t: number; s: number; f: number };

  // --- GM tools (kept with the character so a GM's last session survives a reload)
  /** last result per roll table, by table id */
  gmRes?: Record<string, any>;
  /** roll tables whose rows are shown */
  gmOpen?: Record<string, boolean>;
  /** number of dice for the "combat dice" table */
  gmCD?: number;
  /** encounter: enemies, last damage type picked, last enemy picked, XP already handed out */
  enc?: any[];
  encT?: number;
  encFsel?: string;
  encXPGiven?: number;

  // --- Campaign (player side)
  /** campaign joined: code, character id and secret, last sync time and error */
  sync?: any;
  /** items and XP received from the GM */
  giftLog?: any[];
  /** campaign this character was signed out of when the GM changed the code; joining again continues as it */
  kickedFrom?: { id: string; name: string; code: string } | null;

  [key: string]: any;
}

const CHARACTER_STORAGE_KEY = 'fo2d20-creator-v1';

export const newCharacter = (): Character => ({
  step: 0,
  name: '',
  concept: '',
  origin: '',
  traits: [],
  gifted: [],
  d: { STR: 0, PER: 0, END: 0, CHA: 0, INT: 0, AGI: 0, LCK: 0 },
  tags: [],
  buy: {},
  perks: [],
  pack: '',
  picks: {},
  rolls: {},
  trinket: '',
  notes: '',
  xp: 0,
  lv: [],
  lu: null,
});

/** the character on screen */
export let character = newCharacter();

/** swap in a different character (new, or loaded from a save) */
export function replaceCharacter(next: Character) {
  character = next;
}

try {
  const saved = JSON.parse(localStorage.getItem(CHARACTER_STORAGE_KEY) || 'null');
  if (saved) character = Object.assign(newCharacter(), saved);
} catch (e) {
  /* no storage, or a damaged save: start fresh */
}

/** saves from before Play mode existed used build steps 6 and 7 for levelling and inventory */
function migrateSave() {
  if (character.mode) return;
  if (character.step >= 6) {
    character.mode = 'play';
    character.tab = character.step === 6 ? 'level' : 'inventory';
    character.step = 5;
  } else character.mode = character.origin && character.pack && character.step >= 5 ? 'play' : 'build';
  if (character.mode === 'play') character.played = 1;
}
migrateSave();

export const saveCharacterLocally = () => {
  try {
    localStorage.setItem(CHARACTER_STORAGE_KEY, JSON.stringify(character));
  } catch (e) {
    /* storage full or blocked */
  }
};

/** save on this device, and queue a sync if the character is in a campaign */
export const saveCharacter = () => {
  saveCharacterLocally();
  if (typeof scheduleSync === 'function') scheduleSync();
};

export function startPlaying() {
  character.mode = 'play';
  character.played = 1;
  character.tab = character.tab || 'weapons';
}

// ---------- display preferences (per device, not per character) ----------

const UI_STORAGE_KEY = 'fo2d20-ui-v1';
/** icons: show icons and short labels */
export let uiPrefs = { icons: true };
try {
  uiPrefs = Object.assign(uiPrefs, JSON.parse(localStorage.getItem(UI_STORAGE_KEY) || '{}'));
} catch (e) {
  /* defaults */
}
export const saveUiPrefs = () => {
  try {
    localStorage.setItem(UI_STORAGE_KEY, JSON.stringify(uiPrefs));
  } catch (e) {
    /* storage full or blocked */
  }
};

// ---------- small helpers ----------

export const scrollToTop = () => {
  try {
    scrollTo(0, 0);
  } catch (e) {
    /* no window (tests) */
  }
};

/** add the value if it's missing, remove it if it's there */
export const toggleInList = (list: string[] | undefined, value: string) =>
  (list || []).includes(value) ? (list || []).filter((x) => x !== value) : (list || []).concat([value]);
