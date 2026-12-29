import { describe, expect, it } from 'vitest';
import { GameController } from './controller';
import { buildPlayerConfigs } from './presets';

describe('GameController proactive CPU offers', () => {
  it('pauses on pendingAiOffer for human targets and resumes cleanly on accept or decline', async () => {
    const controller = new GameController({
      players: buildPlayerConfigs('solo'),
      seasonWeeks: 12,
      seed: 19,
    });
    const snap = controller.getSnapshot();
    const state = snap.state;
    state.currentPlayer = 1;
    state.phase = 'awaiting-roll';
    state.properties[1]!.ownerId = 1;
    state.properties[3]!.ownerId = 0;

    controller.start();
    await new Promise((resolve) => setTimeout(resolve, 60));

    const duringOffer = controller.getSnapshot();
    expect(duringOffer.pendingAiOffer).not.toBeNull();
    expect(duringOffer.pendingAiOffer?.toId).toBe(0);
    expect(duringOffer.pendingAiOffer?.requestPropertyIds).toEqual([3]);

    controller.respondToAiOffer(true);
    expect(controller.getSnapshot().pendingAiOffer).toBeNull();
    expect(controller.getSnapshot().state.properties[3]?.ownerId).toBe(1);
    controller.dispose();
  });

  it('keeps cooldown after a declined offer so the CPU rolls normally', async () => {
    const controller = new GameController({
      players: buildPlayerConfigs('solo'),
      seasonWeeks: 12,
      seed: 23,
    });
    controller.setSpeed('fast');
    const state = controller.getSnapshot().state;
    state.currentPlayer = 1;
    state.phase = 'awaiting-roll';
    state.properties[1]!.ownerId = 1;
    state.properties[3]!.ownerId = 0;

    controller.start();
    await new Promise((resolve) => setTimeout(resolve, 60));
    expect(controller.getSnapshot().pendingAiOffer).not.toBeNull();

    controller.respondToAiOffer(false);
    expect(controller.getSnapshot().pendingAiOffer).toBeNull();
    expect(controller.getSnapshot().state.properties[3]?.ownerId).toBe(0);
    controller.dispose();
  });
});
