import {
  BookOpen,
  Code2,
  Film,
  Headphones,
  Megaphone,
  Palette
} from 'lucide-react';
import type { SkillCategoryIconName } from '../types/skill';

interface SkillCategoryIconProps {
  iconName: SkillCategoryIconName;
  size?: number;
  className?: string;
}

export default function SkillCategoryIcon({
  iconName,
  size = 20,
  className = ''
}: SkillCategoryIconProps) {
  switch (iconName) {
    case 'film':
      return <Film size={size} className={className} aria-hidden="true" />;
    case 'palette':
      return <Palette size={size} className={className} aria-hidden="true" />;
    case 'code':
      return <Code2 size={size} className={className} aria-hidden="true" />;
    case 'megaphone':
      return <Megaphone size={size} className={className} aria-hidden="true" />;
    case 'headphones':
      return <Headphones size={size} className={className} aria-hidden="true" />;
    case 'book':
      return <BookOpen size={size} className={className} aria-hidden="true" />;
  }
}
