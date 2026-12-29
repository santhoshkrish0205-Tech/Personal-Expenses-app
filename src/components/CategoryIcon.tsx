import {
  Book,
  Briefcase,
  Clapperboard,
  Coffee,
  Car,
  HeartPulse,
  Home,
  Plane,
  Receipt,
  ShoppingBag,
  ShoppingBasket,
  Smartphone,
  Sparkles,
  Tag,
  Utensils,
  Wallet,
} from 'lucide-react';
import type { CategoryIconKey } from '../types';

export const CATEGORY_ICON_KEYS: CategoryIconKey[] = [
  'utensils',
  'car',
  'shopping-basket',
  'receipt',
  'shopping-bag',
  'heart-pulse',
  'clapperboard',
  'coffee',
  'home',
  'plane',
  'book',
  'smartphone',
  'briefcase',
  'wallet',
  'sparkles',
  'tag',
];

const ICON_MAP: Record<CategoryIconKey, typeof Tag> = {
  utensils: Utensils,
  car: Car,
  'shopping-basket': ShoppingBasket,
  receipt: Receipt,
  'shopping-bag': ShoppingBag,
  'heart-pulse': HeartPulse,
  clapperboard: Clapperboard,
  wallet: Wallet,
  coffee: Coffee,
  home: Home,
  briefcase: Briefcase,
  sparkles: Sparkles,
  plane: Plane,
  book: Book,
  smartphone: Smartphone,
  tag: Tag,
};

interface CategoryIconProps {
  name: CategoryIconKey;
  className?: string;
}

export function CategoryIcon({ name, className = 'w-4 h-4' }: CategoryIconProps) {
  const Icon = ICON_MAP[name] ?? Tag;
  return <Icon className={className} strokeWidth={1.9} aria-hidden="true" />;
}
