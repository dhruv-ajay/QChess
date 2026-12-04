import { X } from 'lucide-react'
import { THEMES, type Settings } from './settings'

export function SettingsPanel({
  open,
  settings,
  onChange,
  onClose,
}: {
  open: boolean
  settings: Settings
  onChange: (settings: Settings) => void
  onClose: () => void
}) {
  if (!open) return null
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <section
        className="modal settings-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Settings"
        onClick={(event) => event.stopPropagation()}
      >
        <button className="modal-close icon-button" aria-label="Close" onClick={onClose}>
          <X size={19} />
        </button>
        <h2>Settings</h2>

        <div className="settings-group">
          <h3>Board theme</h3>
          <div className="theme-row">
            {THEMES.map((theme) => (
              <button
                key={theme.id}
                className={`theme-swatch ${settings.theme === theme.id ? 'chosen' : ''}`}
                onClick={() => onChange({ ...settings, theme: theme.id })}
                aria-label={`${theme.name} board`}
                aria-pressed={settings.theme === theme.id}
              >
                <span style={{ background: theme.light }} />
                <span style={{ background: theme.dark }} />
                <small>{theme.name}</small>
              </button>
            ))}
          </div>
        </div>

        <div className="settings-group">
          <h3>Board</h3>
          <Toggle
            label="Coordinates"
            hint="Show the file and rank letters"
            value={settings.coordinates}
            onClick={() => onChange({ ...settings, coordinates: !settings.coordinates })}
          />
          <Toggle
            label="Legal move dots"
            hint="Highlight squares you can move to"
            value={settings.legalMoves}
            onClick={() => onChange({ ...settings, legalMoves: !settings.legalMoves })}
          />
          <Toggle
            label="Piece animation"
            hint="Slide pieces between squares"
            value={settings.animations}
            onClick={() => onChange({ ...settings, animations: !settings.animations })}
          />
        </div>

        <div className="settings-group">
          <h3>Game</h3>
          <Toggle
            label="Move sounds"
            hint="A soft click on every move"
            value={settings.sound}
            onClick={() => onChange({ ...settings, sound: !settings.sound })}
          />
          <Toggle
            label="Evaluation bar"
            hint="Show the engine's read in analysis and bot games"
            value={settings.evalBar}
            onClick={() => onChange({ ...settings, evalBar: !settings.evalBar })}
          />
        </div>
        <button className="primary" onClick={onClose}>
          Done
        </button>
        <p className="settings-note">Settings are saved in this browser.</p>
      </section>
    </div>
  )
}

function Toggle({
  label,
  hint,
  value,
  onClick,
}: {
  label: string
  hint: string
  value: boolean
  onClick: () => void
}) {
  return (
    <button className="toggle-row" onClick={onClick} role="switch" aria-checked={value}>
      <span>
        <strong>{label}</strong>
        <small>{hint}</small>
      </span>
      <i className={`switch ${value ? 'on' : ''}`} aria-hidden="true">
        <b />
      </i>
    </button>
  )
}
