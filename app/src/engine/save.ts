// Saving and loading characters: save codes, save files and downloads (with a fallback inside Claude).
import { character, commitChange, newCharacter, replaceCharacter, requestUi, setSheetStatus } from './store';

/** the Claude host's download helper, when running inside a Claude artifact */
export let downloadsCapability = null;
/** ask the Claude host for its download helper (gives up after a short wait) */
export const requestDownloads = () => {
  try {
    return window.claude
      ? Promise.race([
          window.claude.use('downloads'),
          new Promise((r) => setTimeout(() => r(null), 4000)),
        ]).then(
          (x) => (downloadsCapability = x || downloadsCapability),
          () => downloadsCapability,
        )
      : Promise.resolve(downloadsCapability);
  } catch (e) {
    return Promise.resolve(downloadsCapability);
  }
};
setTimeout(requestDownloads, 50);
/** the character as a code to copy */
export function makeSaveCode() {
  return btoa(unescape(encodeURIComponent(JSON.stringify(character))));
}
/** load a character from a save code or file contents */
export function loadSaveCode(code) {
  code = String(code || '').trim();
  if (!code) {
    setSheetStatus('Paste a save code first.');
    return;
  }
  let o = null;
  try {
    o = code.startsWith('{')
      ? JSON.parse(code)
      : JSON.parse(decodeURIComponent(escape(atob(code.replace(/\s+/g, '')))));
  } catch (e) {}
  if (!o || typeof o !== 'object' || !('origin' in o) || !o.d) {
    setSheetStatus('That doesn’t look like a save code from this creator — check you copied all of it.');
    return;
  }
  replaceCharacter(Object.assign(newCharacter(), o));
  if (character.step > 5) character.step = 5;
  character.mode = 'play';
  character.played = 1;
  character.tab = 'sheet';
  commitChange();
  requestUi({ open: 'loaded' });
  setSheetStatus('Loaded ' + (character.name || 'your character') + '.');
}
// outside Claude (opened as a plain .html file or hosted elsewhere): use a normal browser download
/** running as a normal web page, not inside Claude */
export const isStandalonePage = () => !window.claude;
/** download data as a file the ordinary browser way */
export function downloadBlob(data: any, filename: string, type?: string) {
  const b = data instanceof Blob ? data : new Blob([data], { type });
  const u = URL.createObjectURL(b);
  const a = document.createElement('a');
  a.href = u;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 60000);
}
/** a readable reason a download failed */
export const downloadErrorMessage = (error) => {
  const c = error && error.code;
  return c === 'declined'
    ? 'Download cancelled.'
    : c === 'host_unavailable'
      ? 'This app can’t save files. Open the creator in a web browser or on a computer to download.'
      : c === 'rate_limited'
        ? 'Another save is still waiting for your answer — try again in a moment.'
        : 'Couldn’t save the file' + (c ? ' (' + c + ')' : '') + '.';
};
/** download the character as a .json file */
export async function saveToFile() {
  const fn =
    (character.name || 'character')
      .replace(/[^\w \-]/g, '')
      .trim()
      .replace(/\s+/g, ' ') + ' - Fallout character.json';
  if (isStandalonePage()) {
    downloadBlob(JSON.stringify(character, null, 1), fn, 'application/json');
    setSheetStatus('Saved ' + fn + ' to your downloads. Use Load a save → Load from file to open it again.');
    return;
  }
  if (!downloadsCapability) await requestDownloads();
  if (!downloadsCapability) {
    setSheetStatus('Saving files isn’t available on this shared link — use Copy save code instead.');
    return;
  }
  setSheetStatus('Check for a prompt to allow the download…');
  try {
    await downloadsCapability.save({ filename: fn, data: JSON.stringify(character, null, 1) });
    setSheetStatus('Saved ' + fn + '. Use Load a save → Load from file to open it again.');
  } catch (e) {
    setSheetStatus(downloadErrorMessage(e) + ' You can use Copy save code instead.');
  }
}
