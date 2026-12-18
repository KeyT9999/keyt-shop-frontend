import { ArrowLeft, ArrowRight, Clock, Film, Layers } from 'lucide-react';
import { Link, Navigate, useParams } from 'react-router-dom';
import Seo from '../../components/Seo';
import SkillCategoryIcon from '../../features/skills/components/SkillCategoryIcon';
import SkillDomainNav from '../../features/skills/components/SkillDomainNav';
import '../../features/skills/components/SkillHub.css';
import { getSkillAccentStyle } from '../../features/skills/utils/skillAccentStyles';
import { getSkillCategoryBySlug } from '../../features/skills/data/skillRegistry';

export default function SkillCategoryPage() {
  const { categorySlug } = useParams<{ categorySlug: string }>();

  if (categorySlug?.toLowerCase() === 'video') {
    return <Navigate to="/skill/video" replace />;
  }

  const category = getSkillCategoryBySlug(categorySlug);

  if (!category) {
    return (
      <>
        <Seo
          title="Không Tìm Thấy Mảng Skill | KeyT Hub"
          description="Mảng skill bạn yêu cầu hiện chưa tồn tại trong KeyT Skill Hub."
          canonicalPath="/skill"
          noIndex
        />
        <div className="min-h-screen bg-[#F8FAFC] pb-20">
          <SkillDomainNav activeCategory="hub" />
          <section className="max-w-3xl mx-auto px-4 sm:px-6 pt-16 text-center">
            <div className="rounded-3xl bg-white border border-slate-200 p-8 sm:p-12 shadow-xs">
              <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-700 flex items-center justify-center mx-auto mb-4">
                <Layers size={24} aria-hidden="true" />
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
                Không tìm thấy mảng Skill này
              </h1>
              <p className="mt-2.5 text-sm sm:text-base text-slate-600">
                Đường dẫn <code className="font-mono text-slate-900">/skill/{categorySlug}</code>{' '}
                chưa được khai báo. Bạn có thể quay về trung tâm Skill Hub hoặc xem ngay mảng Video đang hoạt động.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <Link
                  to="/skill"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 text-sm font-bold transition-colors cursor-pointer"
                >
                  <ArrowLeft size={15} aria-hidden="true" />
                  <span>Về /skill</span>
                </Link>
                <Link
                  to="/skill/video"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F05A28] hover:bg-[#EA580C] text-white text-sm font-extrabold transition-colors cursor-pointer"
                >
                  <Film size={15} aria-hidden="true" />
                  <span>Mở /skill/video</span>
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
              </div>
            </div>
          </section>
        </div>
      </>
    );
  }

  const style = getSkillAccentStyle(category.accent);

  return (
    <>
      <Seo
        title={`${category.name} (${category.path}) – Kho AI Skills | KeyT Hub`}
        description={category.description}
        canonicalPath={category.path}
      />

      <div className="min-h-screen bg-[#F8FAFC] pb-24">
        <SkillDomainNav
          activeCategory={category.slug}
          currentBreadcrumbLabel={category.name}
        />

        <section className="max-w-4xl mx-auto px-4 sm:px-6 pt-12">
          <div className="rounded-3xl bg-white border border-slate-200/90 p-7 sm:p-10 shadow-[0_14px_34px_-16px_rgba(15,23,42,0.08)]">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
              <div
                className={`w-14 h-14 rounded-2xl flex items-center justify-center ${style.iconBg} ${style.iconText}`}
              >
                <SkillCategoryIcon iconName={category.iconName} size={26} />
              </div>

              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 border border-slate-200 text-slate-700 text-xs font-extrabold">
                <Clock size={14} aria-hidden="true" />
                Đang chuẩn bị bộ Skill cho mảng này
              </span>
            </div>

            <div className="text-xs font-mono font-semibold text-slate-500 mb-1">
              {category.path}
            </div>
            <h1 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight">
              {category.name}
            </h1>
            <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
              {category.description}
            </p>

            {/* Planned subtopics */}
            <div className="mt-6 pt-6 border-t border-slate-100">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-600 mb-3">
                Các nhóm chủ đề dự kiến trong mảng {category.shortName}
              </h2>
              <div className="flex flex-wrap gap-2">
                {category.subtopics
                  .filter((topic) => topic !== 'Tất cả')
                  .map((topic) => (
                    <span
                      key={topic}
                      className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800"
                    >
                      {topic}
                    </span>
                  ))}
              </div>
            </div>

            {/* CTAs */}
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                to="/skill/video"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#F05A28] hover:bg-[#EA580C] text-white text-sm font-extrabold transition-colors cursor-pointer"
              >
                <Film size={16} aria-hidden="true" />
                <span>Trải nghiệm ngay /skill/video</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link
                to="/skill"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 text-sm font-bold transition-colors cursor-pointer"
              >
                <ArrowLeft size={16} aria-hidden="true" />
                <span>Xem tất cả mảng</span>
              </Link>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
