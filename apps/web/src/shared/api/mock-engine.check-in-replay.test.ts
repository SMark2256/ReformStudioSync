import { CheckInStatus } from '@reform/shared';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { broadcastToLocalMonitors } from '@/shared/lib/monitor-channel';
import { api } from './client';
import { mockStudioEngine } from './mock-engine';

vi.mock('@/shared/lib/monitor-channel', () => ({ broadcastToLocalMonitors: vi.fn() }));
vi.mock('./demo-mode', () => ({ isDemoMode: () => true }));

describe('TICKET-79 – beolvasások és helyi üdvözlés', () => {
  const barcode = '100001';

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    localStorage.clear();
    mockStudioEngine.resetDatabase();
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('a demóban egyetlen üdvözlés jut a monitorra, a megerősített ismétlés új belépés', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    const first = await api.scanCheckIn({ barcode });
    expect(first.status).toBe(CheckInStatus.SUCCESS);
    expect((await api.scanCheckIn({ barcode })).status).toBe(CheckInStatus.DUPLICATE_SCAN);
    expect(broadcastToLocalMonitors).toHaveBeenCalledTimes(1);
    vi.setSystemTime(Date.now() + 100);
    const forced = await api.scanCheckIn({ barcode, forceDuplicate: true });
    expect(forced.status).toBe(CheckInStatus.SUCCESS);
    expect(forced.checkInId).not.toBe(first.checkInId);
    expect(broadcastToLocalMonitors).toHaveBeenCalledTimes(2);
  });

  it('a tíz másodperc után újraküldött offline puffer sem rögzít új látogatást', () => {
    const items = ['egy', 'ketto'].map((idempotencyKey) => ({
      barcode, idempotencyKey, scannedAt: new Date().toISOString(),
    }));
    const before = mockStudioEngine.getTodayDashboard().arrivalsCount;
    const initial = mockStudioEngine.syncOfflineScans(items);
    vi.setSystemTime(Date.now() + 15_000);
    const repeat = mockStudioEngine.syncOfflineScans(items);
    expect(initial.results.map((r) => r.status)).toEqual(['SUCCESS', 'DUPLICATE_SCAN']);
    expect(repeat.results.map((r) => r.status)).toEqual(['SUCCESS', 'DUPLICATE_SCAN']);
    expect(repeat.results[0].checkInId).toBe(initial.results[0].checkInId);
    expect(mockStudioEngine.getTodayDashboard().arrivalsCount).toBe(before + 1);
    expect(broadcastToLocalMonitors).toHaveBeenCalledTimes(1);
  });
});
