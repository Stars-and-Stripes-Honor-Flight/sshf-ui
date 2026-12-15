import { HandHeart } from '@phosphor-icons/react/dist/ssr/HandHeart';
import { PersonSimpleHike } from '@phosphor-icons/react/dist/ssr/PersonSimpleHike';
import { PersonSimpleWalk } from '@phosphor-icons/react/dist/ssr/PersonSimpleWalk';
import { Wheelchair } from '@phosphor-icons/react/dist/ssr/Wheelchair';
import { WheelchairMotion } from '@phosphor-icons/react/dist/ssr/WheelchairMotion';

export const MOBILITY_LEVELS = [
  { value: '', label: 'Not set', meaning: 'No level recorded yet', accent: 'neutral' },
  {
    value: '1',
    label: 'Walks unaided',
    meaning: 'Walks all day with no device or help',
    icon: PersonSimpleWalk,
    accent: 'success',
  },
  {
    value: '2',
    label: 'Cane or walker',
    meaning: "Walks with a cane, a walker or someone's arm",
    icon: PersonSimpleHike,
    accent: 'warning',
  },
  {
    value: '3',
    label: 'Wheelchair for distance',
    meaning: 'Walks short distances, uses a chair at airports and memorials',
    icon: WheelchairMotion,
    accent: 'warning',
  },
  {
    value: '3.5',
    label: 'Needs transfer help',
    meaning: 'In a chair most of the day, needs help getting in and out of seats',
    icon: Wheelchair,
    accent: 'error',
  },
  {
    value: '4',
    label: 'Full assistance',
    meaning: 'Wheelchair full time or major medical needs, one-on-one care',
    icon: HandHeart,
    accent: 'error',
  },
];

export function getMobilityLevelColor(level) {
  const option = MOBILITY_LEVELS.find((item) => item.value === String(level));
  return option?.accent === 'neutral' ? 'default' : option?.accent || 'default';
}
