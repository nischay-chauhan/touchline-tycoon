import { ArrowRight, CheckCircle2, Sparkles } from 'lucide-react';
import { EXAMPLE_PLAYS } from './rulesData';

export function ExamplePlaysView() {
  return (
    <>
      <div className="example-grid">
        {EXAMPLE_PLAYS.map((play) => (
          <article key={play.title} className="example-card">
            <span className="example-card__tag">{play.tag}</span>
            <h3 className="example-card__title display">{play.title}</h3>
            <p className="example-card__setup">{play.setup}</p>
            <ol className="example-card__steps">
              {play.steps.map((step, index) => (
                <li key={step}>
                  <span className="example-card__step-num">{index + 1}</span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
            <div className="example-card__outcome">
              <CheckCircle2 aria-hidden="true" />
              <span>{play.outcome}</span>
            </div>
          </article>
        ))}
      </div>

      <div className="rules-callout">
        <Sparkles aria-hidden="true" />
        <p>
          <strong>Pro move:</strong> Click any tile on the board at any time to inspect its live rent
          ladder, current upgrade tier, and owner before placing a bid or offering a swap{' '}
          <ArrowRight aria-hidden="true" className="inline-icon" /> no guesswork needed.
        </p>
      </div>
    </>
  );
}
