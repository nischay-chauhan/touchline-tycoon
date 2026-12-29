import { useAnimatedNumber } from '../hooks/useAnimatedNumber';
import { formatMoney } from '../game/format';

interface AnimatedMoneyProps {
  value: number;
  className?: string;
}

export function AnimatedMoney({ value, className }: AnimatedMoneyProps) {
  const display = useAnimatedNumber(value);
  return (
    <span className={`tabular${className ? ` ${className}` : ''}`}>{formatMoney(display)}</span>
  );
}
