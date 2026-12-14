import { ReactNode, useEffect, useState } from 'react';
import { st, ERR, act } from '../engine/core';

/** − value + stepper */
export function Stepper({ value, onDown, onUp, downLabel, upLabel, downDisabled, upDisabled, outLabel, data }: {
  value: ReactNode; onDown: () => void; onUp: () => void; downLabel: string; upLabel: string;
  downDisabled?: boolean; upDisabled?: boolean; outLabel?: string; data?: { down?: Record<string, string>; up?: Record<string, string> };
}) {
  return (
    <span className="stepper">
      <button {...(data?.down || {})} onClick={onDown} disabled={downDisabled} aria-label={downLabel}>−</button>
      <output aria-label={outLabel}>{value}</output>
      <button {...(data?.up || {})} onClick={onUp} disabled={upDisabled} aria-label={upLabel}>+</button>
    </span>
  );
}
/** a button that needs a second tap to confirm */
export function ConfirmButton({ id, className = 'btn ghost', label, confirm, onConfirm, data }: { id?: string; className?: string; label: string; confirm: string; onConfirm: () => void; data?: Record<string, string> }) {
  const [sure, setSure] = useState(false);
  return <button id={id} className={className} {...(data || {})} onClick={() => { if (sure) { setSure(false); onConfirm(); } else setSure(true); }}>{sure ? confirm : label}</button>;
}
/** errata (i) button and the note it opens */
export function ErrIcon({ k, id = '' }: { k: string; id?: string }) {
  if (!ERR[k]) return null;
  const key = k + '|' + id, open = !!(st.info || {})[key];
  const click = (e: React.MouseEvent | React.KeyboardEvent) => { e.preventDefault(); e.stopPropagation(); act.toggleInfo(key); };
  return <span className="info" role="button" tabIndex={0} data-info={key} aria-expanded={open} aria-label="Errata: why this differs from the first printing" title="Changed by official errata — tap for details"
    onClick={click} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') click(e); }}>i</span>;
}
export function ErrNote({ k, id = '' }: { k: string; id?: string }) {
  const key = k + '|' + id;
  if (!ERR[k] || !(st.info || {})[key]) return null;
  return <span className="errnote"><b>Errata, {ERR[k][0]}:</b> {ERR[k][1]}</span>;
}
export const ErrIcons = ({ ks, id }: { ks?: string[]; id?: string }) => <>{(ks || []).map((k) => <ErrIcon key={k} k={k} id={id} />)}</>;
export const ErrNotes = ({ ks, id }: { ks?: string[]; id?: string }) => <>{(ks || []).map((k) => <ErrNote key={k} k={k} id={id} />)}</>;
/** a button that shows a short "pressed" animation */
export function PressButton({ className, children, onClick, ...rest }: any) {
  const [p, setP] = useState(false);
  useEffect(() => { if (!p) return; const t = setTimeout(() => setP(false), 350); return () => clearTimeout(t); }, [p]);
  return <button className={(className || '') + (p ? ' pressed' : '')} onClick={(e) => { setP(true); onClick && onClick(e); }} {...rest}>{children}</button>;
}
/** number box that commits as you type, without fighting you while the box is empty */
export function NumberField({ value, onCommit, ...rest }: { value: number; onCommit: (n: number) => void; [k: string]: any }) {
  const [draft, setDraft] = useState(String(value));
  useEffect(() => { if ((parseInt(draft, 10) || 0) !== value || draft === '') setDraft(String(value)); }, [value]);
  return <input type="number" {...rest} value={draft} onChange={(e) => { const v = e.target.value; setDraft(v); if (v !== '') onCommit(parseInt(v, 10) || 0); }} onBlur={() => { if (draft === '') setDraft(String(value)); }} />;
}
/** copy-to-clipboard button that reports what happened in its own label */
export function CopyBtn({ v, label = 'Copy' }: { v: string; label?: string }) {
  const [t, setT] = useState(label);
  return <button className="tagbtn" data-copy={v} onClick={() => { try { navigator.clipboard.writeText(v).then(() => setT('Copied ✓'), () => setT('Select and copy')); } catch (e) { /* no clipboard */ } }}>{t}</button>;
}
