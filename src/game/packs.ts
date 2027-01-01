import type { PackTier } from './types';

export interface PackTierDef {
  tier: PackTier;
  name: string;
  tagline: string;
  cost: number;
  acceptsToken: boolean;
  oddsSummary: string;
}

export const PACK_TIERS: readonly PackTierDef[] = [
  {
    tier: 'bronze',
    name: 'Matchday Starter Pack',
    tagline: 'Redeem a Kick-Off Pack Token free or buy for £600k',
    cost: 600,
    acceptsToken: true,
    oddsSummary: 'Free-agent star (85–88 OVR), VAR immunity card, or £450k–£1.1M cash',
  },
  {
    tier: 'silver',
    name: 'European Silver Pack',
    tagline: 'Higher star draft odds, free stadium stand, or £1.5M–£2.1M payout',
    cost: 1200,
    acceptsToken: false,
    oddsSummary: 'Free-agent star (87–90 OVR), free stand upgrade, or big sponsor bonus',
  },
  {
    tier: 'gold',
    name: 'World Icon Walkout',
    tagline: 'Chasing 90+ superstars like Mbappé & Lamine Yamal or £2.6M+ jackpots',
    cost: 2000,
    acceptsToken: false,
    oddsSummary: 'High walkout chance for elite 90+ OVR icon or £2.6M–£3.2M windfall',
  },
] as const;

export const PACK_TIERS_BY_ID: Record<PackTier, PackTierDef> = {
  bronze: PACK_TIERS[0]!,
  silver: PACK_TIERS[1]!,
  gold: PACK_TIERS[2]!,
};
