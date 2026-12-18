import { useEffect, useId, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  FileCode2,
  ListChecks,
  Package,
  PlayCircle,
  Sparkles,
  Terminal,
  Wrench,
  X
} from 'lucide-react';
import type { SkillItem } from '../types/skill';
import { downloadSkillMarkdown } from '../utils/clipboardAndDownload';
import SkillCopyButton from './SkillCopyButton';

interface SkillDetailDialogProps {
  skill: SkillItem | null;
  onClose: () => void;
}

type DetailTab = 'overview' | 'setup' | 'markdown';

interface SkillDetailContentProps {
  skill: SkillItem;
  titleId: string;
  onRequestClose: () => void;
}

function SkillDetailContent({
  skill,
  titleId,
  onRequestClose
}: SkillDetailContentProps) {
  const overviewTabId = useId();
  const setupTabId = useId();
  const markdownTabId = useId();
  const hasSetupTab = Boolean(
    (skill.installSteps && skill.installSteps.length > 0) ||
      (skill.promptExamples && skill.promptExamples.length > 0)
  );
  const [activeTab, setActiveTab] = useState<DetailTab>('overview');
  const [downloadStatus, setDownloadStatus] = useState<'idle' | 'done'>('idle');
  const downloadTimerRef = useRef<number | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    return () => {
      if (downloadTimerRef.current !== null) {
        window.clearTimeout(downloadTimerRef.current);
      }
    };
  }, []);

  const handleSelectTab = (nextTab: DetailTab) => {
    if (nextTab !== 'overview' && videoRef.current && !videoRef.current.paused) {
      videoRef.current.pause();
    }
    setActiveTab(nextTab);
  };

  const handleDownloadMd = () => {
    const ok = downloadSkillMarkdown(skill.slug, skill.skillMarkdown);
    if (!ok) return;
    if (downloadTimerRef.current !== null) {
      window.clearTimeout(downloadTimerRef.current);
    }
    setDownloadStatus('done');
    downloadTimerRef.current = window.setTimeout(() => {
      setDownloadStatus('idle');
      downloadTimerRef.current = null;
    }, 2000);
  };

  const tabOrder: DetailTab[] = hasSetupTab
    ? ['overview', 'setup', 'markdown']
    : ['overview', 'markdown'];

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const currentIndex = tabOrder.indexOf(activeTab);
    const delta = e.key === 'ArrowRight' ? 1 : -1;
    const nextIndex = (currentIndex + delta + tabOrder.length) % tabOrder.length;
    handleSelectTab(tabOrder[nextIndex]);
  };

  const pkg = skill.downloadPackage;
  const demo = skill.videoDemo;

  return (
    <div className="flex flex-col max-h-[calc(100dvh-2rem)] rounded-3xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
      {/* Modal Header */}
      <div className="px-5 sm:px-7 pt-5 sm:pt-6 pb-4 border-b border-slate-200/80 bg-slate-50/70">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="px-2.5 py-0.5 rounded-full bg-orange-50 text-[#C2410C] border border-orange-200 text-[11px] font-extrabold">
                {skill.subtopic}
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-900 text-white font-mono text-[11px] font-bold">
                <Terminal size={11} aria-hidden="true" />
                {skill.shortName}
              </span>
              {skill.version && (
                <span className="text-[11px] font-bold text-slate-600">
                  {skill.version}
                </span>
              )}
            </div>

            <h1
              id={titleId}
              className="text-xl sm:text-2xl font-black text-slate-900 leading-tight"
            >
              {skill.title}
            </h1>
          </div>

          <button
            type="button"
            onClick={onRequestClose}
            aria-label="Đóng hộp thoại chi tiết skill"
            className="shrink-0 inline-flex items-center justify-center w-10 h-10 rounded-xl bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:border-slate-300 hover:bg-slate-100 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F05A28]"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {/* Action Toolbar */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {pkg && (
            <a
              href={pkg.url}
              download={pkg.fileName}
              className="inline-flex items-center gap-1.5 min-h-10 px-4 py-2 rounded-xl bg-[#F05A28] hover:bg-[#EA580C] text-white text-xs sm:text-sm font-extrabold shadow-xs transition-colors duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E293B]"
            >
              <Download size={15} aria-hidden="true" />
              <span>
                {pkg.label} ({pkg.sizeLabel})
              </span>
            </a>
          )}
          <SkillCopyButton
            text={skill.skillMarkdown}
            label="Sao chép SKILL.md"
            copiedLabel="Đã sao chép SKILL.md"
            variant={pkg ? 'secondary' : 'primary'}
            size="md"
          />
          {skill.installCommand && (
            <SkillCopyButton
              text={skill.installCommand}
              label="Copy lệnh setup"
              copiedLabel="Đã copy lệnh"
              variant="secondary"
              size="md"
            />
          )}
          <button
            type="button"
            onClick={handleDownloadMd}
            className="inline-flex items-center gap-1.5 min-h-10 px-3.5 py-2 rounded-xl bg-white hover:bg-orange-50 text-slate-800 hover:text-[#C2410C] border border-slate-300 hover:border-[#F05A28]/50 text-xs sm:text-sm font-bold transition-colors duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F05A28]"
          >
            <Download size={15} aria-hidden="true" />
            <span>{downloadStatus === 'done' ? 'Đã tải .md' : 'Tải SKILL.md'}</span>
          </button>
        </div>
      </div>

      {/* Accessible Single-Row Tablist */}
      <div
        role="tablist"
        aria-label="Chế độ xem chi tiết skill"
        onKeyDown={handleTabKeyDown}
        className="skill-scroller items-center gap-1 px-5 sm:px-7 border-b border-slate-200 bg-white"
      >
        <button
          id={overviewTabId}
          type="button"
          role="tab"
          aria-selected={activeTab === 'overview'}
          onClick={() => handleSelectTab('overview')}
          className={`skill-tab-trigger inline-flex items-center gap-2 px-4 py-3 text-xs sm:text-sm font-extrabold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F05A28] ${
            activeTab === 'overview'
              ? 'text-[#0F172A]'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <ListChecks size={16} aria-hidden="true" />
          <span>{demo ? 'Tổng quan & Video Output' : 'Tổng quan & Quy trình'}</span>
        </button>

        {hasSetupTab && (
          <button
            id={setupTabId}
            type="button"
            role="tab"
            aria-selected={activeTab === 'setup'}
            onClick={() => handleSelectTab('setup')}
            className={`skill-tab-trigger inline-flex items-center gap-2 px-4 py-3 text-xs sm:text-sm font-extrabold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F05A28] ${
              activeTab === 'setup'
                ? 'text-[#0F172A]'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Sparkles size={16} aria-hidden="true" />
            <span>Cài đặt &amp; Prompt mẫu</span>
          </button>
        )}

        <button
          id={markdownTabId}
          type="button"
          role="tab"
          aria-selected={activeTab === 'markdown'}
          onClick={() => handleSelectTab('markdown')}
          className={`skill-tab-trigger inline-flex items-center gap-2 px-4 py-3 text-xs sm:text-sm font-extrabold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F05A28] ${
            activeTab === 'markdown'
              ? 'text-[#0F172A]'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <FileCode2 size={16} aria-hidden="true" />
          <span>Nội dung SKILL.md</span>
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="overflow-y-auto px-5 sm:px-7 py-5 sm:py-6 flex-1 bg-white">
        {/* TAB 1: OVERVIEW & VIDEO OUTPUT */}
        <div
          role="tabpanel"
          aria-labelledby={overviewTabId}
          hidden={activeTab !== 'overview'}
        >
          <div className="space-y-6">
            {/* Inline Video Output Demo + Summary */}
            {demo ? (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
                <div className="md:col-span-5 rounded-2xl bg-[#0F172A] p-3.5 text-white flex flex-col items-center">
                  <div className="w-full flex items-center justify-between text-[11px] font-bold text-orange-300 mb-2">
                    <span className="inline-flex items-center gap-1">
                      <PlayCircle size={13} aria-hidden="true" />
                      Video Output
                    </span>
                    <span className="font-mono text-slate-300">
                      {demo.aspectRatio} • {demo.durationLabel}
                    </span>
                  </div>
                  <video
                    ref={videoRef}
                    controls
                    playsInline
                    preload="metadata"
                    width={demo.width}
                    height={demo.height}
                    poster={demo.posterUrl}
                    aria-label={demo.title}
                    className="w-full max-w-[260px] h-auto aspect-[9/16] rounded-xl bg-black object-cover"
                  >
                    <source src={demo.videoUrl} type="video/mp4" />
                    Trình duyệt của bạn không hỗ trợ phát video HTML5.
                  </video>
                  <p className="mt-2.5 text-center text-xs font-bold text-white">
                    {demo.title}
                  </p>
                  <p className="text-center text-[11px] text-slate-300 mt-0.5">
                    {demo.specsLabel}
                  </p>
                </div>

                <div className="md:col-span-7 space-y-4">
                  <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
                    {skill.description}
                  </p>

                  {pkg && (
                    <div className="rounded-2xl bg-orange-50/70 border border-orange-200/80 p-4 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#C2410C]">
                          <Package size={14} aria-hidden="true" />
                          Bộ file trong {pkg.fileName}
                        </span>
                        <span className="text-[11px] font-bold text-slate-700">
                          {pkg.sizeLabel}
                        </span>
                      </div>
                      <ul className="space-y-1.5">
                        {pkg.includes.map((inc) => (
                          <li
                            key={inc}
                            className="flex items-start gap-2 text-xs text-slate-800"
                          >
                            <CheckCircle2
                              size={14}
                              className="text-emerald-600 shrink-0 mt-0.5"
                              aria-hidden="true"
                            />
                            <span>{inc}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {skill.highlights.length > 0 && (
                    <div>
                      <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 mb-2">
                        Điểm nổi bật
                      </h2>
                      <ul className="space-y-1.5">
                        {skill.highlights.map((item) => (
                          <li
                            key={item}
                            className="flex items-start gap-2 text-xs sm:text-sm text-slate-700"
                          >
                            <CheckCircle2
                              size={15}
                              className="text-emerald-600 shrink-0 mt-0.5"
                              aria-hidden="true"
                            />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <>
                <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
                  {skill.description}
                </p>
                {skill.highlights.length > 0 && (
                  <div>
                    <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-900 mb-3">
                      Điểm nổi bật
                    </h2>
                    <ul className="space-y-2">
                      {skill.highlights.map((item) => (
                        <li
                          key={item}
                          className="flex items-start gap-2.5 text-sm text-slate-700"
                        >
                          <CheckCircle2
                            size={16}
                            className="text-emerald-600 shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </>
            )}

            {/* Metadata Grid: Triggers & Compatible Tools */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-4">
                <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-700 mb-2.5">
                  <Terminal size={14} className="text-[#F05A28]" aria-hidden="true" />
                  <span>Câu lệnh / Từ khóa kích hoạt</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {skill.triggers.map((trigger) => (
                    <code
                      key={trigger}
                      className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-mono font-semibold text-slate-800"
                    >
                      {trigger}
                    </code>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-4">
                <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-700 mb-2.5">
                  <Wrench size={14} className="text-[#F05A28]" aria-hidden="true" />
                  <span>Công cụ &amp; Nền tảng hỗ trợ</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {skill.compatibleTools.map((tool) => (
                    <span
                      key={tool}
                      className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-bold text-slate-800"
                    >
                      {tool}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Workflow Steps */}
            {skill.workflowSteps.length > 0 && (
              <div>
                <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-900 mb-3">
                  Quy trình thực thi ({skill.workflowSteps.length} bước)
                </h2>
                <ol className="space-y-2.5">
                  {skill.workflowSteps.map((wf) => (
                    <li
                      key={wf.step}
                      className="flex items-start gap-3 rounded-2xl bg-slate-50 border border-slate-200/80 p-3.5"
                    >
                      <span className="shrink-0 w-7 h-7 rounded-lg bg-[#1E293B] text-white text-xs font-black flex items-center justify-center">
                        {wf.step}
                      </span>
                      <div>
                        <div className="text-sm font-extrabold text-slate-900">
                          {wf.title}
                        </div>
                        <p className="text-xs sm:text-sm text-slate-600 mt-0.5 leading-relaxed">
                          {wf.detail}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {skill.resources && skill.resources.length > 0 && (
              <div>
                <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-900 mb-2.5">
                  Tài nguyên đính kèm
                </h2>
                <div className="flex flex-wrap gap-2">
                  {skill.resources.map((res) => (
                    <a
                      key={res.url}
                      href={res.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-colors cursor-pointer"
                    >
                      <span>{res.label}</span>
                      <ExternalLink size={13} aria-hidden="true" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* TAB 2: INSTALL GUIDE & PROMPT EXAMPLES */}
        {hasSetupTab && (
          <div
            role="tabpanel"
            aria-labelledby={setupTabId}
            hidden={activeTab !== 'setup'}
          >
            <div className="space-y-6">
              {skill.installSteps && skill.installSteps.length > 0 && (
                <div>
                  <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-900 mb-3">
                    Hướng dẫn cài đặt nhanh
                  </h2>
                  <ol className="space-y-3">
                    {skill.installSteps.map((step) => (
                      <li
                        key={step.step}
                        className="rounded-2xl bg-slate-50 border border-slate-200/80 p-4 space-y-2.5"
                      >
                        <div className="flex items-start gap-3">
                          <span className="shrink-0 w-7 h-7 rounded-lg bg-[#F05A28] text-white text-xs font-black flex items-center justify-center">
                            {step.step}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="text-sm font-extrabold text-slate-900">
                              {step.title}
                            </div>
                            <p className="text-xs sm:text-sm text-slate-600 mt-0.5 leading-relaxed">
                              {step.detail}
                            </p>
                          </div>
                        </div>

                        {step.code && (
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl bg-[#0F172A] text-slate-100 px-3.5 py-2.5 border border-slate-800">
                            <code className="text-xs font-mono break-all">
                              {step.code}
                            </code>
                            <SkillCopyButton
                              text={step.code}
                              label="Copy"
                              copiedLabel="Đã copy"
                              variant="secondary"
                            />
                          </div>
                        )}
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              {skill.promptExamples && skill.promptExamples.length > 0 && (
                <div>
                  <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-900 mb-3">
                    Mẫu Prompt gọi Skill trên Antigravity
                  </h2>
                  <div className="space-y-3">
                    {skill.promptExamples.map((example) => (
                      <div
                        key={example.label}
                        className="rounded-2xl bg-orange-50/60 border border-orange-200/80 p-4 space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-[#C2410C]">
                            {example.label}
                          </span>
                          <SkillCopyButton
                            text={example.prompt}
                            label="Copy prompt"
                            copiedLabel="Đã copy"
                            variant="secondary"
                          />
                        </div>
                        <p className="text-xs sm:text-sm text-slate-800 leading-relaxed">
                          &ldquo;{example.prompt}&rdquo;
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: FULL SKILL.MD */}
        <div
          role="tabpanel"
          aria-labelledby={markdownTabId}
          hidden={activeTab !== 'markdown'}
        >
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-600">
                Toàn văn tài liệu{' '}
                <code className="font-mono text-slate-900">SKILL.md</code> trong gói tải về
              </span>
              <SkillCopyButton
                text={skill.skillMarkdown}
                label="Sao chép toàn bộ"
                copiedLabel="Đã sao chép"
                variant="secondary"
              />
            </div>
            <pre
              tabIndex={0}
              className="rounded-2xl bg-[#0F172A] text-slate-100 p-4 sm:p-5 text-xs sm:text-[13px] font-mono leading-relaxed overflow-x-auto whitespace-pre-wrap break-words border border-slate-800"
            >
              <code>{skill.skillMarkdown}</code>
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function SkillDetailDialog({
  skill,
  onClose
}: SkillDetailDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const pressedOutsideRef = useRef(false);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (skill) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [skill]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleNativeClose = () => {
      dialog.returnValue = '';
      onClose();
    };

    dialog.addEventListener('close', handleNativeClose);
    return () => dialog.removeEventListener('close', handleNativeClose);
  }, [onClose]);

  const isPointerOutsideDialog = (e: React.PointerEvent<HTMLDialogElement>) => {
    const dialog = dialogRef.current;
    if (!dialog) return false;
    const rect = dialog.getBoundingClientRect();
    return (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    );
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDialogElement>) => {
    pressedOutsideRef.current = isPointerOutsideDialog(e);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDialogElement>) => {
    if (pressedOutsideRef.current && isPointerOutsideDialog(e)) {
      dialogRef.current?.close();
    }
    pressedOutsideRef.current = false;
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      className="skill-detail-dialog"
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      {skill && (
        <SkillDetailContent
          key={skill.id}
          skill={skill}
          titleId={titleId}
          onRequestClose={() => dialogRef.current?.close()}
        />
      )}
    </dialog>
  );
}
