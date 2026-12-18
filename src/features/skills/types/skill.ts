export type SkillCategorySlug =
  | 'video'
  | 'design'
  | 'coding'
  | 'marketing'
  | 'audio'
  | 'learning';

export type SkillCategoryStatus = 'active' | 'coming_soon';

export type SkillAspectRatio = '16:9' | '9:16' | '4:5' | '1:1' | 'multi';

export type SkillDifficulty = 'beginner' | 'intermediate' | 'advanced';

export type SkillAccentTone =
  | 'orange'
  | 'navy'
  | 'blue'
  | 'emerald'
  | 'purple'
  | 'rose';

export type SkillCategoryIconName =
  | 'film'
  | 'palette'
  | 'code'
  | 'megaphone'
  | 'headphones'
  | 'book';

export interface SkillCategory {
  slug: SkillCategorySlug;
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  iconName: SkillCategoryIconName;
  accent: SkillAccentTone;
  status: SkillCategoryStatus;
  path: string;
  subtopics: string[];
  featuredTools: string[];
}

export interface SkillWorkflowStep {
  step: number;
  title: string;
  detail: string;
}

export interface SkillResourceLink {
  label: string;
  url: string;
  kind: 'docs' | 'repo' | 'download' | 'demo';
}

export interface SkillDownloadPackage {
  label: string;
  url: string;
  fileName: string;
  sizeLabel: string;
  fileCount?: number;
  includes: string[];
}

export interface SkillVideoDemo {
  title: string;
  caption?: string;
  videoUrl: string;
  posterUrl: string;
  aspectRatio: Exclude<SkillAspectRatio, 'multi'>;
  width: number;
  height: number;
  durationLabel: string;
  specsLabel: string;
}

export interface SkillPromptExample {
  label: string;
  prompt: string;
}

export interface SkillInstallStep {
  step: number;
  title: string;
  detail: string;
  code?: string;
}

export interface SkillItem {
  id: string;
  slug: string;
  category: SkillCategorySlug;
  title: string;
  shortName: string;
  summary: string;
  description: string;
  subtopic: string;
  badge?: string;
  isTemplate?: boolean;
  difficulty: SkillDifficulty;
  aspectRatios?: SkillAspectRatio[];
  compatibleTools: string[];
  triggers: string[];
  tags: string[];
  highlights: string[];
  workflowSteps: SkillWorkflowStep[];
  installCommand?: string;
  installSteps?: SkillInstallStep[];
  promptExamples?: SkillPromptExample[];
  downloadPackage?: SkillDownloadPackage;
  videoDemo?: SkillVideoDemo;
  skillMarkdown: string;
  resources?: SkillResourceLink[];
  updatedAt: string;
  version?: string;
  order: number;
}

export interface SkillFilterCriteria {
  query?: string;
  subtopic?: string;
  aspectRatio?: SkillAspectRatio | 'all';
}

export interface SkillCatalogStats {
  totalCategories: number;
  activeCategories: number;
  totalSkills: number;
  publishedSkills: number;
  templateSkills: number;
}
