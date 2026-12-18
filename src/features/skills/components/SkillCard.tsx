import {
  ArrowUpRight,
  CheckCircle2,
  Download,
  Film,
  Play,
  Terminal,
  Wrench
} from 'lucide-react';
import type { SkillDifficulty, SkillItem } from '../types/skill';
import SkillCopyButton from './SkillCopyButton';

interface SkillCardProps {
  skill: SkillItem;
  onOpenDetail: (skill: SkillItem) => void;
}

const DIFFICULTY_META: Record<
  SkillDifficulty,
  { label: string; className: string }
> = {
  beginner: {
    label: 'Cơ bản',
    className: 'bg-emerald-50 text-emerald-800 border-emerald-200'
  },
  intermediate: {
    label: 'Trung cấp',
    className: 'bg-blue-50 text-blue-800 border-blue-200'
  },
  advanced: {
    label: 'Chuyên sâu',
    className: 'bg-slate-100 text-slate-800 border-slate-300'
  }
};

export default function SkillCard({ skill, onOpenDetail }: SkillCardProps) {
  const difficulty = DIFFICULTY_META[skill.difficulty];
  const demo = skill.videoDemo;
  const pkg = skill.downloadPackage;

  return (
    <article
      className="skill-card-surface group flex flex-col justify-between rounded-2xl bg-white border border-slate-200/90 overflow-hidden shadow-[0_10px_28px_-14px_rgba(15,23,42,0.08)] hover:shadow-[0_16px_36px_-14px_rgba(15,23,42,0.14)] hover:border-[#F05A28]/50 transition-all duration-200"
    >
      <div>
        {/* Optional Video Output Preview Banner */}
        {demo && (
          <button
            type="button"
            onClick={() => onOpenDetail(skill)}
            aria-label={`Xem video output mẫu của ${skill.title}`}
            className="relative w-full h-52 bg-slate-900 overflow-hidden block cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F05A28]"
          >
            <img
              src={demo.posterUrl}
              alt={demo.title}
              loading="lazy"
              className="w-full h-full object-cover object-center opacity-90 group-hover:scale-105 transition-transform duration-300"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-900/20 to-transparent" />
            <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-950/75 backdrop-blur-xs text-white text-[11px] font-extrabold border border-white/15">
              <Play size={11} className="fill-[#F05A28] text-[#F05A28]" aria-hidden="true" />
              <span>Xem Demo • {demo.durationLabel}</span>
            </span>
            <span className="absolute bottom-3 left-3 right-3 text-left text-xs font-bold text-white/95 line-clamp-1">
              {demo.title}
            </span>
          </button>
        )}

        <div className="p-5 sm:p-6">
          {/* Card Header: Badges & Ratios */}
          <header className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-orange-50 text-[#C2410C] border border-orange-200 text-[11px] font-extrabold">
                <Film size={12} aria-hidden="true" />
                {skill.subtopic}
              </span>
              <span
                className={`px-2 py-0.5 rounded-full border text-[11px] font-bold ${difficulty.className}`}
              >
                {difficulty.label}
              </span>
            </div>

            {skill.badge && (
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                  skill.isTemplate
                    ? 'bg-amber-100 text-amber-900 border border-amber-300'
                    : 'bg-[#F05A28] text-white'
                }`}
              >
                {skill.badge}
              </span>
            )}
          </header>

          {/* Title & Command Slug */}
          <div className="mb-3">
            <div className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-slate-600 mb-1.5">
              <Terminal size={13} className="text-[#F05A28]" aria-hidden="true" />
              <span>{skill.shortName}</span>
            </div>
            <h3 className="text-base sm:text-lg font-extrabold text-slate-900 leading-snug group-hover:text-[#F05A28] transition-colors">
              <button
                type="button"
                onClick={() => onOpenDetail(skill)}
                className="text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F05A28] rounded-md"
              >
                {skill.title}
              </button>
            </h3>
          </div>

          {/* Summary */}
          <p className="text-sm text-slate-600 leading-relaxed mb-4">
            {skill.summary}
          </p>

          {/* Aspect Ratios + Compatible Tools */}
          <div className="space-y-2.5 mb-4">
            {skill.aspectRatios && skill.aspectRatios.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mr-1">
                  Tỷ lệ:
                </span>
                {skill.aspectRatios.map((ratio) => (
                  <span
                    key={ratio}
                    className="px-2 py-0.5 rounded-md bg-slate-900 text-white font-mono text-[11px] font-bold"
                  >
                    {ratio}
                  </span>
                ))}
              </div>
            )}

            {skill.compatibleTools.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <Wrench size={12} className="text-slate-500 shrink-0" aria-hidden="true" />
                {skill.compatibleTools.slice(0, 4).map((tool) => (
                  <span
                    key={tool}
                    className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200/80 text-[11px] font-semibold"
                  >
                    {tool}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Top Highlights */}
          {skill.highlights.length > 0 && (
            <ul className="space-y-1.5 pt-3 border-t border-slate-100">
              {skill.highlights.slice(0, 2).map((point) => (
                <li
                  key={point}
                  className="flex items-start gap-2 text-xs text-slate-700 leading-relaxed"
                >
                  <CheckCircle2
                    size={14}
                    className="text-emerald-600 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Card Footer: Independent Native Controls */}
      <footer className="px-5 sm:px-6 pb-5 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
        {pkg ? (
          <a
            href={pkg.url}
            download={pkg.fileName}
            className="inline-flex items-center gap-1.5 min-h-9 px-3 py-1.5 rounded-xl bg-orange-50 hover:bg-[#F05A28] text-[#C2410C] hover:text-white border border-orange-200 hover:border-[#F05A28] text-xs font-extrabold transition-colors duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F05A28]"
          >
            <Download size={14} aria-hidden="true" />
            <span>Tải .zip ({pkg.sizeLabel})</span>
          </a>
        ) : (
          <SkillCopyButton
            text={skill.skillMarkdown}
            label="Copy SKILL.md"
            copiedLabel="Đã copy"
            ariaLabel={`Sao chép nội dung SKILL.md của ${skill.title}`}
            variant="secondary"
          />
        )}

        <button
          type="button"
          onClick={() => onOpenDetail(skill)}
          className="inline-flex items-center gap-1.5 min-h-9 px-3.5 py-1.5 rounded-xl bg-[#1E293B] hover:bg-[#F05A28] text-white text-xs font-extrabold transition-colors duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F05A28]"
        >
          <span>Xem chi tiết</span>
          <ArrowUpRight size={14} aria-hidden="true" />
        </button>
      </footer>
    </article>
  );
}
