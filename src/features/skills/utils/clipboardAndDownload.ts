/**
 * Clipboard & Markdown download utilities cho Skill Hub.
 * Tách biệt side effects khỏi pure data logic theo chuẩn VIBE Coding Rules.
 */

export const skillHubLogger = {
  info(event: string, meta?: Record<string, unknown>) {
    if (import.meta.env.DEV) {
      console.info(`🔧 [SkillHub] ${event}`, meta ?? {});
    }
  },
  warn(event: string, meta?: Record<string, unknown>) {
    console.warn(`⚠️ [SkillHub] ${event}`, meta ?? {});
  },
  error(event: string, error: unknown, meta?: Record<string, unknown>) {
    console.error(`❌ [SkillHub] ${event}`, { error, ...meta });
  }
};

function legacyCopyText(text: string): boolean {
  if (typeof document === 'undefined') return false;
  const previousFocus = document.activeElement as HTMLElement | null;
  const field = document.createElement('textarea');
  field.value = text;
  field.setAttribute('readonly', '');
  field.style.cssText = 'position:fixed;inset-block-start:0;opacity:0;pointer-events:none';
  document.body.append(field);
  field.select();

  try {
    return document.execCommand('copy');
  } catch (err) {
    skillHubLogger.warn('Legacy clipboard copy failed', { err });
    return false;
  } finally {
    field.remove();
    previousFocus?.focus({ preventScroll: true });
  }
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  const trimmed = text.trim();
  if (!trimmed) return false;

  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(trimmed);
      return true;
    }
  } catch (err) {
    skillHubLogger.warn('Async Clipboard writeText failed, trying fallback', { err });
  }

  const fallbackOk = legacyCopyText(trimmed);
  if (!fallbackOk) {
    skillHubLogger.error('All clipboard copy methods failed', new Error('CLIPBOARD_UNAVAILABLE'));
  }
  return fallbackOk;
}

export function sanitizeSkillFileSlug(slug: string): string {
  const cleaned = slug
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'keyt-skill';
}

export function downloadSkillMarkdown(slug: string, markdownContent: string): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  try {
    const filename = `${sanitizeSkillFileSlug(slug)}-SKILL.md`;
    const blob = new Blob([markdownContent], { type: 'text/markdown;charset=utf-8' });
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    return true;
  } catch (error) {
    skillHubLogger.error('Failed to download SKILL.md', error, { slug });
    return false;
  }
}
