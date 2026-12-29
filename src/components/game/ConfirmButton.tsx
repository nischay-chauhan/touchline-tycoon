import { useEffect, useRef, useState, type ReactNode } from 'react';

interface ConfirmButtonProps {
  className?: string;
  icon?: ReactNode;
  label: ReactNode;
  confirmLabel?: ReactNode;
  title?: string;
  disabled?: boolean;
  onConfirm: () => void;
}

export function ConfirmButton({
  className = 'btn btn--secondary btn--sm',
  icon,
  label,
  confirmLabel = 'Confirm?',
  title,
  disabled = false,
  onConfirm,
}: ConfirmButtonProps) {
  const [armed, setArmed] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    [],
  );

  const handleClick = () => {
    if (armed) {
      if (timer.current !== null) window.clearTimeout(timer.current);
      setArmed(false);
      onConfirm();
      return;
    }
    setArmed(true);
    timer.current = window.setTimeout(() => setArmed(false), 3200);
  };

  return (
    <button
      type="button"
      className={`${className}${armed ? ' is-armed' : ''}`}
      title={title}
      disabled={disabled}
      onClick={handleClick}
    >
      {icon}
      {armed ? confirmLabel : label}
    </button>
  );
}
