import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Clock,
  Compass,
  Download,
  Film,
  Layers,
  Play,
  Search,
  Sparkles,
  Terminal,
  X
} from 'lucide-react';
import Seo from '../../components/Seo';
import SkillCategoryIcon from '../../features/skills/components/SkillCategoryIcon';
import SkillDomainNav from '../../features/skills/components/SkillDomainNav';
import '../../features/skills/components/SkillHub.css';
import { getSkillAccentStyle } from '../../features/skills/utils/skillAccentStyles';
import {
  filterSkills,
  getAllSkillCategories,
  getAllSkills,
  getSkillCatalogStats,
  getSkillsByCategory
} from '../../features/skills/data/skillRegistry';

export default function SkillHubPage() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');

  const categories = useMemo(() => getAllSkillCategories(), []);
  const allSkills = useMemo(() => getAllSkills(), []);
  const stats = useMemo(() => getSkillCatalogStats(), []);
  const videoSkills = useMemo(() => getSkillsByCategory('video'), []);
  const featuredVideoSkill = useMemo(
    () => videoSkills.find((skill) => !skill.isTemplate && skill.videoDemo) ?? videoSkills[0],
    [videoSkills]
  );

  const filteredCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter((category) => {
      const text = [
        category.name,
        category.shortName,
        category.tagline,
        category.description,
        ...category.subtopics,
        ...category.featuredTools
      ]
        .join(' ')
        .toLowerCase();
      return text.includes(q);
    });
  }, [categories, searchQuery]);

  const matchedSkills = useMemo(() => {
    if (!searchQuery.trim()) return [];
    return filterSkills(allSkills, { query: searchQuery });
  }, [allSkills, searchQuery]);

  return (
    <>
      <Seo
        title="Kho AI Skills Đa Lĩnh Vực (/skill) – Video, Thiết Kế, Coding & Automation | KeyT Hub"
        description="Trung tâm tổng hợp AI Agent Skills theo nhiều lĩnh vực tại KeyT Hub: Dựng Video AI (/skill/video), Thiết kế, Lập trình, Marketing và Âm thanh. Dễ sao chép và tải SKILL.md."
        canonicalPath="/skill"
      />

      <div className="min-h-screen bg-[#F8FAFC] pb-24">
        <SkillDomainNav activeCategory="hub" />

        {/* Hero Section */}
        <section className="relative bg-white border-b border-slate-200/80 overflow-hidden">
          <div
            className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[900px] h-[300px] rounded-full blur-3xl opacity-55"
            style={{
              background:
                'radial-gradient(circle, rgba(240,90,40,0.14) 0%, rgba(30,41,59,0.08) 55%, transparent 75%)'
            }}
          />

          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pt-10 pb-12 text-center">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-orange-50 border border-orange-200/90 text-[#C2410C] text-xs font-extrabold uppercase tracking-wider mb-4">
              <Sparkles size={15} aria-hidden="true" />
              <span>KeyT AI Skill Hub • Đa Lĩnh Vực</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-black text-slate-900 tracking-tight max-w-4xl mx-auto leading-tight">
              Thư Viện AI Skills Theo Từng Mảng Chuyên Sâu
            </h1>

            <p className="mt-4 text-sm sm:text-base text-slate-600 max-w-2xl mx-auto leading-relaxed">
              Tổng hợp các bộ <strong className="text-slate-900">Agent Skill (SKILL.md)</strong>{' '}
              thực chiến giúp AI làm việc đúng quy trình chuẩn chỉnh. Bắt đầu trước với mảng{' '}
              <strong className="text-[#F05A28]">Video &amp; Dựng Phim AI (/skill/video)</strong>{' '}
              và mở rộng dần sang Thiết kế, Coding, Marketing và Âm thanh.
            </p>

            {/* Hero Search Bar (Marketplace/Directory Primary CTA) */}
            <div className="mt-7 max-w-2xl mx-auto">
              <div className="relative">
                <Search
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none"
                  aria-hidden="true"
                />
                <label htmlFor="skill-hub-search" className="sr-only">
                  Tìm mảng skill, công cụ hoặc từ khóa
                </label>
                <input
                  id="skill-hub-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm mảng skill hoặc công cụ (ví dụ: Video, Reels, YouTube, FFmpeg, Remotion...)"
                  className="w-full pl-11 pr-11 py-3.5 rounded-2xl bg-slate-50 border border-slate-300/90 text-sm font-medium text-slate-900 placeholder:text-slate-500 focus:outline-none focus:bg-white focus:border-[#F05A28] focus:ring-2 focus:ring-[#F05A28]/20 transition-all"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Xóa từ khóa tìm kiếm"
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 cursor-pointer"
                  >
                    <X size={16} aria-hidden="true" />
                  </button>
                )}
              </div>

              {/* Primary Quick Action + Stats */}
              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <Link
                  to="/skill/video"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F05A28] hover:bg-[#EA580C] text-white text-sm font-extrabold shadow-[0_10px_24px_-8px_rgba(240,90,40,0.45)] transition-colors duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E293B]"
                >
                  <Film size={16} aria-hidden="true" />
                  <span>Mở Kho Skill Video (/skill/video)</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>

                <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold">
                  <Layers size={14} className="text-[#F05A28]" aria-hidden="true" />
                  {stats.totalCategories} mảng kiến thức • {stats.activeCategories} mảng đang mở
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Live Search Skill Results (only shown when typing a query) */}
        {searchQuery.trim() && matchedSkills.length > 0 && (
          <section className="max-w-7xl mx-auto px-4 sm:px-6 mt-8">
            <div className="rounded-3xl bg-white border border-slate-200 p-5 sm:p-6 shadow-xs">
              <div className="flex items-center justify-between gap-2 mb-4">
                <h2 className="text-base sm:text-lg font-black text-slate-900">
                  Skill khớp với &ldquo;{searchQuery.trim()}&rdquo; ({matchedSkills.length})
                </h2>
                <Link
                  to="/skill/video"
                  className="text-xs font-extrabold text-[#F05A28] hover:underline cursor-pointer"
                >
                  Xem trong /skill/video →
                </Link>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {matchedSkills.map((skill) => (
                  <button
                    key={skill.id}
                    type="button"
                    onClick={() => navigate(`/skill/${skill.category}/${skill.slug}`)}
                    className="p-4 rounded-2xl bg-slate-50 hover:bg-orange-50/60 border border-slate-200 hover:border-[#F05A28]/50 text-left transition-colors cursor-pointer"
                  >
                    <div className="text-[11px] font-mono font-bold text-[#C2410C] mb-1">
                      {skill.shortName}
                    </div>
                    <div className="text-sm font-extrabold text-slate-900 line-clamp-2">
                      {skill.title}
                    </div>
                    <p className="text-xs text-slate-600 mt-1 line-clamp-2">
                      {skill.summary}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Featured Live Video Skill Spotlight */}
        {featuredVideoSkill && !searchQuery.trim() && (
          <section className="max-w-7xl mx-auto px-4 sm:px-6 mt-10">
            <div className="rounded-3xl bg-white border border-orange-200/90 p-5 sm:p-7 shadow-[0_14px_38px_-16px_rgba(240,90,40,0.18)] flex flex-col md:flex-row items-center gap-6">
              {featuredVideoSkill.videoDemo && (
                <Link
                  to="/skill/video"
                  className="shrink-0 group relative w-44 sm:w-48 aspect-[9/16] rounded-2xl overflow-hidden bg-slate-900 border border-slate-200 shadow-md cursor-pointer"
                  aria-label={`Xem demo ${featuredVideoSkill.title}`}
                >
                  <img
                    src={featuredVideoSkill.videoDemo.posterUrl}
                    alt={featuredVideoSkill.videoDemo.title}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent" />
                  <span className="absolute bottom-2.5 left-2.5 right-2.5 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-950/80 backdrop-blur-xs text-white text-[11px] font-extrabold border border-white/15">
                    <Play size={11} className="fill-[#F05A28] text-[#F05A28]" aria-hidden="true" />
                    <span>Xem Output • {featuredVideoSkill.videoDemo.durationLabel}</span>
                  </span>
                </Link>
              )}

              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#F05A28] text-white text-[10px] font-black uppercase tracking-wider">
                    Skill Video Mới Nhất
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-slate-900 text-white font-mono text-[11px] font-bold">
                    {featuredVideoSkill.shortName}
                  </span>
                  {featuredVideoSkill.version && (
                    <span className="text-xs font-bold text-emerald-700">
                      {featuredVideoSkill.version}
                    </span>
                  )}
                </div>

                <h2 className="text-xl sm:text-2xl font-black text-slate-900 leading-snug">
                  {featuredVideoSkill.title}
                </h2>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  {featuredVideoSkill.summary}
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-2.5">
                  {featuredVideoSkill.downloadPackage && (
                    <a
                      href={featuredVideoSkill.downloadPackage.url}
                      download={featuredVideoSkill.downloadPackage.fileName}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F05A28] hover:bg-[#EA580C] text-white text-xs sm:text-sm font-extrabold transition-colors cursor-pointer"
                    >
                      <Download size={15} aria-hidden="true" />
                      <span>
                        {featuredVideoSkill.downloadPackage.label} (
                        {featuredVideoSkill.downloadPackage.sizeLabel})
                      </span>
                    </a>
                  )}
                  <Link
                    to="/skill/video"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1E293B] hover:bg-[#0F172A] text-white text-xs sm:text-sm font-extrabold transition-colors cursor-pointer"
                  >
                    <span>Xem Video Output &amp; Hướng dẫn</span>
                    <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Categories Directory Grid */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 mt-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#F05A28] mb-1">
                <Compass size={14} aria-hidden="true" />
                <span>Khám phá theo lĩnh vực</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
                Các Mảng Skill Trong Hệ Sinh Thái
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 max-w-md">
              Mỗi mảng có route riêng (ví dụ <code className="font-mono font-semibold text-slate-900">/skill/video</code>) để lọc sâu theo định dạng và công cụ.
            </p>
          </div>

          {filteredCategories.length === 0 ? (
            <div className="rounded-3xl bg-white border border-slate-200 p-10 text-center">
              <p className="text-sm font-bold text-slate-700">
                Không tìm thấy mảng skill nào khớp với từ khóa &ldquo;{searchQuery}&rdquo;.
              </p>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="mt-3 px-4 py-2 rounded-xl bg-[#1E293B] text-white text-xs font-bold hover:bg-[#F05A28] transition-colors cursor-pointer"
              >
                Hiển thị tất cả mảng
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredCategories.map((category) => {
                const style = getSkillAccentStyle(category.accent);
                const isVideo = category.slug === 'video';
                const count = getSkillsByCategory(category.slug).length;

                return (
                  <Link
                    key={category.slug}
                    to={category.path}
                    className="group block rounded-2xl cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F05A28]"
                  >
                    <article
                      className={`h-full flex flex-col justify-between rounded-2xl bg-white border p-6 transition-all duration-200 ${
                        isVideo
                          ? 'border-[#F05A28]/50 shadow-[0_14px_34px_-14px_rgba(240,90,40,0.2)] hover:border-[#F05A28] hover:shadow-[0_18px_40px_-14px_rgba(240,90,40,0.28)]'
                          : `border-slate-200/90 shadow-[0_10px_28px_-14px_rgba(15,23,42,0.06)] ${style.hoverBorder} hover:shadow-[0_16px_36px_-14px_rgba(15,23,42,0.12)]`
                      }`}
                    >
                      <div>
                        <header className="flex items-start justify-between gap-3 mb-4">
                          <div
                            className={`w-12 h-12 rounded-2xl flex items-center justify-center border border-black/5 ${style.iconBg} ${style.iconText}`}
                          >
                            <SkillCategoryIcon iconName={category.iconName} size={22} />
                          </div>

                          {category.status === 'active' ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-orange-50 text-[#C2410C] border border-orange-200 text-[11px] font-black uppercase">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#F05A28]" />
                              Đang mở • {count} mục
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 border border-slate-200 text-[11px] font-bold">
                              <Clock size={12} aria-hidden="true" />
                              Sắp cập nhật
                            </span>
                          )}
                        </header>

                        <div className="text-xs font-mono font-semibold text-slate-500 mb-1">
                          {category.path}
                        </div>
                        <h3 className="text-lg font-black text-slate-900 group-hover:text-[#F05A28] transition-colors">
                          {category.name}
                        </h3>
                        <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                          {category.description}
                        </p>

                        <div className="mt-4 flex flex-wrap gap-1.5">
                          {category.featuredTools.map((tool) => (
                            <span
                              key={tool}
                              className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-semibold"
                            >
                              {tool}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-extrabold">
                        <span
                          className={
                            category.status === 'active'
                              ? 'text-[#F05A28]'
                              : 'text-slate-600 group-hover:text-slate-900'
                          }
                        >
                          {category.status === 'active'
                            ? 'Khám phá bộ Skill Video'
                            : 'Xem lộ trình mảng này'}
                        </span>
                        <ArrowRight
                          size={16}
                          className={
                            category.status === 'active'
                              ? 'text-[#F05A28] transition-transform group-hover:translate-x-0.5'
                              : 'text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-slate-800'
                          }
                          aria-hidden="true"
                        />
                      </div>
                    </article>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        {/* How to use Skills Banner */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 mt-12">
          <div className="rounded-3xl bg-[#1E293B] text-white p-6 sm:p-8 lg:p-10 relative overflow-hidden">
            <div className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-[#F05A28]/20 blur-3xl" />

            <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6 mb-7">
              <div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-orange-300 text-xs font-extrabold uppercase tracking-wider mb-2.5">
                  <Terminal size={13} aria-hidden="true" />
                  <span>Cách sử dụng AI Skills</span>
                </span>
                <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
                  3 Bước Kích Hoạt Skill Trong AI Agent
                </h2>
              </div>

              <Link
                to="/skill/video"
                className="shrink-0 inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#F05A28] hover:bg-[#EA580C] text-white text-sm font-extrabold transition-colors cursor-pointer"
              >
                <span>Vào /skill/video ({videoSkills.length})</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>

            <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                {
                  step: '01',
                  icon: Film,
                  title: 'Chọn mảng & đúng mục tiêu',
                  desc: 'Lọc theo mảng (bắt đầu từ Video), tỷ lệ khung hình (16:9, 9:16, 4:5, 1:1) hoặc công cụ bạn đang dùng.'
                },
                {
                  step: '02',
                  icon: Download,
                  title: 'Copy hoặc tải file SKILL.md',
                  desc: 'Mở hộp thoại chi tiết để xem trọn vẹn quy trình, sao chép 1 chạm hoặc tải file .md về thư mục skills.'
                },
                {
                  step: '03',
                  icon: Terminal,
                  title: 'Gọi trigger trong Agent',
                  desc: 'Dùng đúng từ khóa hoặc slash trigger của skill để AI thực thi chuẩn chỉnh từng bước.'
                }
              ].map((item) => {
                const StepIcon = item.icon;
                return (
                  <div
                    key={item.step}
                    className="rounded-2xl bg-white/5 border border-white/10 p-5"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[#F05A28]/20 text-orange-300">
                        <StepIcon size={18} aria-hidden="true" />
                      </span>
                      <span className="font-mono text-xs font-black text-slate-400">
                        STEP {item.step}
                      </span>
                    </div>
                    <h3 className="text-base font-extrabold text-white">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-xs sm:text-sm text-slate-300 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
