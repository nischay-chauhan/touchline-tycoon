import { ArrowRight, Compass, X } from 'lucide-react';

interface SpotlightTourProps {
  step: number;
  onNext: () => void;
  onDismiss: () => void;
}

const TOUR_STEPS = [
  {
    title: 'Before you roll',
    text: 'Check My Assets (B), Market / Matchday Packs (M), or Transfers (T) in the top bar anytime before rolling.',
  },
  {
    title: 'Redeem your free Pack Token',
    text: 'Every club starts with 1 free Pack Token — open Matchday Packs for cash windfalls, VAR cards, or instant stars!',
  },
  {
    title: 'Hover or click any venue',
    text: 'Hovering highlights matching colour-league partners and current rent; clicking shows full build & loan controls.',
  },
  {
    title: 'Win by Club Value',
    text: 'Roll the dice in the pitch centre! Top Club Value (cash + grounds + stands + stars) at Full-Time lifts the trophy.',
  },
] as const;

export function SpotlightTour({ step, onNext, onDismiss }: SpotlightTourProps) {
  const current = TOUR_STEPS[step];
  if (!current) return null;
  const isLast = step >= TOUR_STEPS.length - 1;

  return (
    <aside className="tour-banner" aria-label="First match walkthrough">
      <div className="tour-banner__left">
        <span className="tour-banner__badge">
          <Compass aria-hidden="true" /> Tip {step + 1}/{TOUR_STEPS.length}
        </span>
        <div className="tour-banner__text">
          <strong>{current.title}</strong>
          <span>{current.text}</span>
        </div>
      </div>
      <div className="tour-banner__actions">
        <button type="button" className="btn btn--ghost btn--sm" onClick={onDismiss}>
          <X aria-hidden="true" /> Skip tour
        </button>
        <button type="button" className="btn btn--primary btn--sm" onClick={isLast ? onDismiss : onNext}>
          {isLast ? 'Got it' : 'Next tip'} <ArrowRight aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
}
