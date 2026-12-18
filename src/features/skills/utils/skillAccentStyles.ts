import type { SkillAccentTone } from '../types/skill';

export interface SkillAccentStyle {
  iconBg: string;
  iconText: string;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
  hoverBorder: string;
}

const ACCENT_STYLES: Record<SkillAccentTone, SkillAccentStyle> = {
  orange: {
    iconBg: 'bg-orange-50',
    iconText: 'text-[#F05A28]',
    badgeBg: 'bg-orange-50',
    badgeText: 'text-[#C2410C]',
    badgeBorder: 'border-orange-200',
    hoverBorder: 'hover:border-[#F05A28]/60'
  },
  purple: {
    iconBg: 'bg-purple-50',
    iconText: 'text-purple-700',
    badgeBg: 'bg-purple-50',
    badgeText: 'text-purple-800',
    badgeBorder: 'border-purple-200',
    hoverBorder: 'hover:border-purple-400/70'
  },
  blue: {
    iconBg: 'bg-blue-50',
    iconText: 'text-blue-700',
    badgeBg: 'bg-blue-50',
    badgeText: 'text-blue-800',
    badgeBorder: 'border-blue-200',
    hoverBorder: 'hover:border-blue-400/70'
  },
  rose: {
    iconBg: 'bg-rose-50',
    iconText: 'text-rose-700',
    badgeBg: 'bg-rose-50',
    badgeText: 'text-rose-800',
    badgeBorder: 'border-rose-200',
    hoverBorder: 'hover:border-rose-400/70'
  },
  emerald: {
    iconBg: 'bg-emerald-50',
    iconText: 'text-emerald-700',
    badgeBg: 'bg-emerald-50',
    badgeText: 'text-emerald-800',
    badgeBorder: 'border-emerald-200',
    hoverBorder: 'hover:border-emerald-400/70'
  },
  navy: {
    iconBg: 'bg-slate-100',
    iconText: 'text-[#1E293B]',
    badgeBg: 'bg-slate-100',
    badgeText: 'text-[#1E293B]',
    badgeBorder: 'border-slate-300',
    hoverBorder: 'hover:border-slate-400'
  }
};

export function getSkillAccentStyle(accent: SkillAccentTone): SkillAccentStyle {
  return ACCENT_STYLES[accent] ?? ACCENT_STYLES.orange;
}
