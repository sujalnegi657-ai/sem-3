import {
  UtensilsCrossed,
  Plane,
  ShoppingBag,
  GraduationCap,
  HeartPulse,
  Clapperboard,
  Home,
  User,
  Receipt,
  MoreHorizontal,
  Coffee,
  Car,
  Smartphone,
  Wifi,
  Gift,
  Music,
  Dumbbell,
  BookOpen,
  Briefcase,
  Tag,
} from 'lucide-react';

const ICON_MAP = {
  UtensilsCrossed,
  Plane,
  ShoppingBag,
  GraduationCap,
  HeartPulse,
  Clapperboard,
  Home,
  User,
  Receipt,
  MoreHorizontal,
  Coffee,
  Car,
  Smartphone,
  Wifi,
  Gift,
  Music,
  Dumbbell,
  BookOpen,
  Briefcase,
  Tag,
};

export default function CategoryIcon({ name, color = '#6D28D9', size = 'md' }) {
  const Icon = ICON_MAP[name] || Tag;
  const dims = size === 'sm' ? 'h-8 w-8 rounded-lg' : size === 'lg' ? 'h-12 w-12 rounded-2xl' : 'h-10 w-10 rounded-xl';
  const iconDims = size === 'sm' ? 'h-4 w-4' : size === 'lg' ? 'h-6 w-6' : 'h-5 w-5';

  return (
    <div
      className={`flex shrink-0 items-center justify-center ${dims}`}
      style={{ backgroundColor: `${color}1A`, color }}
    >
      <Icon className={iconDims} />
    </div>
  );
}
