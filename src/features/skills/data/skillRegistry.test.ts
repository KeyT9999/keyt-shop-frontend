import { describe, expect, it } from 'vitest';
import {
  filterSkills,
  getAllSkillCategories,
  getSkillBySlug,
  getSkillCatalogStats,
  getSkillCategoryBySlug,
  getSkillsByCategory,
  hasOnlyTemplateSkills
} from './skillRegistry';
import type { SkillItem } from '../types/skill';
import { sanitizeSkillFileSlug } from '../utils/clipboardAndDownload';

function makeFixtureSkill(overrides: Partial<SkillItem>): SkillItem {
  return {
    id: 'fixture-1',
    slug: 'fixture-skill',
    category: 'video',
    title: 'Fixture Video Skill',
    shortName: 'fixture-skill',
    summary: 'Fixture summary',
    description: 'Fixture description',
    subtopic: 'YouTube 16:9',
    difficulty: 'intermediate',
    aspectRatios: ['16:9', '4:5'],
    compatibleTools: ['FFmpeg', 'Remotion'],
    triggers: ['/fixture'],
    tags: ['YouTube', '16:9'],
    highlights: ['Highlight 1'],
    workflowSteps: [{ step: 1, title: 'Step 1', detail: 'Detail 1' }],
    skillMarkdown: '# Fixture',
    updatedAt: '2026-12-18',
    order: 1,
    ...overrides
  };
}

describe('skillRegistry', () => {
  it('registers video as an active primary category among multiple domains', () => {
    const categories = getAllSkillCategories();
    expect(categories.length).toBeGreaterThanOrEqual(4);

    const videoCategory = getSkillCategoryBySlug('video');
    expect(videoCategory).toBeDefined();
    expect(videoCategory?.status).toBe('active');
    expect(videoCategory?.path).toBe('/skill/video');
  });

  it('publishes diorama-25d-story with ZIP download package and 9:16 video demo', () => {
    const videoSkills = getSkillsByCategory('video');
    expect(videoSkills.length).toBeGreaterThan(0);
    expect(hasOnlyTemplateSkills(videoSkills)).toBe(false);

    const diorama = getSkillBySlug('video', 'diorama-25d-story');
    expect(diorama).toBeDefined();
    expect(diorama?.isTemplate).toBeFalsy();
    expect(diorama?.aspectRatios).toContain('9:16');
    expect(diorama?.downloadPackage?.url).toBe(
      '/downloads/skills/video/diorama-25d-story-skill-v2.zip'
    );
    expect(diorama?.videoDemo?.videoUrl).toBe(
      '/downloads/skills/video/diorama-25d-story-demo.mp4'
    );
    expect(diorama?.videoDemo?.posterUrl).toBe(
      '/downloads/skills/video/diorama-25d-story-poster.webp'
    );
    expect(diorama?.promptExamples?.length).toBeGreaterThanOrEqual(1);
  });

  it('resolves category slugs case-insensitively and returns undefined for unknown slugs', () => {
    expect(getSkillCategoryBySlug(' VIDEO ')?.slug).toBe('video');
    expect(getSkillCategoryBySlug('non-existent')).toBeUndefined();
    expect(getSkillCategoryBySlug('')).toBeUndefined();
  });

  it('filters skills by search query, subtopic, and aspect ratio', () => {
    const realVideoSkills = getSkillsByCategory('video');
    const foundDiorama = filterSkills(realVideoSkills, {
      query: 'Three.js',
      subtopic: 'Short / Reels 9:16',
      aspectRatio: '9:16'
    });
    expect(foundDiorama.some((skill) => skill.slug === 'diorama-25d-story')).toBe(true);

    const syntheticSkills = [
      ...realVideoSkills,
      makeFixtureSkill({ id: 'yt-1', slug: 'yt-1', subtopic: 'YouTube 16:9', aspectRatios: ['16:9', '4:5'] })
    ];

    const bySubtopic = filterSkills(syntheticSkills, { subtopic: 'YouTube 16:9' });
    expect(bySubtopic.map((s) => s.id)).toEqual(['yt-1']);

    const byRatio = filterSkills(syntheticSkills, { aspectRatio: '4:5' });
    expect(byRatio.map((s) => s.id)).toEqual(['yt-1']);

    const noMatch = filterSkills(syntheticSkills, { query: 'khong-ton-tai-xyz-999' });
    expect(noMatch).toEqual([]);
  });

  it('reports catalog stats accurately and sanitizes markdown download filenames', () => {
    const stats = getSkillCatalogStats();
    expect(stats.activeCategories).toBeGreaterThanOrEqual(1);
    expect(stats.publishedSkills).toBeGreaterThanOrEqual(1);
    expect(stats.totalSkills).toBe(stats.publishedSkills + stats.templateSkills);

    expect(sanitizeSkillFileSlug('  Video Edit / 9:16!  ')).toBe('video-edit-9-16');
    expect(sanitizeSkillFileSlug('   ')).toBe('keyt-skill');
  });
});
