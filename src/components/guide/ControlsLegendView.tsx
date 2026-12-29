import { Crown, Keyboard, Lock, MapPin } from 'lucide-react';
import { BOARD_LEGEND, KEYBOARD_SHORTCUTS } from './rulesData';

export function ControlsLegendView() {
  return (
    <div className="controls-stack">
      <section className="rules-card">
        <div className="rules-card__head">
          <span className="rules-card__icon" aria-hidden="true">
            <Keyboard />
          </span>
          <h3 className="rules-card__title display">Keyboard shortcuts</h3>
        </div>
        <ul className="shortcut-list">
          {KEYBOARD_SHORTCUTS.map((item) => (
            <li key={item.key} className="shortcut-row">
              <kbd className="kbd-chip">{item.key}</kbd>
              <span>{item.action}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="rules-card">
        <div className="rules-card__head">
          <span className="rules-card__icon" aria-hidden="true">
            <MapPin />
          </span>
          <h3 className="rules-card__title display">Reading board tiles</h3>
        </div>
        <div className="legend-grid">
          {BOARD_LEGEND.map((item) => (
            <div key={item.title} className="legend-item">
              <span className={`legend-swatch legend-swatch--${item.token}`} aria-hidden="true">
                {item.token === 'pips' && <Crown />}
                {item.token === 'loan' && <Lock />}
              </span>
              <div>
                <strong>{item.title}</strong>
                <p>{item.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
