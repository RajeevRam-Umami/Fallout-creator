// Play → Sheet: PDF, save code, save/load, notes, review, wipe, and the campaign card.
import { useEffect, useRef, useState } from 'react';
import { actions } from '../../engine/actions';
import { character, uiRequest } from '../../engine/store';
import { BuildWarnings } from '../build/build-mode';
import { CharacterSummary } from '../shared/character-summary';
import { ConfirmButton } from '../shared/controls';
import { JoinCampaignCard } from '../shared/join-campaign-card';
import { SheetStatus } from './level-up-tab';

export function SheetTab() {
  const [code, setCode] = useState<string | null>(null);
  const [loadOpen, setLoadOpen] = useState(false);
  const [txt, setTxt] = useState('');
  const codeRef = useRef<HTMLTextAreaElement>(null),
    loadRef = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (uiRequest.open === 'load') {
      setLoadOpen(true);
      setTimeout(() => loadRef.current?.focus(), 0);
    }
    if (uiRequest.open === 'loaded') {
      setLoadOpen(false);
      setTxt('');
    }
  }, [uiRequest.seq]);
  useEffect(() => {
    if (code != null && codeRef.current) {
      codeRef.current.focus();
      codeRef.current.select();
    }
  }, [code]);
  return (
    <>
      <div className="camphost" data-where="sheet">
        <JoinCampaignCard />
      </div>
      <h2 className="ph">Character sheet</h2>
      <p className="lede">
        Download the editable PDF, back up your character, or check everything at a glance.
      </p>
      <div className="tools">
        <button className="btn gold" id="pdf" onClick={actions.downloadPdf}>
          Download editable PDF sheet
        </button>
        <button className="btn ghost" id="json" onClick={() => setCode(actions.copySaveCode())}>
          Copy save code
        </button>
        <button className="btn ghost" id="savefile" onClick={actions.saveToFile}>
          Save to file
        </button>
        <button
          className="btn ghost"
          id="load"
          onClick={() => {
            setLoadOpen(!loadOpen);
            if (!loadOpen) setTimeout(() => loadRef.current?.focus(), 0);
          }}
        >
          Load a save
        </button>
      </div>
      <p style={{ margin: '-4px 0 12px', fontWeight: 600 }}>
        <SheetStatus id="status" />
      </p>
      <div id="codebox" hidden={code == null} className="card" style={{ marginBottom: 12 }}>
        <label className="f" htmlFor="codetxt">
          Your save code — keep it somewhere safe (notes app, message to yourself)
        </label>
        <textarea
          ref={codeRef}
          id="codetxt"
          readOnly
          value={code || ''}
          style={{ font: '13px/1.4 ui-monospace,monospace', minHeight: 110 }}
        />
        <p className="tn">
          If it didn’t copy automatically, press and hold in the box, Select All, then Copy.
        </p>
      </div>
      <div id="loadbox" hidden={!loadOpen} className="card" style={{ marginBottom: 12 }}>
        <label className="f" htmlFor="loadtxt">
          Paste a save code
        </label>
        <textarea
          ref={loadRef}
          id="loadtxt"
          placeholder="Paste a save code here"
          value={txt}
          onChange={(e) => setTxt(e.target.value)}
          style={{ font: '13px/1.4 ui-monospace,monospace' }}
        />
        <div className="tools" style={{ marginTop: 8 }}>
          <button className="btn" id="loadgo" onClick={() => actions.loadSaveCode(txt)}>
            Load code
          </button>
          <label
            className="btn ghost"
            style={{ display: 'inline-flex', alignItems: 'center', cursor: 'pointer' }}
          >
            Load from file
            <input
              type="file"
              id="loadfile"
              accept=".json,application/json,text/plain"
              style={{ position: 'absolute', width: 1, height: 1, opacity: 0 }}
              onChange={(e) => {
                const f = e.target.files && e.target.files[0];
                if (f) actions.loadSaveFile(f);
                e.target.value = '';
              }}
            />
          </label>
        </div>
        <p className="tn">Loading replaces the character on screen.</p>
      </div>
      <div id="warn">
        <BuildWarnings />
      </div>
      <label className="f" htmlFor="notes">
        Background and appearance notes (go on the sheet)
      </label>
      <textarea
        id="notes"
        placeholder="Where did they grow up? What do they want? What do they look like?"
        value={character.notes || ''}
        onChange={(e) => actions.setNotes(e.target.value)}
      />
      <div id="review">
        <CharacterSummary />
      </div>
      <div className="tools" style={{ marginTop: 18 }}>
        <ConfirmButton
          id="wipe"
          label="Start a new character"
          confirm="Tap again to wipe this character"
          onConfirm={actions.startNewCharacter}
        />
      </div>
    </>
  );
}
