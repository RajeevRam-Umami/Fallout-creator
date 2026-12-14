// Icon components. Small hand-drawn icons (IC) and game-icons.net artwork (GI), rendered as real
// React SVG elements so they sit directly inside labels, tiles and table cells.
import { Fragment, ReactNode } from 'react';
import { IC, GI, KW, SHORT, PARTS, LOCSET, LOCICON, TABIC, kwKey, partsOf, KWRE } from '../engine/core';

const parsed: Record<string, { vb: string; inner: string }> = {};
function svgParts(k: string) {
  if (!parsed[k]) { const s = IC[k] || ''; parsed[k] = { vb: (s.match(/viewBox="([^"]+)"/) || [])[1] || '0 0 24 24', inner: s.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '') }; }
  return parsed[k];
}
/** small icon, hidden when the header icon toggle is off (class "ic"); pass className "dri" to always show */
export function Ic({ k, className = 'ic' }: { k: string; className?: string }) {
  if (!IC[k]) return null;
  const p = svgParts(k);
  return <svg className={className} viewBox={p.vb} aria-hidden="true" focusable="false" dangerouslySetInnerHTML={{ __html: p.inner }} />;
}
/** game-icons.net icon; with `letter` it gets an L/R/1/2/3 badge drawn by CSS (never part of the page text) */
export function Gi({ k, cls = '', letter, mirror }: { k: string; cls?: string; letter?: string; mirror?: boolean }) {
  if (!GI[k]) return null;
  const svg = <svg className={'gi ' + (letter ? '' : cls)} viewBox="0 0 512 512" aria-hidden="true" focusable="false"><g transform={mirror ? 'matrix(-1 0 0 1 512 0)' : undefined} dangerouslySetInnerHTML={{ __html: GI[k] }} /></svg>;
  return letter ? <span className={'giw ' + cls} aria-hidden="true">{svg}<span className="gil" data-l={letter} /></span> : svg;
}
export function LocIco({ kind, k, cls = '' }: { kind: string; k: string; cls?: string }) {
  const x = (LOCICON[kind] || LOCICON.human)[k];
  if (!x) return null;
  const o = x[1] || {};
  return <Gi k={x[0]} letter={o.letter} mirror={!!o.mirror} cls={'ic loc ' + cls} />;
}
/** small body figure with some parts lit (armour coverage like "arms, legs, torso") */
export function BodyFig({ parts }: { parts: string[] }) {
  const on = (p: string) => (parts.includes(p) ? 'on' : undefined);
  return (
    <svg className="ic body" viewBox="0 0 20 26" aria-hidden="true" focusable="false">
      <circle className={on('head')} cx="10" cy="4" r="3.3" /><rect className={on('torso')} x="6.4" y="8" width="7.2" height="8.6" rx="1.6" />
      <rect className={on('larm')} x="2.2" y="8.2" width="3.4" height="9" rx="1.6" /><rect className={on('rarm')} x="14.4" y="8.2" width="3.4" height="9" rx="1.6" />
      <rect className={on('lleg')} x="6.4" y="17.4" width="3.2" height="8" rx="1.5" /><rect className={on('rleg')} x="10.4" y="17.4" width="3.2" height="8" rx="1.5" />
    </svg>
  );
}
/** a location name for a body type, if the text is one */
export function locByName(txt: string, kind?: string | null) {
  const t = String(txt).trim().toLowerCase();
  for (const k of [kind, 'human', 'quad', 'handy'].filter(Boolean) as string[]) {
    const x = LOCSET[k].find((l) => l[1].toLowerCase() === t);
    if (x) return { kind: k === kind ? k : kind || k, key: x[0], short: x[2] };
  }
  return null;
}
/** a word that shows its short form while icons are on; the full word stays in the page text */
export function Short({ text }: { text: string }) {
  const sh = SHORT[text.trim().toLowerCase()];
  return sh ? <span className="lf" data-s={sh}><span>{text}</span></span> : <>{text}</>;
}
/**
 * Decorated label: damage types, stats, qualities get a coloured icon; body locations get a body-part icon.
 * Returns the extra className and the children to render inside the label's element.
 */
export function deco(text: string, opts: { pill?: boolean; kind?: string | null; multi?: boolean } = {}): { cls: string; node: ReactNode } {
  const k = kwKey(text);
  if (k) { const [i, c] = KW[k]; return { cls: 'k-' + c, node: <>{<Ic k={i} />}{opts.pill ? text : <Short text={text} />}</> }; }
  const one = locByName(text, opts.kind);
  if (one && text.length < 40) return { cls: '', node: <><LocIco kind={one.kind} k={one.key} /><Short text={text} /></> };
  const p = PARTS[text.toLowerCase()] || (opts.multi ? partsOf(text) : null);
  if (p && text.length < 40) return { cls: '', node: <><BodyFig parts={p} /><Short text={text} /></> };
  return { cls: '', node: text };
}
/** a pill with the right colour and icon for its text */
export function Pill({ text, className = '', title }: { text: string; className?: string; title?: string }) {
  const d = deco(text, { pill: true });
  return <span className={['pill', className, d.cls].filter(Boolean).join(' ')} title={title || undefined}>{d.node}</span>;
}
/** text with a small coloured icon in front of damage words (Physical, Energy, Piercing…) */
export function Words({ text }: { text: string }) {
  const out: ReactNode[] = []; const re = new RegExp(KWRE.source, 'g'); let last = 0, m: RegExpExecArray | null, i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const key = kwKey(m[0]); const [ic, c] = KW[key];
    out.push(<span key={i++} className={'kw k-' + c}><Ic k={ic} />{SHORT[key] ? <span className="lf" data-s={SHORT[key]}><span>{m[0]}</span></span> : m[0]}</span>);
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return <>{out.map((x, j) => <Fragment key={'w' + j}>{x}</Fragment>)}</>;
}
export const tabIcon = (k: string) => (TABIC[k] ? <Ic k={TABIC[k]} /> : null);
/** table cells and small labels that pick up an icon when their text is a keyword or a body location */
export const Th = ({ t, kind }: { t: string; kind?: string | null }) => { const x = deco(t, { kind }); return <th className={x.cls || undefined}>{x.node}</th>; };
export const Td = ({ t, kind }: { t: string; kind?: string | null }) => { const x = deco(t, { kind, multi: true }); return <td className={x.cls || undefined}>{x.node === t && new RegExp(KWRE.source).test(t) ? <Words text={t} /> : x.node}</td>; };
export const Tn = ({ t }: { t: string }) => { const x = deco(t, { multi: true }); return <span className={'tn' + (x.cls ? ' ' + x.cls : '')}>{x.node}</span>; };
