import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Dices } from 'lucide-react';
import type { DiceRoll } from '../../game/types';

const PIPS: Record<number, readonly number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

function randomFace(): number {
  return 1 + Math.floor(Math.random() * 6);
}

interface DieProps {
  value: number | null;
  rolling: boolean;
  index: 0 | 1;
}

function Die({ value, rolling, index }: DieProps) {
  if (value === null) {
    return (
      <div className="die die--ghost" aria-hidden="true">
        <Dices />
      </div>
    );
  }
  const pips = PIPS[value] ?? [];
  return (
    <div
      className={`die${rolling ? ` die--rolling die--rolling-${index}` : ' die--settled'}`}
      aria-hidden="true"
    >
      {Array.from({ length: 9 }, (_, cell) => (
        <span key={cell} className="die__cell">
          {pips.includes(cell) && <i className={value === 1 ? 'die__pip die__pip--one' : 'die__pip'} />}
        </span>
      ))}
    </div>
  );
}

interface DiceTrayProps {
  roll: DiceRoll | null;
  activeColor: string;
}

export function DiceTray({ roll, activeColor }: DiceTrayProps) {
  const [faces, setFaces] = useState<[number | null, number | null]>(
    roll ? [roll.d1, roll.d2] : [null, null],
  );
  const [rolling, setRolling] = useState(false);
  const lastSeqRef = useRef(roll?.seq ?? 0);

  useEffect(() => {
    if (!roll) return;
    if (roll.seq === lastSeqRef.current) return;
    lastSeqRef.current = roll.seq;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setFaces([roll.d1, roll.d2]);
      setRolling(false);
      return;
    }

    setRolling(true);
    const interval = window.setInterval(() => {
      setFaces([randomFace(), randomFace()]);
    }, 65);
    const timer = window.setTimeout(() => {
      window.clearInterval(interval);
      setFaces([roll.d1, roll.d2]);
      setRolling(false);
    }, 690);

    return () => {
      window.clearInterval(interval);
      window.clearTimeout(timer);
    };
  }, [roll]);

  const settled = roll && !rolling;
  const isDoubles = Boolean(settled && roll && roll.d1 === roll.d2);

  return (
    <div className="dice-tray" style={{ '--turn-color': activeColor } as CSSProperties}>
      <div className="dice-tray__dice">
        <Die value={faces[0]} rolling={rolling} index={0} />
        <Die value={faces[1]} rolling={rolling} index={1} />
      </div>
      <div className="dice-tray__readout" aria-live="polite">
        {rolling ? (
          <span className="dice-tray__rolling">Rolling…</span>
        ) : settled && roll ? (
          <>
            <span className="dice-tray__sum">
              {roll.d1} + {roll.d2} = <strong>{roll.d1 + roll.d2}</strong>
            </span>
            {isDoubles && <span className="dice-tray__doubles">Doubles</span>}
          </>
        ) : (
          <span className="dice-tray__idle">Waiting for kick-off</span>
        )}
      </div>
    </div>
  );
}
