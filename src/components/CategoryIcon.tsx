import {
  Home,
  Briefcase,
  HeartPulse,
  Sparkles,
  GraduationCap,
  Camera,
  Laptop,
  Scale,
  Wrench,
  Car,
  Shirt,
  Scissors,
  PawPrint,
  Truck,
  Building2,
} from 'lucide-react';

const ICON_MAP = {
  Home,
  Briefcase,
  HeartPulse,
  Sparkles,
  GraduationCap,
  Camera,
  Laptop,
  Scale,
  Car,
  Shirt,
  Scissors,
  PawPrint,
  Truck,
  Building2,
  Wrench,
} as const;

export function CategoryIcon({
  name,
  className = 'w-5 h-5',
}: {
  name: string;
  className?: string;
}) {
  const Icon = ICON_MAP[name as keyof typeof ICON_MAP] || Wrench;
  return <Icon className={className} />;
}
