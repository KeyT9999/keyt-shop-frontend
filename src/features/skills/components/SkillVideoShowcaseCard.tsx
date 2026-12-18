import {
  ArrowUpRight,
  CheckCircle2,
  Download,
  Film,
  Package,
  PlayCircle,
  Sparkles,
  Terminal,
  Wrench
} from 'lucide-react';
import type { SkillItem } from '../types/skill';
import SkillCopyButton from './SkillCopyButton';

interface SkillVideoShowcaseCardProps {
  skill: SkillItem;
  onOpenDetail: (skill: SkillItem) => void;
}

export default function SkillVideoShowcaseCard({
  skill,
  onOpenDetail
}: SkillVideoShowcaseCardProps) {
  const demo = skill.videoDemo;
  const pkg = skill.downloadPackage;
  const primaryPrompt = skill.promptExamples?.[0];

  return (
    <article className="rounded-3xl bg-white border border-slate-200/90 shadow-[0_18px_46px_-18px_rgba(15,23,42,0.12)] overflow-hidden">
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Left Column: Live 9:16 Output Video Demo */}
        {demo && (
          <div className="lg:col-span-5 bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-slate-900 p-5 sm:p-7 flex flex-col items-center justify-center relative overflow-hidden">
            <div className="pointer-events-none absolute -top-20 -left-20 w-64 h-64 rounded-full bg-[#F05A28]/20 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 -right-16 w-64 h-64 rounded-full bg-amber-400/15 blur-3xl" />

            <div className="relative z-10 w-full max-w-[300px] sm:max-w-[320px]">
              <div className="flex items-center justify-between gap-2 mb-3 text-xs">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 border border-white/15 text-orange-300 font-extrabold">
                  <PlayCircle size={13} aria-hidden="true" />
                  <span>Output thực tế</span>
                </span>
                <span className="font-mono font-bold text-slate-300">
                  {demo.aspectRatio} • {demo.durationLabel}
                </span>
              </div>

              {/* Sleek 9:16 Phone-Ratio Video Frame (Above-the-fold: omit loading="lazy") */}
              <div className="rounded-[24px] p-2 bg-slate-950/90 border border-white/15 shadow-2xl">
                <video
                  controls
                  playsInline
                  preload="metadata"
                  width={demo.width}
                  height={demo.height}
                  poster={demo.posterUrl}
                  aria-label={demo.title}
                  className="w-full h-auto aspect-[9/16] rounded-[18px] bg-black object-cover block"
                >
                  <source src={demo.videoUrl} type="video/mp4" />
                  Trình duyệt của bạn không hỗ trợ phát video HTML5.
                </video>
              </div>

              <div className="mt-3 text-center">
                <div className="text-xs font-extrabold text-white">
                  {demo.title}
                </div>
                <div className="text-[11px] font-medium text-slate-300 mt-0.5">
                  {demo.specsLabel}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Right Column: Full Skill Brief, ZIP Download & Starter Prompt */}
        <div
          className={`${
            demo ? 'lg:col-span-7' : 'lg:col-span-12'
          } p-5 sm:p-7 lg:p-8 flex flex-col justify-between gap-6`}
        >
          <div className="space-y-5">
            {/* Badges Header */}
            <header className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-50 text-[#C2410C] border border-orange-200 text-xs font-extrabold">
                  <Film size={13} aria-hidden="true" />
                  {skill.subtopic}
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-900 text-white font-mono text-xs font-bold">
                  <Terminal size={12} aria-hidden="true" />
                  {skill.shortName}
                </span>
                {skill.version && (
                  <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-extrabold">
                    {skill.version}
                  </span>
                )}
              </div>

              {skill.badge && (
                <span className="px-3 py-1 rounded-full bg-[#F05A28] text-white text-[11px] font-black uppercase tracking-wider">
                  {skill.badge}
                </span>
              )}
            </header>

            {/* Title & Description */}
            <div>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight leading-tight">
                {skill.title}
              </h2>
              <p className="mt-2.5 text-sm sm:text-base text-slate-600 leading-relaxed">
                {skill.description}
              </p>
            </div>

            {/* Primary Action Bar */}
            <div className="flex flex-wrap items-center gap-2.5">
              {pkg && (
                <a
                  href={pkg.url}
                  download={pkg.fileName}
                  className="inline-flex items-center gap-2 min-h-11 px-5 py-2.5 rounded-xl bg-[#F05A28] hover:bg-[#EA580C] text-white text-sm font-extrabold shadow-[0_10px_24px_-8px_rgba(240,90,40,0.5)] transition-colors duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E293B]"
                >
                  <Download size={16} aria-hidden="true" />
                  <span>
                    {pkg.label} ({pkg.sizeLabel})
                  </span>
                </a>
              )}

              <button
                type="button"
                onClick={() => onOpenDetail(skill)}
                className="inline-flex items-center gap-1.5 min-h-11 px-4 py-2.5 rounded-xl bg-[#1E293B] hover:bg-[#0F172A] text-white text-sm font-extrabold transition-colors duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F05A28]"
              >
                <span>Hướng dẫn cài &amp; SKILL.md</span>
                <ArrowUpRight size={16} aria-hidden="true" />
              </button>

              <SkillCopyButton
                text={skill.skillMarkdown}
                label="Copy SKILL.md"
                copiedLabel="Đã copy SKILL.md"
                variant="secondary"
                size="md"
              />
            </div>

            {/* Package Contents Box */}
            {pkg && pkg.includes.length > 0 && (
              <div className="rounded-2xl bg-slate-50 border border-slate-200/90 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                  <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-800">
                    <Package size={14} className="text-[#F05A28]" aria-hidden="true" />
                    <span>Đóng gói sẵn trong {pkg.fileName}</span>
                  </div>
                  {pkg.fileCount && (
                    <span className="text-[11px] font-bold text-slate-600">
                      {pkg.fileCount} tệp • {pkg.sizeLabel} • Chạy độc lập 100%
                    </span>
                  )}
                </div>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {pkg.includes.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2 text-xs sm:text-[13px] text-slate-700 leading-snug"
                    >
                      <CheckCircle2
                        size={14}
                        className="text-emerald-600 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Quick Copyable Starter Prompt */}
            {primaryPrompt && (
              <div className="rounded-2xl bg-orange-50/70 border border-orange-200/80 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#C2410C]">
                    <Sparkles size={13} aria-hidden="true" />
                    <span>Prompt mẫu cho người mới ({primaryPrompt.label})</span>
                  </span>
                  <SkillCopyButton
                    text={primaryPrompt.prompt}
                    label="Copy prompt"
                    copiedLabel="Đã copy prompt"
                    variant="secondary"
                  />
                </div>
                <p className="text-xs sm:text-sm text-slate-800 italic leading-relaxed">
                  &ldquo;{primaryPrompt.prompt}&rdquo;
                </p>
              </div>
            )}
          </div>

          {/* Footer: Compatible Tools & Aspect Ratios */}
          <footer className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <Wrench size={13} className="text-slate-500 shrink-0" aria-hidden="true" />
              {skill.compatibleTools.map((tool) => (
                <span
                  key={tool}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200/80 text-slate-700 text-xs font-bold"
                >
                  {tool}
                </span>
              ))}
            </div>

            {skill.aspectRatios && skill.aspectRatios.length > 0 && (
              <div className="flex items-center gap-1.5">
                {skill.aspectRatios.map((ratio) => (
                  <span
                    key={ratio}
                    className="px-2.5 py-1 rounded-lg bg-slate-900 text-white font-mono text-xs font-bold"
                  >
                    {ratio}
                  </span>
                ))}
              </div>
            )}
          </footer>
        </div>
      </div>
    </article>
  );
}
