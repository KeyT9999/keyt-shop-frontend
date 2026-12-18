import type { SkillCategory } from '../types/skill';

/**
 * Single Source of Truth cho toàn bộ danh mục (mảng) trong /skill.
 * Thiết kế mở rộng theo mảng: triển khai mảng 'video' trước (/skill/video),
 * các mảng còn lại giữ sẵn đường dẫn /skill/:categorySlug để nạp skill sau mà không sửa router.
 */
export const SKILL_CATEGORIES: SkillCategory[] = [
  {
    slug: 'video',
    name: 'Video & Dựng Phim AI',
    shortName: 'Video',
    tagline: 'Dựng Reels, YouTube, Promo, Phụ đề & Motion bằng AI Agent',
    description:
      'Bộ Skill chuyên sâu cho sản xuất video end-to-end: cắt dựng talking-head, vlog YouTube 16:9, clip dọc 9:16, đồng bộ nhạc theo beat, motion graphics và tự động tạo phụ đề.',
    iconName: 'film',
    accent: 'orange',
    status: 'active',
    path: '/skill/video',
    subtopics: [
      'Tất cả',
      'Short / Reels 9:16',
      'YouTube 16:9',
      'Quảng cáo & Promo',
      'Phụ đề & Âm thanh',
      'Motion & Thumbnail'
    ],
    featuredTools: ['Antigravity', 'Three.js', 'Playwright', 'FFmpeg', 'Edge-TTS']
  },
  {
    slug: 'design',
    name: 'Thiết Kế & Hình Ảnh AI',
    shortName: 'Thiết Kế',
    tagline: 'UI/UX, Thumbnail, Brand Kit & Xử lý ảnh tự động',
    description:
      'Bộ Skill hỗ trợ thiết kế giao diện web, tạo thumbnail CTR cao, hệ thống màu sắc thương hiệu và xử lý ảnh hàng loạt.',
    iconName: 'palette',
    accent: 'purple',
    status: 'coming_soon',
    path: '/skill/design',
    subtopics: ['Tất cả', 'UI/UX Web', 'Thumbnail & Poster', 'Brand System'],
    featuredTools: ['Figma', 'Canva', 'TailwindCSS']
  },
  {
    slug: 'coding',
    name: 'Lập Trình & Automation',
    shortName: 'Coding',
    tagline: 'Kiến trúc clean code, Audit & Tự động hóa workflow',
    description:
      'Bộ Skill dành cho lập trình viên: chuẩn hóa cấu trúc dự án, tối ưu hiệu năng frontend/backend, viết test và tự động deploy.',
    iconName: 'code',
    accent: 'blue',
    status: 'coming_soon',
    path: '/skill/coding',
    subtopics: ['Tất cả', 'Frontend', 'Backend', 'DevOps & QA'],
    featuredTools: ['React', 'TypeScript', 'Node.js', 'Git']
  },
  {
    slug: 'marketing',
    name: 'Content & Marketing',
    shortName: 'Marketing',
    tagline: 'Kịch bản viral, SEO, Copywriting & Chiến dịch ra mắt',
    description:
      'Bộ Skill viết kịch bản video giữ chân người xem, tối ưu tiêu đề SEO, xây dựng chuỗi bài đăng đa nền tảng.',
    iconName: 'megaphone',
    accent: 'rose',
    status: 'coming_soon',
    path: '/skill/marketing',
    subtopics: ['Tất cả', 'Kịch bản Short', 'SEO & Blog', 'Landing Copy'],
    featuredTools: ['YouTube', 'TikTok', 'SEO']
  },
  {
    slug: 'audio',
    name: 'Âm Thanh & Podcast AI',
    shortName: 'Âm Thanh',
    tagline: 'Master giọng nói, Ducking nhạc nền & Cắt clip phỏng vấn',
    description:
      'Bộ Skill xử lý âm thanh chuẩn -14/-16 LUFS, lọc tạp âm, giữ nhịp hội thoại tự nhiên và xuất clip podcast đa khung hình.',
    iconName: 'headphones',
    accent: 'emerald',
    status: 'coming_soon',
    path: '/skill/audio',
    subtopics: ['Tất cả', 'Podcast', 'Voiceover', 'Mixing & SFX'],
    featuredTools: ['FFmpeg', 'Whisper', 'Loudnorm']
  },
  {
    slug: 'learning',
    name: 'Học Tập & Ngoại Ngữ',
    shortName: 'Học Tập',
    tagline: 'Tạo giáo trình, Flashcard, Luyện thi & Tổng hợp kiến thức',
    description:
      'Bộ Skill hỗ trợ xây dựng lộ trình tự học, tạo bộ câu hỏi trắc nghiệm từ tài liệu và luyện phản xạ ngôn ngữ với AI.',
    iconName: 'book',
    accent: 'navy',
    status: 'coming_soon',
    path: '/skill/learning',
    subtopics: ['Tất cả', 'Ngoại ngữ', 'Tóm tắt tài liệu', 'Luyện thi'],
    featuredTools: ['Notebook', 'Anki', 'KeyT Courses']
  }
];
