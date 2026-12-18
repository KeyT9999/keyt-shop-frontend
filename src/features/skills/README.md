# KeyT Skill Hub (`src/features/skills`)

## Mục tiêu kiến trúc
- Cung cấp hệ thống router `/skill` đa lĩnh vực và triển khai mảng Video tại `/skill/video` (+ deep-link `/skill/video/:skillSlug`).
- Feature Flag điều khiển nhanh tại `src/config/features.ts`: `IS_SKILLS_HUB_ENABLED` (`VITE_ENABLE_SKILLS_HUB`).

## Single Source of Truth
- **Danh mục mảng**: `data/skillCategories.ts` (`SKILL_CATEGORIES`)
- **Dữ liệu Video Skills**: `data/videoSkills.ts` (`VIDEO_SKILLS`)
- **Registry & Bộ lọc thuần**: `data/skillRegistry.ts`
- **Tài nguyên tải về & Demo video**: `public/downloads/skills/video/` (được cấu hình cache & loại trừ khỏi SPA rewrite trong `vercel.json`).

## Cách thêm Skill Video mới
1. Đặt gói `.zip` và (nếu có) video demo `.mp4` + ảnh poster `.webp` vào `public/downloads/skills/video/`.
2. Thêm object `SkillItem` mới vào mảng `VIDEO_SKILLS` trong `src/features/skills/data/videoSkills.ts`.
3. Toàn bộ trang `/skill`, `/skill/video`, `/skill/video/:skillSlug`, bộ lọc, trình phát video demo, nút tải `.zip`, copy Prompt mẫu và toàn văn `SKILL.md` sẽ tự động cập nhật.

## Components chính
- `SkillDomainNav`: Breadcrumb + thanh chuyển mảng 1 hàng cuộn ngang.
- `SkillVideoShowcaseCard`: Thẻ trình diễn 2 cột cho Video Skill nổi bật (trình phát 9:16 + tải ZIP + prompt mẫu).
- `SkillCard`: Thẻ `<article>` chuẩn cho lưới nhiều skill kèm poster video demo và tải `.zip`.
- `SkillDetailDialog`: Native `<dialog>` (`showModal`, `closedby="any"` + fallback pointer) với 3 tab: Tổng quan & Video Output, Cài đặt & Prompt mẫu, Nội dung `SKILL.md`.
- `SkillCopyButton`: Nút sao chép dùng Async Clipboard API + fallback + live region `role="status"` ngoài nút.
