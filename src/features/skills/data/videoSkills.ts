import type { SkillItem } from '../types/skill';

const DIORAMA_25D_STORY_SKILL_MD = `---
name: diorama-25d-story
description: >-
  Self-contained end-to-end production studio for vertical 9:16 (1080x1920, 30fps)
  2.5D Low-Poly Toon Diorama storytelling short videos with 2D chibi paper-cutout
  characters, volumetric lighting, yellow milestone pill badges, clean documentary
  subtitles, Vietnamese narration, CC0 piano BGM, foley SFX, and broadcast QA
  (inspired by @quocvhoang). Includes bundled Three.js engine, Vietnamese fonts,
  CC0 audio kit, 1-click setup, and automated QA scripts so beginners can create
  finished TikTok/Shorts/Reels from a single prompt.
---

# Diorama 2.5D Story (v2.0 All-in-One)

Skill tự động dựng trọn gói **video ngắn dọc \`1080×1920\` (9:16, \`30 fps\`, dài \`75–95 giây\`)** theo phong cách **3D Low-Poly Toon Diorama + Nhân vật 2D Paper-Cutout Chibi**, kể chuyện lịch sử / nhân văn / tiểu sử theo cấu trúc tài liệu 6 hồi.

Mọi tài nguyên cốt lõi đã đóng gói sẵn bên trong thư mục skill này (chạy độc lập 100%, không phụ thuộc repo ngoài):
- Engine 2.5D Three.js đã kiểm chứng: [diorama-engine.js](./resources/diorama-engine.js) + \`resources/vendor/\` (\`three.min.js\`, font *Be Vietnam Pro* 800/900).
- Bộ nhạc nền piano & 9 Foley SFX sạch bản quyền CC0: \`resources/audio/\` (xem [LICENSES.md](./resources/LICENSES.md)).
- Bộ tài liệu chi tiết (chỉ đọc khi tới đúng bước):
  - Phân tích phong cách gốc: [VIDEO-ANALYSIS.md](./references/VIDEO-ANALYSIS.md)
  - Hệ mỹ thuật 3D Toon, 2D Chibi & UI Overlay: [ART-AND-3D-SPEC.md](./references/ART-AND-3D-SPEC.md)
  - Kịch bản 6 hồi & trộn âm thanh \`-14 LUFS\`: [SCRIPT-AND-AUDIO.md](./references/SCRIPT-AND-AUDIO.md)
  - **10 lỗi thực chiến phải tránh (bắt buộc đọc trước Bước 3 & Bước 4):** [QA-AND-PITFALLS.md](./references/QA-AND-PITFALLS.md)
- Hướng dẫn cho người mới cài đặt & gợi ý prompt: [README.md](./README.md)

> **Lưu ý về đường dẫn:** Trong các lệnh bên dưới, \`<SKILL>\` là đường dẫn tới chính thư mục chứa tệp \`SKILL.md\` này (ví dụ \`.agents/skills/diorama-25d-story\` hoặc \`~/.gemini/config/skills/diorama-25d-story\`).

---

## Quy Trình Sản Xuất 7 Bước (Bắt Buộc Theo Đúng Thứ Tự)

### Bước 0 — Kiểm Tra Môi Trường (Chạy 1 Lần Trên Máy Mới)
Nếu máy chưa có \`ffmpeg\`, \`playwright\`, \`soundfile\` hoặc \`edge-tts < 7.4.2\`, chạy 1 lệnh cài đặt tự động:
\`\`\`powershell
powershell -ExecutionPolicy Bypass -File "<SKILL>/scripts/setup_env.ps1"
\`\`\`

### Bước 1 — Kiểm Chứng Sự Kiện & Viết Kịch Bản 6 Hồi
1. Đọc [SCRIPT-AND-AUDIO.md](./references/SCRIPT-AND-AUDIO.md) và dùng mẫu [script_beats.template.json](./examples/script_beats.template.json).
2. Kiểm chứng toàn bộ năm tháng, địa danh, con số lịch sử qua nguồn tin cậy.
3. Viết **\`project/script/script_beats.json\`** (\`75–92s\`, ~240–295 âm tiết tiếng Việt, \`14–18\` beats chia 6 Hồi, \`12–16\` nhãn mốc vàng \`#FBD23E\`, \`transition_in: "white_flash"\` ở các mốc chuyển hồi, điền \`keep_together\` cho tên riêng, và \`prosody_group\` cho đoạn 3 giá trị cuối phim chảy chung 1 hơi thở).
4. Viết kèm \`project/script/storyboard.md\` mô tả rõ 4–6 bối cảnh 3D và 24–32 góc máy.

### Bước 2 — Dựng Âm Thanh Master 1 Lệnh (\`Audio-First\`, \`-14.0 LUFS\`)
Chạy **\`build_audio.py\`** để sinh giọng đọc, căn mốc từng từ chuẩn dấu tiếng Việt, trộn nhạc piano CC0 tự động ducking + Foley SFX, và chuẩn hóa 2-pass linear về \`-14.0 LUFS / <= -1.5 dBTP\`:
\`\`\`powershell
# Cách A (mặc định): Giọng kể nam trầm ấm vi-VN-NamMinhNeural (edge-tts >= 7.4.2)
python "<SKILL>/scripts/build_audio.py" \`
  --input project/script/script_beats.json \`
  --output-dir project/audio

# Cách B (giọng thu âm / ElevenLabs / Vbee): Tự căn mốc từ bằng faster-whisper cục bộ
python "<SKILL>/scripts/build_audio.py" \`
  --input project/script/script_beats.json \`
  --from-audio project/voice_studio.mp3 \`
  --output-dir project/audio

# Cách C (dựng nháp hình ảnh offline trước khi thu giọng):
python "<SKILL>/scripts/build_audio.py" \`
  --input project/script/script_beats.json --dry-run --output-dir project/audio
\`\`\`
- **Kiểm tra bắt buộc:** Mở nghe \`project/audio/master_check.mp3\` (hoặc kiểm tra log QA của script): không đọc sai tên riêng/số năm, \`-14.0 ± 0.4 LUFS\`, \`TP <= -1.5 dBTP\`, phụ đề \`<= 24–26\` ký tự/dòng.

### Bước 3 — Dựng Sân Khấu 2.5D Diorama & Nhân Vật 2D Chibi
1. Đọc [ART-AND-3D-SPEC.md](./references/ART-AND-3D-SPEC.md) và [QA-AND-PITFALLS.md](./references/QA-AND-PITFALLS.md).
2. Sao chép sẵn engine & font/Three.js ngoại tuyến vào dự án bằng 1 lệnh:
   \`\`\`powershell
   python "<SKILL>/scripts/render_diorama.py" --init-visuals project/visuals
   \`\`\`
3. Tham khảo [starter_scene.html](./examples/starter_scene.html) để xây \`project/visuals/scene.html\` (và \`diorama-sets.js\` nếu nhiều bối cảnh) dùng \`vendor/three.min.js\`, \`vendor/be-vietnam-pro-*.woff2\`, và \`diorama-engine.js\`.
4. **Quy tắc kỹ thuật bất biến:**
   - Mọi hoạt ảnh chỉ phụ thuộc tham số \`t\` trong \`window.__DIORAMA_SEEK__(t)\` (tuyệt đối không \`Math.random()\` / \`Date.now()\`).
   - **Cấm \`hullScale > 1.0\` trên vật thể \`transparent: true\`** (khói, mây, kính, tia sáng — sẽ tạo cầu đen kịt!).
   - Nhân vật 2D Chibi luôn dùng \`alphaTest: 0.5, transparent: false\` (opaque depth pass) + bóng tiếp đất \`polygonOffset\`.
   - Khóa nhãn vàng \`#FBD23E\` tại \`y = 25.1%\`, phụ đề không hộp nền tại \`y = 70.0%\` (1 dòng \`<= 24\` ký tự), và giữ đầu nhân vật / bảng hiệu / hiện vật chính gọn trong vùng vàng \`y ∈ [560, 1220] px\`.
   - Chớp trắng đúng \`0.20s\` (6 frames @ 30fps) tại mọi beat có \`transition_in: "white_flash"\`.

### Bước 4 — Cổng Duyệt Thị Giác (\`Proof Gate\` — Không Bỏ Qua)
1. Chụp lưới 12 khung hình đại diện toàn bộ 6 hồi:
   \`\`\`powershell
   python "<SKILL>/scripts/render_diorama.py" \`
     --html project/visuals/scene.html \`
     --timeline project/audio/timeline.json \`
     --mode proof --samples 12 \`
     --out project/visuals/proof_grid.png
   \`\`\`
2. Mở xem trực tiếp \`project/visuals/proof_grid.png\` bằng \`read_file\` và đối chiếu đủ 10 điểm trong [QA-AND-PITFALLS.md](./references/QA-AND-PITFALLS.md) (không đè nhãn/phụ đề, không cắt chữ bảng đen/biển hiệu, không mây đen, không lệch khung bàn cuối). Sửa sạch 100% lỗi rồi mới sang Bước 5.

### Bước 5 — Render Video Master \`1080×1920 @ 30fps BT.709\`, Ảnh Bìa & Metadata
\`\`\`powershell
# 1. Render full MP4 BT.709 ghép âm thanh master.m4a
python "<SKILL>/scripts/render_diorama.py" \`
  --html project/visuals/scene.html \`
  --timeline project/audio/timeline.json \`
  --audio project/audio/master.m4a \`
  --mode render --fps 30 \`
  --out project/output/final_master.mp4

# 2. Xuất ảnh bìa 1080x1920 tại giây đẹp nhất (ví dụ t=1.2s)
python "<SKILL>/scripts/render_diorama.py" \`
  --html project/visuals/scene.html \`
  --timeline project/audio/timeline.json \`
  --mode cover --cover-time 1.2 \`
  --out project/output/cover.jpg
\`\`\`
- Copy \`project/audio/subtitles.srt\` sang \`project/output/subtitles.srt\`.
- Tạo \`project/output/metadata.md\` gồm Tiêu đề (\`≤ 78\` ký tự), Mô tả kèm nguồn lịch sử, Tags (\`≤ 450\` ký tự), Bình luận ghim. **Tuyệt đối không dùng ký tự \`<\` hoặc \`>\`** trong \`metadata.md\` (dùng \`≤\` thay cho \`<=\`, viết đoạn thường thay vì \`>\`).

### Bước 6 — Kiểm Định Broadcast Tự Động & Duyệt MP4 Cuối
\`\`\`powershell
powershell -ExecutionPolicy Bypass -File "<SKILL>/scripts/qa_verify.ps1" \`
  -Mp4Path project/output/final_master.mp4 \`
  -MetadataPath project/output/metadata.md \`
  -SrtPath project/output/subtitles.srt \`
  -ContactSheetPath project/output/qa_contact_sheet.png
\`\`\`
- Phải đạt **\`ALL QA GATES PASSED!\`**: \`0\` lỗi giải mã, \`1080×1920\`, \`30fps\`, \`H.264 High\`, \`yuv420p\`, \`bt709/bt709/bt709\`, \`+faststart\`, \`AAC 48kHz Stereo\`, \`-14.0 ± 0.5 LUFS\`, \`True Peak <= -1.5 dBTP\`, \`0%\` đen/đơ/mất tiếng, \`0\` ký tự \`<\`/\`>\` trong metadata.
- Mở \`project/output/qa_contact_sheet.png\` và \`project/output/cover.jpg\` bằng \`read_file\` để kiểm tra mắt lần cuối trực tiếp trên video đã nén trước khi bàn giao.`;

/**
 * Single Source of Truth cho toàn bộ danh sách Skill tại /skill/video.
 */
export const VIDEO_SKILLS: SkillItem[] = [
  {
    id: 'diorama-25d-story',
    slug: 'diorama-25d-story',
    category: 'video',
    title: 'Diorama 2.5D Story — Studio Dựng Video Kể Chuyện 9:16 All-in-One',
    shortName: 'diorama-25d-story',
    summary:
      'Biến 1 câu ý tưởng thành video hoạt hình 2.5D Low-Poly Toon Diorama dọc 1080×1920 (75–95s) với nhân vật 2D Chibi, giọng kể tiếng Việt, piano CC0, Foley SFX, phụ đề chuẩn vùng an toàn & kiểm định Broadcast QA.',
    description:
      'Bộ Skill trọn gói chạy độc lập 100% (inspired by @quocvhoang) để sản xuất video kể chuyện lịch sử / nhân văn / tiểu sử 6 hồi chuẩn TikTok, YouTube Shorts và Reels. Đã đóng gói sẵn engine Three.js 2.5D ngoại tuyến, font Be Vietnam Pro 800/900, nhạc nền piano CC0 + 9 hiệu ứng Foley SFX, script 1-click setup và cổng kiểm định chất lượng broadcast tự động — không cần cài Blender hay CapCut.',
    subtopic: 'Short / Reels 9:16',
    badge: 'ALL-IN-ONE',
    difficulty: 'beginner',
    aspectRatios: ['9:16'],
    compatibleTools: ['Antigravity', 'Three.js', 'Playwright', 'FFmpeg', 'Edge-TTS', 'Whisper'],
    triggers: [
      'diorama-25d-story',
      'dựng video kể chuyện 2.5D',
      'video diorama chibi 9:16',
      'làm video lịch sử kiểu @quocvhoang'
    ],
    tags: [
      '9:16',
      '2.5D Diorama',
      'Three.js',
      'Chibi',
      'Storytelling',
      'TikTok',
      'Shorts',
      'Reels',
      '-14 LUFS',
      'CC0 Audio'
    ],
    highlights: [
      'Đóng gói độc lập trong 1 file ZIP (1.75 MB • 29 tệp): không cần Blender, CapCut hay tải nhạc rời',
      'Quy trình Audio-First chuẩn -14.0 LUFS / True Peak <= -1.5 dBTP với giọng đọc tiếng Việt & tự động ducking',
      'Sân khấu 3D Low-Poly Toon + nhân vật 2D Paper-Cutout Chibi, ánh sáng volumetric & nhãn mốc vàng #FBD23E',
      'Tích hợp cổng Proof Gate 12 khung hình & Broadcast QA tự động xuất đầy đủ MP4, Cover 1080×1920, SRT & Metadata'
    ],
    workflowSteps: [
      {
        step: 1,
        title: 'Cài đặt môi trường 1 chạm (setup_env.ps1)',
        detail:
          'Tự động kiểm tra và cài Python packages (edge-tts >= 7.4.2, playwright, pillow, soundfile, faster-whisper), Chromium và FFmpeg.'
      },
      {
        step: 2,
        title: 'Kiểm chứng sự kiện & viết kịch bản 6 hồi',
        detail:
          'Xác minh mốc năm/địa danh, xuất script_beats.json (75–92s, 14–18 beats, 12–16 nhãn mốc vàng) cùng storyboard 4–6 bối cảnh 3D.'
      },
      {
        step: 3,
        title: 'Dựng âm thanh Master Audio-First (-14.0 LUFS)',
        detail:
          'Chạy build_audio.py để tạo giọng đọc tiếng Việt (hoặc nhận file thu sẵn qua --from-audio), căn mốc từng từ, trộn piano CC0 & 9 Foley SFX.'
      },
      {
        step: 4,
        title: 'Dựng sân khấu 2.5D Three.js & nhân vật 2D Chibi',
        detail:
          'Khởi tạo engine/font ngoại tuyến bằng --init-visuals, dựng scene.html điều khiển hoàn toàn theo tham số thời gian t và khóa vùng an toàn.'
      },
      {
        step: 5,
        title: 'Cổng duyệt thị giác Proof Gate (12 khung hình)',
        detail:
          'Xuất proof_grid.png và đối chiếu 10 lỗi thực chiến (không đè phụ đề/nhãn, không cắt chữ, không lỗi alpha/mây đen) trước khi render full.'
      },
      {
        step: 6,
        title: 'Render Master 1080×1920 @ 30fps BT.709 & Broadcast QA',
        detail:
          'Xuất final_master.mp4 (+faststart), cover.jpg, subtitles.srt, metadata.md và chạy qa_verify.ps1 đạt chuẩn ALL QA GATES PASSED.'
      }
    ],
    installCommand:
      'powershell -ExecutionPolicy Bypass -File "C:\\Users\\TEN_CUA_BAN\\.gemini\\config\\skills\\diorama-25d-story\\scripts\\setup_env.ps1"',
    installSteps: [
      {
        step: 1,
        title: 'Tải và giải nén gói diorama-25d-story-skill-v2.zip',
        detail:
          'Copy thư mục diorama-25d-story vào thư mục skills toàn cục của Antigravity (dùng cho mọi dự án) hoặc vào <thu-muc-du-an>\\.agents\\skills\\diorama-25d-story\\.',
        code: 'C:\\Users\\TEN_CUA_BAN\\.gemini\\config\\skills\\diorama-25d-story\\'
      },
      {
        step: 2,
        title: 'Chạy script cài đặt môi trường 1 lần duy nhất',
        detail:
          'Mở PowerShell (hoặc nhờ Antigravity chạy giúp) để tự động cài FFmpeg, Playwright Chromium, edge-tts >= 7.4.2 và thư viện xử lý âm thanh.',
        code: 'powershell -ExecutionPolicy Bypass -File "C:\\Users\\TEN_CUA_BAN\\.gemini\\config\\skills\\diorama-25d-story\\scripts\\setup_env.ps1"'
      },
      {
        step: 3,
        title: 'Mở thư mục dự án mới trên Antigravity và nhập Prompt',
        detail:
          'Chỉ cần 1 câu prompt mô tả nhân vật hoặc câu chuyện lịch sử — Agent sẽ tự kiểm chứng sự kiện, tạo âm thanh, dựng cảnh 2.5D, duyệt Proof Gate và xuất file hoàn chỉnh.'
      }
    ],
    promptExamples: [
      {
        label: 'Làm trọn gói 1 tập từ A–Z',
        prompt:
          'Dùng skill `diorama-25d-story` làm cho mình 1 video kể chuyện 2.5D dài khoảng 85 giây về [tên nhân vật / câu chuyện lịch sử, ví dụ: Kỹ sư Trần Đại Nghĩa chế tạo súng Bazooka năm 1946]. Tự kiểm chứng sự kiện, tạo giọng đọc, dựng cảnh, duyệt ảnh proof và xuất bản đầy đủ MP4 + cover + metadata.'
      },
      {
        label: 'Dùng file giọng thu âm / ElevenLabs / Vbee',
        prompt:
          'Dùng skill `diorama-25d-story` dựng video theo file giọng đọc `voice_cua_toi.mp3` (dùng chế độ `--from-audio`) và kịch bản sau: [dán kịch bản của bạn].'
      },
      {
        label: 'Chế độ kiểm định kỹ tối đa (/goal)',
        prompt:
          'Dùng skill `diorama-25d-story` làm trọn bộ 1 video kể chuyện về [chủ đề]. Hãy kiểm tra thật kỹ mọi khung hình trước khi giao. /goal'
      }
    ],
    downloadPackage: {
      label: 'Tải trọn bộ Skill (.zip)',
      url: '/downloads/skills/video/diorama-25d-story-skill-v2.zip',
      fileName: 'diorama-25d-story-skill-v2.zip',
      sizeLabel: '1.75 MB',
      fileCount: 29,
      includes: [
        'SKILL.md, README.md & 4 tài liệu kỹ thuật (Art, Script, Video Analysis, 10 Pitfalls)',
        'Engine 2.5D diorama-engine.js + three.min.js ngoại tuyến',
        'Font tiếng Việt Be Vietnam Pro (800/900 .woff2)',
        'Nhạc nền piano cảm xúc CC0 + 9 Foley SFX sạch bản quyền',
        'Bộ script build_audio.py, render_diorama.py, check_broadcast.py',
        'Setup 1-click setup_env.ps1, qa_verify.ps1 & starter_scene.html'
      ]
    },
    videoDemo: {
      title: 'Output thực tế: Câu chuyện Thầy giáo Nguyễn Ngọc Ký',
      caption:
        'Video dựng trực tiếp bằng skill diorama-25d-story v2.0 — 6 hồi kể chuyện lịch sử, giọng đọc tiếng Việt, piano CC0 & phụ đề chuẩn vùng an toàn.',
      videoUrl: '/downloads/skills/video/diorama-25d-story-demo.mp4',
      posterUrl: '/downloads/skills/video/diorama-25d-story-poster.webp',
      aspectRatio: '9:16',
      width: 720,
      height: 1280,
      durationLabel: '1:30',
      specsLabel: 'Master 1080×1920 • 30fps BT.709 • -14 LUFS Stereo'
    },
    skillMarkdown: DIORAMA_25D_STORY_SKILL_MD,
    updatedAt: '2026-12-18',
    version: 'v2.0 All-in-One',
    order: 1
  }
];
