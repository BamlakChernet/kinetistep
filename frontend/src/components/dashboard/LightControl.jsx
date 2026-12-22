import { useState } from 'react';
import { Lightbulb } from 'lucide-react';
import { LIGHT_MODES } from '../../api/controlApi';
import './LightControl.css';

const LightControl = ({ lightMode, lightOn, onSaveMode, saving, saveError }) => {
  const [pending, setPending] = useState(null);
  const active = pending ?? lightMode ?? 'auto';

  const pick = async (mode) => {
    if (saving || mode === active) return;
    setPending(mode);
    try {
      await onSaveMode?.(mode);
    } finally {
      setPending(null);
    }
  };

  return (
    <div className="light-control">
      <div className="light-head">
        <span className={`lamp-icon ${lightOn ? 'lamp-on' : ''}`}>
          <Lightbulb size={22} />
        </span>
        <div>
          <p className="light-title">Street light</p>
          <p className="light-state">{lightOn ? 'On' : 'Off'} · mode {active}</p>
        </div>
      </div>
      <div className="light-seg" role="group" aria-label="Light mode">
        {LIGHT_MODES.map((mode) => (
          <button
            key={mode}
            type="button"
            className={`light-seg-btn ${active === mode ? 'on' : ''}`}
            aria-pressed={active === mode}
            onClick={() => pick(mode)}
            disabled={saving}
          >
            {mode.charAt(0).toUpperCase() + mode.slice(1)}
          </button>
        ))}
      </div>
      {saveError && <p className="light-error">{saveError}</p>}
      <p className="light-note">
        Auto lights the LED while people are walking. The battery cut-off still applies in every mode.
        The setting is stored on the server and sent back to the tile with its next upload.
      </p>
    </div>
  );
};

export default LightControl;
