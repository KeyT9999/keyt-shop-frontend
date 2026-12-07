import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Download, FileSpreadsheet, Upload } from 'lucide-react';
import type { GymClientPersistedState, GymGenderMode } from '../types/gym';
import {
  exportGymHistoryToCsv,
  exportGymStateToJson,
  parseGymImportPayload,
  type GymImportPreviewResult,
} from '../utils/gymDataPortability';

interface GymDataBackupCardProps {
  gender: GymGenderMode;
  state: GymClientPersistedState;
  onApplyImport: (preview: GymImportPreviewResult) => void;
}

function triggerFileDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export default function GymDataBackupCard({
  gender,
  state,
  onApplyImport,
}: GymDataBackupCardProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [preview, setPreview] = useState<GymImportPreviewResult | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string>('');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (preview) {
      if (dialog.showModal) dialog.showModal();
      else dialog.setAttribute('open', '');
    } else if (dialog.open) {
      dialog.close();
    }
  }, [preview]);

  const todayStamp = new Date().toISOString().slice(0, 10);

  const handleExportJson = () => {
    const content = exportGymStateToJson(state);
    triggerFileDownload(
      `keyt-gym-backup-${todayStamp}.json`,
      content,
      'application/json;charset=utf-8'
    );
    setErrorMessage('');
    setStatusMessage('Đã tải xuống bản sao lưu JSON đầy đủ.');
  };

  const handleExportCsv = () => {
    const content = exportGymHistoryToCsv(state.workoutHistory || []);
    triggerFileDownload(
      `keyt-gym-history-${todayStamp}.csv`,
      content,
      'text/csv;charset=utf-8'
    );
    setErrorMessage('');
    setStatusMessage('Đã xuất lịch sử tập luyện ra file CSV (mở được ngay bằng Excel).');
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setErrorMessage('');
    setStatusMessage('');

    try {
      const text = await file.text();
      const parsed = parseGymImportPayload(text, gender);
      setPreview(parsed);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Không thể đọc file tải lên. Vui lòng kiểm tra lại.'
      );
    }
  };

  const handleConfirmImport = () => {
    if (!preview) return;
    onApplyImport(preview);
    setStatusMessage(
      `Đã nhập thành công ${preview.sessions.length} buổi tập (${preview.totalSetsCount} hiệp) từ ${
        preview.format === 'keyt_json'
          ? 'KeyT JSON'
          : preview.format === 'hevy_csv'
            ? 'Hevy CSV'
            : 'Strong CSV'
      }.`
    );
    setPreview(null);
  };

  return (
    <div className="rounded-3xl bg-white border border-slate-200/90 p-4 sm:p-5 shadow-2xs space-y-3">
      <div>
        <h3 className="text-sm font-extrabold text-slate-900">
          Sao lưu &amp; Nhập dữ liệu (JSON · CSV · Strong · Hevy)
        </h3>
        <p className="text-xs text-slate-500 mt-0.5">
          Tự sao lưu toàn bộ lịch tập / PR hoặc mang lịch sử từ Strong và Hevy sang KeyT Gym
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleExportJson}
          className="px-3.5 py-2 rounded-xl bg-[#1E293B] hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <Download size={14} aria-hidden="true" />
          <span>Xuất sao lưu JSON</span>
        </button>

        <button
          type="button"
          onClick={handleExportCsv}
          className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-800 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <FileSpreadsheet size={14} aria-hidden="true" />
          <span>Xuất Excel (CSV)</span>
        </button>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="px-3.5 py-2 rounded-xl bg-orange-50 hover:bg-orange-100 border border-orange-200 text-[#F05A28] text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <Upload size={14} aria-hidden="true" />
          <span>Nhập JSON / Strong / Hevy</span>
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,.csv,application/json,text/csv"
          onChange={(e) => void handleFileChange(e)}
          className="sr-only"
          aria-label="Chọn file sao lưu JSON hoặc CSV từ Strong, Hevy"
        />
      </div>

      {statusMessage && (
        <p
          role="status"
          aria-live="polite"
          className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2 inline-flex items-center gap-1.5"
        >
          <CheckCircle2 size={14} aria-hidden="true" />
          <span>{statusMessage}</span>
        </p>
      )}

      {errorMessage && (
        <p
          role="alert"
          className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2"
        >
          {errorMessage}
        </p>
      )}

      {/* Native <dialog> Import Preview Confirmation */}
      <dialog
        ref={dialogRef}
        aria-labelledby="gym-import-preview-title"
        onCancel={(event) => {
          event.preventDefault();
          setPreview(null);
        }}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-slate-200 bg-white p-5 text-slate-900 shadow-2xl backdrop:bg-slate-900/60"
      >
        {preview && (
          <div className="space-y-3">
            <h1 id="gym-import-preview-title" className="text-base font-black text-slate-900">
              Xác nhận nhập dữ liệu tập luyện
            </h1>
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs space-y-1.5 text-slate-700">
              <div>
                Nguồn phát hiện:{' '}
                <strong className="text-slate-900">
                  {preview.format === 'keyt_json'
                    ? 'KeyT Gym JSON Backup'
                    : preview.format === 'hevy_csv'
                      ? 'Hevy CSV Export'
                      : 'Strong CSV Export'}
                </strong>
              </div>
              <div>
                Số buổi tập: <strong className="text-slate-900">{preview.sessions.length}</strong> ({preview.totalSetsCount} hiệp)
              </div>
              <div>
                Khớp danh mục máy: <strong className="text-emerald-700">{preview.matchedExercisesCount} bài</strong>
              </div>
              <div>
                Khoảng thời gian: <strong className="text-slate-900">{preview.dateRangeLabel}</strong>
              </div>
            </div>

            {preview.warnings.length > 0 && (
              <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-2.5">
                {preview.warnings[0]}
              </p>
            )}

            <p className="text-xs text-slate-500">
              Dữ liệu nhập vào sẽ được gộp an toàn (giữ kỷ lục PR cao nhất và không làm mất lịch sử hiện tại).
            </p>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                autoFocus
                onClick={() => setPreview(null)}
                className="min-h-10 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-800 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleConfirmImport}
                className="min-h-10 px-4 rounded-xl bg-[#F05A28] hover:bg-[#d94d1f] text-xs font-bold text-white cursor-pointer"
              >
                Nhập &amp; Gộp dữ liệu
              </button>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
