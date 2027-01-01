import { GROUP_SPACE_IDS, MAX_LEVEL, SPACES_BY_ID } from '../board';
import { formatMoney } from '../format';
import { PACK_TIERS_BY_ID } from '../packs';
import { MAX_SQUAD_SIZE, ROLE_PERK, type FootballerDef } from '../players';
import type { GameState, PackReward, PackTier, PlayerId } from '../types';
import {
  addLog,
  assert,
  assetPhaseReason,
  clone,
  freeAgentFootballers,
  ownedFootballers,
  ownedPropertyIds,
  playerOf,
  requireReason,
} from './helpers';

export function getOpenPackBlockReason(
  state: GameState,
  tier: PackTier,
  useToken = false,
  playerId: PlayerId = state.currentPlayer,
): string | null {
  const phaseReason = assetPhaseReason(state, playerId, false);
  if (phaseReason) return phaseReason;
  const def = PACK_TIERS_BY_ID[tier];
  const player = playerOf(state, playerId);
  if (useToken) {
    if (!def.acceptsToken) return 'Free Pack Tokens open Matchday Starter Packs only.';
    if (player.packTokens <= 0) return 'You have no free Matchday Pack Tokens right now.';
    return null;
  }
  if (player.cash < def.cost) {
    return `Not enough cash — you need ${formatMoney(def.cost)} for ${def.name}.`;
  }
  return null;
}

function pickFreeAgent(
  state: GameState,
  playerId: PlayerId,
  minRating: number,
  maxRating: number,
  roll: number,
): FootballerDef | null {
  if (ownedFootballers(state, playerId).length >= MAX_SQUAD_SIZE) return null;
  const pool = freeAgentFootballers(state).filter(
    (star) => star.rating >= minRating && star.rating <= maxRating,
  );
  const fallback = pool.length > 0 ? pool : freeAgentFootballers(state);
  if (fallback.length === 0) return null;
  const idx = Math.min(fallback.length - 1, Math.floor((roll * 13) % fallback.length));
  return fallback[idx] ?? null;
}

function findUpgradeCandidate(state: GameState, playerId: PlayerId): number | null {
  for (const id of ownedPropertyIds(state, playerId)) {
    const space = SPACES_BY_ID[id];
    const prop = state.properties[id];
    if (!space || space.type !== 'stadium' || !space.group || !prop) continue;
    if (prop.mortgaged || prop.level >= MAX_LEVEL) continue;
    const ids = GROUP_SPACE_IDS[space.group];
    if (!ids.every((gid) => state.properties[gid]?.ownerId === playerId && !state.properties[gid]?.mortgaged)) {
      continue;
    }
    const nextLevels = ids.map((gid) =>
      gid === id ? (state.properties[gid]?.level ?? 0) + 1 : (state.properties[gid]?.level ?? 0),
    );
    if (Math.max(...nextLevels) - Math.min(...nextLevels) <= 1) return id;
  }
  return null;
}

export function openClubPack(
  state: GameState,
  tier: PackTier,
  useToken = false,
  roll?: number,
): { state: GameState; reward: PackReward } {
  requireReason(getOpenPackBlockReason(state, tier, useToken));
  const draft = clone(state);
  const player = playerOf(draft, draft.currentPlayer);
  const def = PACK_TIERS_BY_ID[tier];
  const cost = useToken ? 0 : def.cost;

  if (useToken) {
    player.packTokens -= 1;
  } else {
    player.cash -= cost;
  }

  const r = roll !== undefined ? Math.min(0.9999, Math.max(0, roll)) : Math.random();
  let reward: PackReward;

  if (tier === 'gold') {
    const iconStar = r < 0.62 ? pickFreeAgent(draft, player.id, 90, 99, r) : null;
    if (iconStar) {
      draft.squadMarket[iconStar.id] = player.id;
      reward = {
        tier,
        usedFreeToken: useToken,
        cost,
        rarity: iconStar.rating >= 91 ? 'icon' : 'gold',
        kind: 'star',
        title: `${iconStar.name} (${iconStar.rating} OVR)`,
        subtitle: `Walkout signing from ${iconStar.clubHint} · ${ROLE_PERK[iconStar.role]}`,
        cashDelta: 0,
        footballer: iconStar,
      };
      addLog(draft, 'property', `${player.club} packed ${iconStar.name} in a World Icon Pack!`, player.id);
      return { state: draft, reward };
    }
    const upgradeId = r >= 0.62 && r < 0.8 ? findUpgradeCandidate(draft, player.id) : null;
    if (upgradeId !== null) {
      const prop = draft.properties[upgradeId];
      const space = SPACES_BY_ID[upgradeId];
      if (prop && space) {
        prop.level += 1;
        player.cash += 500;
        reward = {
          tier,
          usedFreeToken: useToken,
          cost,
          rarity: 'gold',
          kind: 'upgrade',
          title: `Free Stand + £500k`,
          subtitle: `${space.name} upgraded to tier ${prop.level} plus matchday bonus`,
          cashDelta: 500,
          upgradedSpaceName: space.name,
        };
        addLog(draft, 'build', `${player.club} packed a free upgrade at ${space.name} + £500k!`, player.id, 500);
        return { state: draft, reward };
      }
    }
    const cash = r >= 0.9 ? 3200 : 2600;
    player.cash += cash;
    reward = {
      tier,
      usedFreeToken: useToken,
      cost,
      rarity: 'gold',
      kind: 'cash',
      title: `${formatMoney(cash)} Mega Sponsor`,
      subtitle: 'Golden broadcast rights payout credited straight to club funds',
      cashDelta: cash,
    };
    addLog(draft, 'money-in', `${player.club} opened a World Icon Pack and landed ${formatMoney(cash)}!`, player.id, cash);
    return { state: draft, reward };
  }

  if (tier === 'silver') {
    const star = r < 0.52 ? pickFreeAgent(draft, player.id, 87, 90, r) : null;
    if (star) {
      draft.squadMarket[star.id] = player.id;
      reward = {
        tier,
        usedFreeToken: useToken,
        cost,
        rarity: star.rating >= 90 ? 'gold' : 'silver',
        kind: 'star',
        title: `${star.name} (${star.rating} OVR)`,
        subtitle: `Scouted from ${star.clubHint} · ${ROLE_PERK[star.role]}`,
        cashDelta: 0,
        footballer: star,
      };
      addLog(draft, 'property', `${player.club} packed ${star.name} in a European Silver Pack!`, player.id);
      return { state: draft, reward };
    }
    const upgradeId = r >= 0.52 && r < 0.76 ? findUpgradeCandidate(draft, player.id) : null;
    if (upgradeId !== null) {
      const prop = draft.properties[upgradeId];
      const space = SPACES_BY_ID[upgradeId];
      if (prop && space) {
        prop.level += 1;
        player.cash += 350;
        reward = {
          tier,
          usedFreeToken: useToken,
          cost,
          rarity: 'silver',
          kind: 'upgrade',
          title: `Stand Grant + £350k`,
          subtitle: `${space.name} expanded to tier ${prop.level} free of charge`,
          cashDelta: 350,
          upgradedSpaceName: space.name,
        };
        addLog(draft, 'build', `${player.club} unpacked a free expansion at ${space.name}!`, player.id, 350);
        return { state: draft, reward };
      }
    }
    const cash = r >= 0.88 ? 2000 : 1550;
    player.cash += cash;
    reward = {
      tier,
      usedFreeToken: useToken,
      cost,
      rarity: 'silver',
      kind: 'cash',
      title: `${formatMoney(cash)} Kit Deal`,
      subtitle: 'Fresh commercial sponsorship revenue hits your balance',
      cashDelta: cash,
    };
    addLog(draft, 'money-in', `${player.club} opened a European Silver Pack for ${formatMoney(cash)}.`, player.id, cash);
    return { state: draft, reward };
  }

  const starterStar = r < 0.34 ? pickFreeAgent(draft, player.id, 85, 89, r) : null;
  if (starterStar) {
    draft.squadMarket[starterStar.id] = player.id;
    reward = {
      tier,
      usedFreeToken: useToken,
      cost,
      rarity: starterStar.rating >= 88 ? 'silver' : 'bronze',
      kind: 'star',
      title: `${starterStar.name} (${starterStar.rating} OVR)`,
      subtitle: `Academy gem from ${starterStar.clubHint} · ${ROLE_PERK[starterStar.role]}`,
      cashDelta: 0,
      footballer: starterStar,
    };
    addLog(draft, 'property', `${player.club} packed ${starterStar.name} in a Starter Pack!`, player.id);
    return { state: draft, reward };
  }

  if (r >= 0.34 && r < 0.56) {
    player.heldCards.push('chance-getout');
    player.cash += 400;
    reward = {
      tier,
      usedFreeToken: useToken,
      cost,
      rarity: 'silver',
      kind: 'var-card',
      title: 'VAR Review + £400k',
      subtitle: 'Free VAR Room exit pass stored for an emergency + £400k cash',
      cashDelta: 400,
    };
    addLog(draft, 'card', `${player.club} packed a VAR Review pass + £400k bonus!`, player.id, 400);
    return { state: draft, reward };
  }

  const cash = r >= 0.84 ? 1050 : r >= 0.68 ? 800 : 550;
  player.cash += cash;
  reward = {
    tier,
    usedFreeToken: useToken,
    cost,
    rarity: cash >= 900 ? 'silver' : 'bronze',
    kind: 'cash',
    title: `${formatMoney(cash)} Gate Bonus`,
    subtitle: 'Packed away allocation boosts matchday coffers',
    cashDelta: cash,
  };
  assert(reward.cashDelta > 0, 'Pack cash bonus must be positive');
  addLog(draft, 'money-in', `${player.club} unpacked ${formatMoney(cash)} in matchday cash.`, player.id, cash);
  return { state: draft, reward };
}
