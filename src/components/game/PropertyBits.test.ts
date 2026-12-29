import { describe, expect, it } from 'vitest';
import { SPACES_BY_ID, buildPlayerConfigs, startGame } from '../../game';
import { rentRows } from './PropertyBits';

describe('rentRows', () => {
  it('doubles the displayed base rent value when a club owns the full stadium group at level 0', () => {
    const state = startGame({ players: buildPlayerConfigs('local'), seasonWeeks: 12, seed: 1 });
    const riverside = SPACES_BY_ID[1]!;

    state.properties[1]!.ownerId = 0;
    expect(rentRows(state, riverside)[0]).toEqual({
      label: 'Base rent',
      value: '£20k',
      active: true,
    });

    state.properties[3]!.ownerId = 0;
    expect(rentRows(state, riverside)[0]).toEqual({
      label: 'Base rent · doubled',
      value: '£40k',
      active: true,
    });

    state.properties[1]!.level = 1;
    expect(rentRows(state, riverside)[0]).toEqual({
      label: 'Base rent',
      value: '£20k',
      active: false,
    });
  });
});
