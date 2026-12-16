import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ChevronDown, RefreshCw } from 'lucide-react';
import { useAuthContext } from '../../context/useAuthContext';
import { ziweiApiService, type SharedChart } from '../../features/ziwei/services/ziweiApiService';
import { formToBirthInfo } from '../../features/ziwei/engine/share';
import { generateChart } from '../../features/ziwei/engine/algorithm';
import { SCHOOL_DEFAULT_CONFIG } from '../../features/ziwei/engine/school-config';
import { detectPatterns } from '../../features/ziwei/engine/patterns';
import { buildVietnameseChartSummaryText } from '../../features/ziwei/utils/ziweiLocalization';

function splitSummaryLine(content: string): [string, string] | null {
  const bracketSplit = content.indexOf(']: ');
  if (bracketSplit >= 0) {
    return [content.slice(0, bracketSplit + 1), content.slice(bracketSplit + 3)];
  }
  const colonSplit = content.indexOf(': ');
  if (colonSplit >= 0) {
    return [content.slice(0, colonSplit), content.slice(colonSplit + 2)];
  }
  return null;
}

function formatSharedTime(sharedAt: string): string {
  const parsed = new Date(sharedAt);
  return Number.isNaN(parsed.getTime()) ? 'Không rõ' : parsed.toLocaleString('vi-VN');
}

function ChartDetails({ record }: { record: SharedChart }) {
  const lines = useMemo<string[] | null>(() => {
    try {
      const chart = generateChart(formToBirthInfo(record), SCHOOL_DEFAULT_CONFIG);
      return buildVietnameseChartSummaryText(chart, detectPatterns(chart)).split('\n');
    } catch {
      return null;
    }
  }, [record]);

  if (!lines) {
    return (
      <p
        role="alert"
        className="border-t border-rose-200 bg-rose-50 px-5 py-4 text-sm font-medium text-rose-700"
      >
        Không thể lập lá số từ dữ liệu này.
      </p>
    );
  }

  return (
    <div className="border-t border-slate-200 bg-slate-50 p-4 sm:p-5">
      <p className="mb-3 font-semibold text-[#1E293B]">Lá số theo thiết lập mặc định</p>
      {record.unknownTime && (
        <p className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          <AlertTriangle size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-amber-700" />
          <span>Chưa rõ giờ sinh. Lá số dùng giờ giả định và chỉ mang tính tham khảo.</span>
        </p>
      )}
      <div className="mt-3 grid gap-2 text-sm leading-6 xl:grid-cols-2">
        {lines.map((line, index) => {
          if (line.startsWith('=== ') && line.endsWith(' ===')) {
            return (
              <h3
                key={index}
                className="col-span-full mt-3 text-xs font-bold tracking-wide text-slate-700"
              >
                {line.slice(4, -4)}
              </h3>
            );
          }
          const content = line.replace(/^- /, '');
          const parts = splitSummaryLine(content);
          return (
            <p
              key={index}
              className="min-w-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-700 [overflow-wrap:anywhere]"
            >
              {!parts ? (
                content
              ) : (
                <>
                  <strong className="text-[#1E293B]">{parts[0]}</strong> · {parts[1]}
                </>
              )}
            </p>
          );
        })}
      </div>
    </div>
  );
}

const button =
  'inline-flex cursor-pointer items-center justify-center rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-[#1E293B] transition-colors duration-200 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F05A28] disabled:cursor-not-allowed disabled:opacity-50';

interface FetchState {
  key: string;
  records: SharedChart[];
  hasMore: boolean;
  error: boolean;
}

export default function AdminZiweiPage() {
  const { token } = useAuthContext();
  const [page, setPage] = useState(1);
  const [reload, setReload] = useState(0);
  const [expanded, setExpanded] = useState('');
  const [state, setState] = useState<FetchState>({
    key: '',
    records: [],
    hasMore: false,
    error: false,
  });

  const requestKey = token ? `${token}:${page}:${reload}` : '';
  const isLoading = Boolean(requestKey) && state.key !== requestKey;
  const hasError = state.key === requestKey && state.error;
  const records = state.key === requestKey ? state.records : [];
  const hasMore = state.key === requestKey && state.hasMore;

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    const { signal } = controller;
    ziweiApiService
      .listSubmissions(token, page, signal)
      .then((data) => {
        if (!signal.aborted) {
          setState({
            key: requestKey,
            records: Array.isArray(data.records) ? data.records : [],
            hasMore: Boolean(data.hasMore),
            error: false,
          });
        }
      })
      .catch(() => {
        if (!signal.aborted) {
          setState({
            key: requestKey,
            records: [],
            hasMore: false,
            error: true,
          });
        }
      });
    return () => controller.abort();
  }, [token, page, reload, requestKey]);

  const handlePageChange = (nextPage: number) => {
    setExpanded('');
    setPage(nextPage);
  };

  const handleRefresh = () => {
    setExpanded('');
    setReload((value) => value + 1);
  };

  if (!token) return null;
  return (
    <section className="min-w-0 rounded-2xl border border-slate-200 bg-white text-[#1E293B] shadow-xs">
      <header className="flex flex-wrap items-center justify-between gap-3 p-5">
        <div>
          <h2 className="border-l-4 border-[#F05A28] pl-3 text-xl font-bold">Lá số được chia sẻ</h2>
          <p className="mt-2 text-sm text-slate-600">
            Chỉ hiển thị lá số người dùng đồng ý chia sẻ trong 30 ngày qua.
          </p>
        </div>
        <button
          type="button"
          className={button}
          disabled={isLoading}
          onClick={handleRefresh}
        >
          <RefreshCw
            size={16}
            aria-hidden="true"
            className={`mr-2 shrink-0 ${isLoading ? 'animate-spin' : ''}`}
          />
          Làm mới
        </button>
      </header>
      {hasError ? (
        <p
          className="border-t border-rose-200 bg-rose-50/70 p-5 text-sm font-medium text-rose-700"
          role="alert"
        >
          Không tải được danh sách. Hãy thử làm mới.
        </p>
      ) : isLoading ? (
        <p role="status" className="border-t border-slate-200 p-5 text-sm text-slate-600">
          Đang tải…
        </p>
      ) : !records.length ? (
        <p className="border-t border-slate-200 p-5 text-sm text-slate-600">
          Chưa có lá số trên trang này.
        </p>
      ) : (
        records.map((record) => {
          const open = expanded === record._id;
          const time = record.unknownTime
            ? 'Chưa rõ giờ'
            : [record.clockHour, record.clockMinute]
                .map((v) => String(v ?? '0').padStart(2, '0'))
                .join(':');
          const metaLine = [
            record.gender === 'male' ? 'Nam' : 'Nữ',
            record.city || record.province,
          ]
            .filter(Boolean)
            .join(' · ');
          return (
            <article key={record._id} className="border-t border-slate-200">
              <button
                type="button"
                aria-expanded={open}
                onClick={() => setExpanded(open ? '' : record._id)}
                className="grid w-full cursor-pointer grid-cols-[1fr_auto] items-center gap-2 p-5 text-left text-sm transition-colors duration-200 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#F05A28] lg:grid-cols-[1fr_1fr_1fr_auto]"
              >
                <span className="min-w-0 break-words">
                  <strong className="block text-base text-[#1E293B]">
                    {record.name || 'Ẩn danh'}
                  </strong>
                  <span className="text-slate-600">{metaLine}</span>
                </span>
                <span className="col-start-1 lg:col-auto">
                  {record.day}/{record.month}/{record.year} · {time}
                  <span className="block text-slate-600">
                    {record.calendarType === 'lunar'
                      ? record.isLeapMonth
                        ? 'Âm lịch · tháng nhuận'
                        : 'Âm lịch'
                      : 'Dương lịch'}
                  </span>
                </span>
                <span className="col-start-1 text-slate-600 lg:col-auto">
                  Chia sẻ lúc
                  <br />
                  {formatSharedTime(record.sharedAt)}
                </span>
                <ChevronDown
                  size={18}
                  aria-hidden="true"
                  className={`col-start-2 row-start-1 text-slate-500 transition-transform duration-200 lg:col-start-4 ${open ? 'rotate-180' : ''}`}
                />
              </button>
              {open && <ChartDetails record={record} />}
            </article>
          );
        })
      )}
      <footer className="flex items-center justify-center gap-3 border-t border-slate-200 p-4 text-sm">
        <button
          type="button"
          className={button}
          disabled={page === 1 || isLoading}
          onClick={() => handlePageChange(page - 1)}
        >
          Trước
        </button>
        <span className="tabular-nums text-slate-700">Trang {page}</span>
        <button
          type="button"
          className={button}
          disabled={!hasMore || isLoading}
          onClick={() => handlePageChange(page + 1)}
        >
          Sau
        </button>
      </footer>
    </section>
  );
}
