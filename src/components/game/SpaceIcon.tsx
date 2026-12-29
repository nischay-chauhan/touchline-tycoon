import {
  FlaskConical,
  Flag,
  Gift,
  GraduationCap,
  HandCoins,
  Landmark,
  Megaphone,
  MonitorPlay,
  OctagonX,
  Plane,
  Radio,
  Scale,
  Sparkles,
  Tv,
  type LucideIcon,
} from 'lucide-react';
import type { SpaceDef } from '../../game/types';

const MEDIA_ICONS: Record<number, LucideIcon> = {
  5: Tv,
  15: MonitorPlay,
  25: Radio,
  35: Megaphone,
};

const FACILITY_ICONS: Record<number, LucideIcon> = {
  12: FlaskConical,
  28: GraduationCap,
};

export function iconForSpace(space: SpaceDef): LucideIcon {
  switch (space.type) {
    case 'go':
      return Flag;
    case 'jail':
      return Scale;
    case 'free':
      return Plane;
    case 'go-to-jail':
      return OctagonX;
    case 'chance':
      return Sparkles;
    case 'chest':
      return Gift;
    case 'tax':
      return space.id === 4 ? Landmark : HandCoins;
    case 'media':
      return MEDIA_ICONS[space.id] ?? Tv;
    case 'facility':
      return FACILITY_ICONS[space.id] ?? FlaskConical;
    default:
      return Flag;
  }
}

export function hintForSpace(space: SpaceDef): string {
  switch (space.type) {
    case 'go':
      return 'Collect £2M';
    case 'jail':
      return 'Fine £500k';
    case 'free':
      return 'Rest week';
    case 'go-to-jail':
      return 'To VAR Room';
    case 'chance':
      return 'Draw a card';
    case 'chest':
      return 'Draw a card';
    case 'tax': {
      const amount = space.taxAmount ?? 0;
      return `Pay ${amount >= 1000 ? `£${amount / 1000}M` : `£${amount}k`}`;
    }
    default:
      return '';
  }
}
