import { Feather, Sparkles } from 'lucide-react';
import { CUSTOM_ROLE_COLORS } from '../data/defaultMissions';
import { CustomRoleColor } from '../types/game';

interface CustomRoleEmblemProps {
  name: string;
  color?: CustomRoleColor;
  size?: 'sm' | 'md' | 'lg';
}

export function CustomRoleEmblem({ name, color = 'sky', size = 'lg' }: CustomRoleEmblemProps) {
  const palette = CUSTOM_ROLE_COLORS[color];
  const isAngel = name.toLowerCase().includes('anjo');
  const Icon = isAngel ? Feather : Sparkles;

  const boxClass =
    size === 'sm'
      ? 'h-11 w-11 rounded-xl'
      : size === 'md'
        ? 'h-24 w-24 rounded-3xl'
        : 'h-28 w-28 rounded-2xl';
  const iconClass = size === 'sm' ? 'h-5 w-5' : size === 'md' ? 'h-11 w-11' : 'h-13 w-13';

  return (
    <div
      className={`flex items-center justify-center border ${palette.accentBorder} bg-gradient-to-br ${palette.iconBg} shadow-xl shrink-0 ${boxClass}`}
    >
      <Icon className={iconClass} />
    </div>
  );
}
