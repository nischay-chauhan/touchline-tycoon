import type { CSSProperties } from 'react';

interface ClubCrestProps {
  badge: string;
  color: string;
  colorDark: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  muted?: boolean;
  className?: string;
}

export function ClubCrest({
  badge,
  color,
  colorDark,
  size = 'md',
  muted = false,
  className = '',
}: ClubCrestProps) {
  return (
    <span
      className={`crest crest--${size}${muted ? ' crest--muted' : ''}${className ? ` ${className}` : ''}`}
      style={
        {
          '--crest-color': color,
          '--crest-dark': colorDark,
        } as CSSProperties
      }
      aria-hidden="true"
    >
      <span className="crest__inner">
        <span className="crest__mono">{badge}</span>
      </span>
    </span>
  );
}
