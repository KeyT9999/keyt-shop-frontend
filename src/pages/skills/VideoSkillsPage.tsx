import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Film,
  Info,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  X
} from 'lucide-react';
import Seo from '../../components/Seo';
import SkillCard from '../../features/skills/components/SkillCard';
import SkillDetailDialog from '../../features/skills/components/SkillDetailDialog';
import SkillDomainNav from '../../features/skills/components/SkillDomainNav';
import SkillVideoShowcaseCard from '../../features/skills/components/SkillVideoShowcaseCard';
import '../../features/skills/components/SkillHub.css';
import {
  filterSkills,
  getSkillBySlug,
  getSkillCategoryBySlug,
  getSkillsByCategory,
  hasOnlyTemplateSkills
} from '../../features/skills/data/skillRegistry';
import type { SkillAspectRatio, SkillItem } from '../../features/skills/types/skill';

const ASPECT_RATIO_OPTIONS: Array<{ value: SkillAspectRatio | 'all'; label: string }> = [
  { value: 'all', label: 'Mọi khung hình' },
  { value: '9:16', label: '9:16 Dọc' },
  { value: '16:9', label: '16:9 Ngang' },
  { value: '4:5', label: '4:5 Feed' },
  { value: '1:1', label: '1:1 Vuông' }
];

export default function VideoSkillsPage() {
  const { skillSlug } = useParams<{ skillSlug?: string }>();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubtopic, setSelectedSubtopic] = useState('Tất cả');
  const [selectedRatio, setSelectedRatio] = useState<SkillAspectRatio | 'all'>('all');

  const category = useMemo(() => getSkillCategoryBySlug('video'), []);
  const allVideoSkills = useMemo(() => getSkillsByCategory('video'), []);
  const isTemplateMode = useMemo(
    () => hasOnlyTemplateSkills(allVideoSkills),
    [allVideoSkills]
  );

  const selectedSkill: SkillItem | null = useMemo(() => {
    if (!skillSlug) return null;
    return getSkillBySlug('video', skillSlug) ?? null;
  }, [skillSlug]);

  const filteredSkills = useMemo(
    () =>
      filterSkills(allVideoSkills, {
        query: searchQuery,
        subtopic: selectedSubtopic,
        aspectRatio: selectedRatio
      }),
    [allVideoSkills, searchQuery, selectedSubtopic, selectedRatio]
  );

  const hasActiveFilter =
    searchQuery.trim().length > 0 ||
    selectedSubtopic !== 'Tất cả' ||
    selectedRatio !== 'all';

  const handleOpenDetail = (skill: SkillItem) => {
    navigate(`/skill/video/${skill.slug}`);
  };

  const handleCloseDetail = () => {
    if (skillSlug) {
      navigate('/skill/video', { replace: true });
    }
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedSubtopic('Tất cả');
    setSelectedRatio('all');
  };

  const subtopics = category?.subtopics ?? ['Tất cả'];

  return (
    <>
      <Seo
        title={
          selectedSkill
            ? `${selectedSkill.title} – Video AI Skill | KeyT Hub`
            : 'Kho Skill Dựng Video AI (/skill/video) – Reels, YouTube, Promo & Phụ Đề | KeyT Hub'
        }
        description={
          selectedSkill
            ? selectedSkill.summary
            : 'Tổng hợp bộ AI Skills chuyên sâu cho dựng video: cắt clip dọc 9:16, dựng vlog YouTube 16:9, promo sản phẩm, đồng bộ nhạc theo beat, motion graphics và phụ đề.'
        }
        canonicalPath={
          selectedSkill ? `/skill/video/${selectedSkill.slug}` : '/skill/video'
        }
      />

      <div className="min-h-screen bg-[#F8FAFC] pb-24">
        <SkillDomainNav activeCategory="video" currentBreadcrumbLabel="Video & Dựng Phim AI" />

        {/* Video Domain Hero */}
        <section className="relative bg-white border-b border-slate-200/80 overflow-hidden">
          <div
            className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[860px] h-[280px] rounded-full blur-3xl opacity-50"
            style={{
              background:
                'radial-gradient(circle, rgba(240,90,40,0.14) 0%, rgba(15,23,42,0.08) 58%, transparent 76%)'
            }}
          />

          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-9">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="max-w-3xl">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange-50 border border-orange-200 text-[#C2410C] text-xs font-extrabold uppercase tracking-wider mb-3">
                  <Film size={14} aria-hidden="true" />
                  <span>/skill/video • Mảng Dựng Video AI</span>
                </div>

                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 tracking-tight leading-tight">
                  Kho Skill Dựng Video AI
                </h1>

                <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
                  {category?.description}
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900 text-white text-xs font-bold">
                    <Sparkles size={12} className="text-[#F05A28]" aria-hidden="true" />
                    {allVideoSkills.length}{' '}
                    {isTemplateMode ? 'khung mẫu sẵn sàng nạp' : 'Skill Video'}
                  </span>
                  {(category?.featuredTools ?? []).map((tool) => (
                    <span
                      key={tool}
                      className="px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold"
                    >
                      {tool}
                    </span>
                  ))}
                </div>
              </div>

              {/* Search Input */}
              <div className="w-full lg:w-96 shrink-0">
                <label htmlFor="video-skill-search" className="sr-only">
                  Tìm kiếm Video Skill
                </label>
                <div className="relative">
                  <Search
                    size={17}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="video-skill-search"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Tìm theo tên skill, trigger, FFmpeg, Remotion..."
                    className="w-full pl-10 pr-10 py-3 rounded-2xl bg-slate-50 border border-slate-300/90 text-sm font-medium text-slate-900 placeholder:text-slate-500 focus:outline-none focus:bg-white focus:border-[#F05A28] focus:ring-2 focus:ring-[#F05A28]/20 transition-all"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Xóa từ khóa tìm kiếm"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 cursor-pointer"
                    >
                      <X size={15} aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Main Content Container */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 mt-7 space-y-6">
          {/* Template Notice Banner (auto-hidden once real skills replace template items) */}
          {isTemplateMode && (
            <aside
              aria-label="Thông báo trạng thái dữ liệu mẫu"
              className="rounded-2xl bg-amber-50/90 border border-amber-300/80 px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-start gap-3">
                <Info
                  size={18}
                  className="text-amber-700 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="text-xs sm:text-sm text-amber-950 leading-relaxed">
                  <strong className="font-extrabold">Khung giao diện /skill/video đã sẵn sàng:</strong>{' '}
                  Hiện đang hiển thị 3 thẻ mẫu để bạn kiểm thử bộ lọc, hộp thoại xem chi tiết, nút sao chép và tải file{' '}
                  <code className="font-mono font-bold bg-amber-100 px-1.5 py-0.5 rounded">
                    SKILL.md
                  </code>
                  . Khi bạn gửi bộ Video Skill thật, chỉ cần nạp vào{' '}
                  <code className="font-mono font-bold bg-amber-100 px-1.5 py-0.5 rounded">
                    videoSkills.ts
                  </code>{' '}
                  là tự động thay thế toàn bộ.
                </div>
              </div>
            </aside>
          )}

          {/* Filter Toolbar */}
          <section
            aria-label="Bộ lọc Video Skills"
            className="rounded-2xl bg-white border border-slate-200/90 p-4 sm:p-5 shadow-xs space-y-4"
          >
            {/* Row 1: Single-row scrollable Subtopic filters */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-600">
                  <SlidersHorizontal size={13} className="text-[#F05A28]" aria-hidden="true" />
                  <span>Nhóm kỹ năng Video</span>
                </span>
                <span className="text-xs font-bold text-slate-600">
                  Hiển thị <strong className="text-slate-900">{filteredSkills.length}</strong> /{' '}
                  {allVideoSkills.length}
                </span>
              </div>

              <div
                role="group"
                aria-label="Lọc theo nhóm kỹ năng video"
                className="skill-scroller items-center gap-2 py-0.5"
              >
                {subtopics.map((topic) => {
                  const isActive = selectedSubtopic === topic;
                  return (
                    <button
                      key={topic}
                      type="button"
                      aria-pressed={isActive}
                      onClick={(e) => {
                        setSelectedSubtopic(topic);
                        e.currentTarget.scrollIntoView({
                          block: 'nearest',
                          inline: 'nearest',
                          behavior: 'smooth'
                        });
                      }}
                      className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-extrabold border transition-colors duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F05A28] ${
                        isActive
                          ? 'bg-[#1E293B] text-white border-[#1E293B] shadow-xs'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-white hover:border-slate-300 hover:text-slate-900'
                      }`}
                    >
                      {topic}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Row 2: Aspect Ratio Filter Pills + Reset */}
            <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <div
                role="group"
                aria-label="Lọc theo tỷ lệ khung hình"
                className="flex flex-wrap items-center gap-2"
              >
                <span className="text-xs font-bold text-slate-600 mr-1">
                  Tỷ lệ khung hình:
                </span>
                {ASPECT_RATIO_OPTIONS.map((option) => {
                  const active = selectedRatio === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setSelectedRatio(option.value)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-extrabold border transition-colors duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F05A28] ${
                        active
                          ? 'bg-[#F05A28] text-white border-[#F05A28]'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400 hover:text-slate-900'
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>

              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-[#C2410C] hover:bg-orange-50 transition-colors cursor-pointer"
                >
                  <RotateCcw size={13} aria-hidden="true" />
                  <span>Đặt lại bộ lọc</span>
                </button>
              )}
            </div>
          </section>

          {/* Skills Showcase / Grid */}
          {filteredSkills.length === 0 ? (
            <section className="rounded-3xl bg-white border border-slate-200 p-10 sm:p-12 text-center">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-600 flex items-center justify-center mx-auto mb-3">
                <Film size={22} aria-hidden="true" />
              </div>
              <h2 className="text-lg font-black text-slate-900">
                Không tìm thấy Video Skill phù hợp
              </h2>
              <p className="text-sm text-slate-600 mt-1.5 max-w-md mx-auto">
                Hãy thử đổi từ khóa tìm kiếm hoặc đặt lại bộ lọc nhóm kỹ năng / tỷ lệ khung hình.
              </p>
              <button
                type="button"
                onClick={handleResetFilters}
                className="mt-4 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1E293B] hover:bg-[#F05A28] text-white text-xs font-extrabold transition-colors cursor-pointer"
              >
                <RotateCcw size={14} aria-hidden="true" />
                <span>Xem lại toàn bộ Video Skills</span>
              </button>
            </section>
          ) : filteredSkills.length === 1 && filteredSkills[0].videoDemo ? (
            <section aria-label="Skill Video nổi bật">
              <SkillVideoShowcaseCard
                skill={filteredSkills[0]}
                onOpenDetail={handleOpenDetail}
              />
            </section>
          ) : (
            <section
              aria-label="Danh sách Video Skills"
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"
            >
              {filteredSkills.map((skill) => (
                <SkillCard
                  key={skill.id}
                  skill={skill}
                  onOpenDetail={handleOpenDetail}
                />
              ))}
            </section>
          )}

          {/* Back to Hub Footer Bar */}
          <div className="pt-4 flex flex-wrap items-center justify-between gap-3">
            <Link
              to="/skill"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 text-xs sm:text-sm font-bold transition-colors cursor-pointer"
            >
              <ArrowLeft size={15} aria-hidden="true" />
              <span>Quay lại tất cả mảng Skill (/skill)</span>
            </Link>
          </div>
        </div>
      </div>

      <SkillDetailDialog skill={selectedSkill} onClose={handleCloseDetail} />
    </>
  );
}
