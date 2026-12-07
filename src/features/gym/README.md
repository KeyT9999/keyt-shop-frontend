# KeyT Gym 3D Coach — Pro v3 (`src/features/gym`)

Module huấn luyện viên phòng gym cá nhân hóa trên `taphoakeyt.com/gym` (`/gym/nam` & `/gym/nu`), khớp 1:1 dàn máy **BRTW & Impulse** thực tế, tích hợp mô hình 3D, bản đồ cơ 2D, Double Progression, RIR/RPE, AI Coach biết hành động, đồng bộ đa thiết bị 409-retry và PWA ngoại tuyến.

- **Kill Switch (`src/config/features.ts`)**: `IS_GYM_COACH_ENABLED` (`VITE_ENABLE_GYM_COACH`) và `IS_GYM_PRO_V3_ENABLED` (`VITE_ENABLE_GYM_PRO_V3`).

## Kiến trúc Component & Engine chính
- `components/GymGenderAdvisorPanel.tsx`: Shell 4 tab mobile-first (*Tập Hôm Nay · Thực Đơn · Tiến Độ · Hồ Sơ*), tích hợp Mini Body Map, Live Session Volume, Banner ngoại tuyến & nút đồng bộ lại.
- `components/GymInlineMetricsTools.tsx`: Bảng tích từng hiệp kiểu Hevy/Strong, chấm **RIR (0–4) / RPE (6–10)** 1 chạm, đổi loại hiệp (`Bình thường · Drop set · Superset`), thêm/xóa hiệp kèm Hoàn tác (Undo), đồng hồ nghỉ tự nháy màn hình + rung + âm báo + preset nhanh, Plate Calculator tùy biến theo thanh đòn & bánh tạ phòng tập, và Auto Wake Lock.
- `components/GymMuscleHeatmapCard.tsx`: Bản đồ cơ 2D mặt trước/sau 3 chế độ (**Phục hồi 24–72h · Volume 7 ngày · Nhóm cơ bỏ quên**) + `GymMiniBodyMap`.
- `components/GymProgressChartsSection.tsx`: Nhiệt độ chuyên cần 16 tuần (Activity Heatmap), biểu đồ đường sức mạnh **1RM theo bài** và xu hướng cân nặng.
- `components/GymDataBackupCard.tsx`: Xuất sao lưu JSON, xuất bảng tính CSV (UTF-8 BOM cho Excel), và nhập dữ liệu từ **KeyT JSON / Strong CSV / Hevy CSV** kèm hộp thoại xem trước (`<dialog>`).
- `components/GymProgressHistoryModal.tsx`: Tổng hợp PR/1RM, biểu đồ, lịch sử buổi tập kèm chỉnh sửa & xóa buổi tập (`<dialog>` native, tự tính lại Streak & đồng bộ tombstone).
- `components/GymAiCoachDrawer.tsx`: AI Coach đa luồng (DeepSeek/SiliconFlow/xKiro + fallback) nhận thêm dữ liệu phục hồi cơ & RIR, trả về **Action Cards có cấu trúc** để người dùng duyệt trước khi áp dụng (chỉnh tạ, đổi máy an toàn, deload, cập nhật lịch).
- `components/GymProfileSetupTabView.tsx`: Hồ sơ Nam/Nữ, theo dõi chu kỳ kinh nguyệt, cài đặt Engine tăng tiến, cấu hình thanh đòn/bánh tạ phòng gym và nút cài đặt PWA (`usePwaInstall`).
- `hooks/useGymCoachState.ts`: State cục bộ + đồng bộ Cloud có phát hiện xung đột `409 SYNC_CONFLICT`, merge từng field theo timestamp + tombstone xóa buổi tập, và tự đồng bộ khi có mạng trở lại.
- `utils/gymCycleAndProgressionUtils.ts`: Double Progression thực tế, Warm-up Ramp đa bước, RIR/RPE, Epley 1RM, Plate Calculator tùy biến và Readiness/Chu kỳ.
- `utils/gymMuscleAnalytics.ts` & `utils/gymDataPortability.ts`: Thuật toán phục hồi cơ 24–72h và bộ chuyển đổi JSON/Strong/Hevy CSV thuần TypeScript.
