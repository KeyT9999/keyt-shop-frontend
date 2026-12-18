import { SKILL_CATEGORIES } from './skillCategories';
import { VIDEO_SKILLS } from './videoSkills';
import type {
  SkillCatalogStats,
  SkillCategory,
  SkillCategorySlug,
  SkillFilterCriteria,
  SkillItem
} from '../types/skill';

const SKILLS_BY_CATEGORY: Record<SkillCategorySlug, SkillItem[]> = {
  video: VIDEO_SKILLS,
  design: [],
  coding: [],
  marketing: [],
  audio: [],
  learning: []
};

export function getAllSkillCategories(): SkillCategory[] {
  return SKILL_CATEGORIES;
}

export function getSkillCategoryBySlug(slug?: string): SkillCategory | undefined {
  if (!slug) return undefined;
  const normalized = slug.trim().toLowerCase();
  return SKILL_CATEGORIES.find((category) => category.slug === normalized);
}

export function getSkillsByCategory(categorySlug: SkillCategorySlug): SkillItem[] {
  const list = SKILLS_BY_CATEGORY[categorySlug] ?? [];
  return [...list].sort((a, b) => a.order - b.order);
}

export function getAllSkills(): SkillItem[] {
  return Object.values(SKILLS_BY_CATEGORY)
    .flat()
    .sort((a, b) => a.order - b.order);
}

export function getSkillBySlug(
  categorySlug: SkillCategorySlug,
  skillSlug?: string
): SkillItem | undefined {
  if (!skillSlug) return undefined;
  const normalized = skillSlug.trim().toLowerCase();
  return getSkillsByCategory(categorySlug).find(
    (skill) => skill.slug.toLowerCase() === normalized
  );
}

export function hasOnlyTemplateSkills(skills: SkillItem[]): boolean {
  return skills.length > 0 && skills.every((skill) => skill.isTemplate === true);
}

export function filterSkills(
  skills: SkillItem[],
  criteria: SkillFilterCriteria
): SkillItem[] {
  const normalizedQuery = (criteria.query ?? '').trim().toLowerCase();
  const activeSubtopic = criteria.subtopic?.trim();
  const activeAspectRatio = criteria.aspectRatio ?? 'all';

  return skills.filter((skill) => {
    if (
      activeSubtopic &&
      activeSubtopic !== 'Tất cả' &&
      skill.subtopic !== activeSubtopic
    ) {
      return false;
    }

    if (activeAspectRatio !== 'all') {
      const ratios = skill.aspectRatios ?? [];
      if (!ratios.includes(activeAspectRatio) && !ratios.includes('multi')) {
        return false;
      }
    }

    if (!normalizedQuery) return true;

    const searchableText = [
      skill.title,
      skill.shortName,
      skill.summary,
      skill.description,
      skill.subtopic,
      ...skill.tags,
      ...skill.triggers,
      ...skill.compatibleTools
    ]
      .join(' ')
      .toLowerCase();

    return searchableText.includes(normalizedQuery);
  });
}

export function getSkillCatalogStats(): SkillCatalogStats {
  const allSkills = getAllSkills();
  const templateSkills = allSkills.filter((skill) => skill.isTemplate).length;
  return {
    totalCategories: SKILL_CATEGORIES.length,
    activeCategories: SKILL_CATEGORIES.filter((cat) => cat.status === 'active').length,
    totalSkills: allSkills.length,
    publishedSkills: allSkills.length - templateSkills,
    templateSkills
  };
}
