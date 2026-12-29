import { Scale } from 'lucide-react';
import { RULES_SECTIONS, TURN_FLOW } from './rulesData';

export function QuickStartView() {
  return (
    <>
      <div className="turn-flow" aria-label="Turn sequence">
        {TURN_FLOW.map((item) => (
          <div key={item.step} className="turn-flow__step">
            <span className="turn-flow__num">{item.step}</span>
            <strong>{item.title}</strong>
            <p>{item.detail}</p>
          </div>
        ))}
      </div>

      <div className="rules-grid">
        {RULES_SECTIONS.map(({ icon: Icon, title, points }) => (
          <section key={title} className="rules-card">
            <div className="rules-card__head">
              <span className="rules-card__icon" aria-hidden="true">
                <Icon />
              </span>
              <h3 className="rules-card__title display">{title}</h3>
            </div>
            <ul>
              {points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <div className="rules-callout">
        <Scale aria-hidden="true" />
        <p>
          <strong>Quick tip:</strong> Never spend down to £0 right before opponents upgrade! Keep
          around £700k–£1.5M in reserve early on, and aim to lock up at least one 2- or 3-stadium
          league via auctions or Club Transfers (T).
        </p>
      </div>
    </>
  );
}
