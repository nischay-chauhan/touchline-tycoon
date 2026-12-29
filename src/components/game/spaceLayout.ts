import type { CSSProperties } from 'react';

export type SpaceSide = 'bottom' | 'left' | 'top' | 'right';
export type SpaceCorner = 'corner-br' | 'corner-bl' | 'corner-tl' | 'corner-tr';

export interface SpacePlacement {
  style: CSSProperties;
  side: SpaceSide;
  corner: SpaceCorner | null;
}

export function getSpacePlacement(id: number): SpacePlacement {
  if (id === 0) return { style: { gridColumn: 11, gridRow: 11 }, side: 'bottom', corner: 'corner-br' };
  if (id >= 1 && id <= 9) return { style: { gridColumn: 11 - id, gridRow: 11 }, side: 'bottom', corner: null };
  if (id === 10) return { style: { gridColumn: 1, gridRow: 11 }, side: 'left', corner: 'corner-bl' };
  if (id >= 11 && id <= 19) return { style: { gridColumn: 1, gridRow: 21 - id }, side: 'left', corner: null };
  if (id === 20) return { style: { gridColumn: 1, gridRow: 1 }, side: 'top', corner: 'corner-tl' };
  if (id >= 21 && id <= 29) return { style: { gridColumn: id - 19, gridRow: 1 }, side: 'top', corner: null };
  if (id === 30) return { style: { gridColumn: 11, gridRow: 1 }, side: 'right', corner: 'corner-tr' };
  return { style: { gridColumn: 11, gridRow: id - 29 }, side: 'right', corner: null };
}
