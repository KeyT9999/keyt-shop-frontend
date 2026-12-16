import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import AdminZiweiPage from './AdminZiweiPage';
import { ziweiApiService, type SharedChart } from '../../features/ziwei/services/ziweiApiService';

vi.mock('../../context/useAuthContext', () => ({
  useAuthContext: () => ({ token: 'admin-token' }),
}));

const SAMPLE_RECORD: SharedChart = {
  _id: 'sub-1',
  name: 'Nguyễn Văn A',
  gender: 'male',
  year: '1998',
  month: '6',
  day: '15',
  clockHour: '9',
  clockMinute: '30',
  unknownTime: false,
  province: 'Miền Bắc',
  city: 'Hà Nội',
  longitude: 105.85,
  utcOffsetMinutes: 420,
  calendarType: 'solar',
  isLeapMonth: false,
  sharedAt: '2026-12-15T10:00:00.000Z',
};

describe('AdminZiweiPage', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('loads shared submissions, expands chart summary cleanly, and paginates', async () => {
    const listSpy = vi
      .spyOn(ziweiApiService, 'listSubmissions')
      .mockResolvedValueOnce({ records: [SAMPLE_RECORD], hasMore: true })
      .mockResolvedValueOnce({ records: [], hasMore: false });

    render(<AdminZiweiPage />);

    expect(await screen.findByText('Nguyễn Văn A')).toBeTruthy();
    expect(screen.getByText(/15\/6\/1998 · 09:30/)).toBeTruthy();

    const toggle = screen.getByRole('button', { name: /Nguyễn Văn A/i });
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');

    // Verify palace labels keep [Đại hạn: X–Y tuổi] intact inside the <strong> heading
    const strongLabels = Array.from(document.querySelectorAll('strong')).map(
      (el) => el.textContent || ''
    );
    const mingLabel = strongLabels.find((text) => text.includes('★Cung Mệnh'));
    expect(mingLabel).toBeDefined();
    expect(mingLabel).toMatch(/\[Đại hạn: \d+–\d+ tuổi\]$/);

    // Navigate to page 2
    fireEvent.click(screen.getByRole('button', { name: 'Sau' }));
    await waitFor(() => expect(listSpy).toHaveBeenCalledWith('admin-token', 2, expect.any(AbortSignal)));
    expect(await screen.findByText('Chưa có lá số trên trang này.')).toBeTruthy();
  });

  it('renders error alert when API fails and allows retry', async () => {
    const listSpy = vi
      .spyOn(ziweiApiService, 'listSubmissions')
      .mockRejectedValueOnce(new Error('network error'))
      .mockResolvedValueOnce({
        records: [{ ...SAMPLE_RECORD, _id: 'sub-2', name: '', unknownTime: true }],
        hasMore: false,
      });

    render(<AdminZiweiPage />);

    expect(await screen.findByRole('alert')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Làm mới' }));

    expect(await screen.findByText('Ẩn danh')).toBeTruthy();
    expect(screen.getByText(/Chưa rõ giờ/)).toBeTruthy();
    expect(listSpy).toHaveBeenCalledTimes(2);
  });
});
