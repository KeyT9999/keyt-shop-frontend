import { ChevronRight, LayoutGrid } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getAllSkillCategories } from '../data/skillRegistry';
import type { SkillCategorySlug } from '../types/skill';
import SkillCategoryIcon from './SkillCategoryIcon';

interface SkillDomainNavProps {
  activeCategory?: SkillCategorySlug | 'hub';
  currentBreadcrumbLabel?: string;
}

export default function SkillDomainNav({
  activeCategory = 'hub',
  currentBreadcrumbLabel
}: SkillDomainNavProps) {
  const categories = getAllSkillCategories();

  return (
    <div className="bg-white border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-col gap-3">
        {/* Semantic Breadcrumb */}
        <nav aria-label="Đường dẫn vị trí" className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 flex-wrap">
          <Link
            to="/"
            className="hover:text-[#F05A28] transition-colors cursor-pointer"
          >
            Trang chủ
          </Link>
          <ChevronRight size={14} className="text-slate-400 shrink-0" aria-hidden="true" />
          {activeCategory === 'hub' ? (
            <span className="text-slate-900 font-bold" aria-current="page">
              Skill Hub
            </span>
          ) : (
            <>
              <Link
                to="/skill"
                className="hover:text-[#F05A28] transition-colors cursor-pointer"
              >
                Skill Hub
              </Link>
              {currentBreadcrumbLabel && (
                <>
                  <ChevronRight size={14} className="text-slate-400 shrink-0" aria-hidden="true" />
                  <span className="text-slate-900 font-bold" aria-current="page">
                    {currentBreadcrumbLabel}
                  </span>
                </>
              )}
            </>
          )}
        </nav>

        {/* Single-row horizontal scrollable domain switcher */}
        <nav
          aria-label="Danh mục mảng Skill"
          className="skill-scroller items-center gap-2 pb-0.5"
        >
          <Link
            to="/skill"
            aria-current={activeCategory === 'hub' ? 'page' : undefined}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-extrabold border transition-colors duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F05A28] ${
              activeCategory === 'hub'
                ? 'bg-[#1E293B] text-white border-[#1E293B] shadow-xs'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-white hover:border-slate-300 hover:text-slate-900'
            }`}
          >
            <LayoutGrid size={14} aria-hidden="true" />
            <span>Tất cả mảng</span>
          </Link>

          {categories.map((category) => {
            const isActive = activeCategory === category.slug;
            const isComingSoon = category.status === 'coming_soon';

            return (
              <Link
                key={category.slug}
                to={category.path}
                aria-current={isActive ? 'page' : undefined}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-extrabold border transition-colors duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F05A28] ${
                  isActive
                    ? 'bg-[#F05A28] text-white border-[#F05A28] shadow-xs'
                    : isComingSoon
                      ? 'bg-slate-50/70 text-slate-600 border-slate-200/80 hover:bg-white hover:text-slate-900 hover:border-slate-300'
                      : 'bg-orange-50/70 text-[#C2410C] border-orange-200 hover:bg-orange-50 hover:border-[#F05A28]/60'
                }`}
              >
                <SkillCategoryIcon iconName={category.iconName} size={14} />
                <span>{category.shortName}</span>
                {isComingSoon ? (
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-200/80 text-slate-600'
                    }`}
                  >
                    Sắp có
                  </span>
                ) : (
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[10px] font-black uppercase ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-[#F05A28] text-white'
                    }`}
                  >
                    Live
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
