import { AlertTriangle, CheckCircle2, Sparkles } from 'lucide-react';
import type { CoachAdvice } from '../../game';

interface CoachHintProps {
  advice: CoachAdvice | null;
  enabled: boolean;
  compact?: boolean;
}

export function CoachHint({ advice, enabled, compact = false }: CoachHintProps) {
  if (!enabled || !advice) return null;
  const Icon =
    advice.tone === 'good' ? CheckCircle2 : advice.tone === 'warn' ? AlertTriangle : Sparkles;

  return (
    <div
      className={`coach-hint coach-hint--${advice.tone}${compact ? ' coach-hint--compact' : ''}`}
      role="status"
    >
      <span className="coach-hint__icon" aria-hidden="true">
        <Icon />
      </span>
      <div className="coach-hint__body">
        <div className="coach-hint__head">
          <span className="coach-hint__tag">Coach tip</span>
          <strong>{advice.headline}</strong>
        </div>
        <p>{advice.detail}</p>
      </div>
    </div>
  );
}
