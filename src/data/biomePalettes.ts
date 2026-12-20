import { BiomeId } from '../types/game';

export interface BiomeUiPalette {
  border: string;
  glow: string;
  badgeBg: string;
  badgeText: string;
  accentText: string;
  gradientFrom: string;
  gradientTo: string;
  accentHex: string;
}

export const BIOME_UI_PALETTES: Record<BiomeId | 'auto', BiomeUiPalette> = {
  auto: {
    border: 'border-amber-400/80',
    glow: 'rgba(245, 158, 11, 0.28)',
    badgeBg: 'bg-amber-500/20',
    badgeText: 'text-amber-300',
    accentText: 'text-amber-400',
    gradientFrom: 'from-amber-400',
    gradientTo: 'to-amber-600',
    accentHex: '#F59E0B',
  },
  asphalt: {
    border: 'border-slate-400/80',
    glow: 'rgba(148, 163, 184, 0.26)',
    badgeBg: 'bg-slate-500/20',
    badgeText: 'text-slate-200',
    accentText: 'text-slate-300',
    gradientFrom: 'from-slate-300',
    gradientTo: 'to-slate-600',
    accentHex: '#94A3B8',
  },
  desert: {
    border: 'border-amber-500/90',
    glow: 'rgba(217, 119, 6, 0.32)',
    badgeBg: 'bg-amber-600/20',
    badgeText: 'text-amber-300',
    accentText: 'text-amber-400',
    gradientFrom: 'from-amber-400',
    gradientTo: 'to-orange-600',
    accentHex: '#D97706',
  },
  highway: {
    border: 'border-orange-400/90',
    glow: 'rgba(249, 115, 22, 0.3)',
    badgeBg: 'bg-orange-500/20',
    badgeText: 'text-orange-200',
    accentText: 'text-orange-300',
    gradientFrom: 'from-orange-400',
    gradientTo: 'to-amber-700',
    accentHex: '#F97316',
  },
  forest: {
    border: 'border-emerald-400/90',
    glow: 'rgba(52, 211, 153, 0.3)',
    badgeBg: 'bg-emerald-500/20',
    badgeText: 'text-emerald-200',
    accentText: 'text-emerald-300',
    gradientFrom: 'from-emerald-400',
    gradientTo: 'to-green-700',
    accentHex: '#34D399',
  },
  foundry: {
    border: 'border-red-500/90',
    glow: 'rgba(239, 68, 68, 0.34)',
    badgeBg: 'bg-red-500/20',
    badgeText: 'text-red-200',
    accentText: 'text-red-400',
    gradientFrom: 'from-orange-400',
    gradientTo: 'to-red-600',
    accentHex: '#EF4444',
  },
  citadel: {
    border: 'border-sky-400/90',
    glow: 'rgba(56, 189, 248, 0.32)',
    badgeBg: 'bg-sky-500/20',
    badgeText: 'text-sky-200',
    accentText: 'text-sky-300',
    gradientFrom: 'from-sky-400',
    gradientTo: 'to-indigo-600',
    accentHex: '#38BDF8',
  },
  coast: {
    border: 'border-cyan-400/90',
    glow: 'rgba(34, 211, 238, 0.3)',
    badgeBg: 'bg-cyan-500/20',
    badgeText: 'text-cyan-200',
    accentText: 'text-cyan-300',
    gradientFrom: 'from-cyan-400',
    gradientTo: 'to-teal-600',
    accentHex: '#22D3EE',
  },
  glacier: {
    border: 'border-sky-300/90',
    glow: 'rgba(125, 211, 252, 0.32)',
    badgeBg: 'bg-sky-400/20',
    badgeText: 'text-sky-100',
    accentText: 'text-sky-200',
    gradientFrom: 'from-sky-200',
    gradientTo: 'to-cyan-600',
    accentHex: '#7DD3FC',
  },
  volcano: {
    border: 'border-orange-500/90',
    glow: 'rgba(249, 115, 22, 0.36)',
    badgeBg: 'bg-orange-600/20',
    badgeText: 'text-orange-200',
    accentText: 'text-orange-400',
    gradientFrom: 'from-amber-400',
    gradientTo: 'to-red-700',
    accentHex: '#F97316',
  },
};
