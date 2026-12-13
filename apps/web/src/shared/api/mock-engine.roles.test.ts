import { AuthUserDto, Role, toAppError } from '@reform/shared';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useAuthStore } from '@/shared/auth';
import { bookingApi } from './booking-client';
import { api } from './client';
import { mockBookingEngine } from './mock-booking';
import { mockStudioEngine } from './mock-engine';

const staff = (role: Role): AuthUserDto => ({
  id: `${role}-1`,
  studioId: 'default-studio',
  email: `${role.toLowerCase()}@reform.hu`,
  name: role,
  role,
});

const codeOf = (call: () => Promise<unknown>): Promise<string | null> =>
  call().then(
    () => null,
    (err) => toAppError(err).code,
  );

/**
 * Demó módban (API nélkül) a mock ugyanazt engedi, mint az API: a foglalási törzsbeállítás,
 * a bérletsablon, a szolgáltatás, a hosszabbítás és a fagyasztás az adminé.
 */
describe('mock — admin végpontok jogosultsága', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_DEMO_MODE', 'true');
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    localStorage.clear();
    mockStudioEngine.resetDatabase();
    mockBookingEngine.reset();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    useAuthStore.setState({ user: staff(Role.ADMIN) });
  });

  it('a recepciós nem módosítja a foglalási törzsbeállításokat', async () => {
    useAuthStore.setState({ user: staff(Role.RECEPTIONIST) });
    const treatmentId = mockBookingEngine.settingsBundle().treatments[0]!.id;
    for (const call of [
      () => bookingApi.updateSettings({ holdMinutes: 30 }),
      () => bookingApi.reorderTreatments([treatmentId]),
      () => bookingApi.updateTreatment(treatmentId, { isOnline: false }),
      () => bookingApi.upsertHolidayOverride({ dayKey: '2026-12-28', isOpen: false }),
      () => bookingApi.deleteHolidayOverride('2026-12-28'),
    ]) {
      expect(await codeOf(call)).toBe('AUTH.FORBIDDEN');
    }
  });

  it('a recepciós letilthatja a gépet és rögzíthet zárvatartást', async () => {
    useAuthStore.setState({ user: staff(Role.RECEPTIONIST) });
    const resourceId = mockBookingEngine.settingsBundle().resources[0]!.id;
    expect((await bookingApi.updateResource(resourceId, false)).isActive).toBe(false);
    const { closure } = await bookingApi.createClosure({
      startsAt: '2026-12-28T08:00:00.000Z',
      endsAt: '2026-12-28T10:00:00.000Z',
      resourceId,
    });
    expect(await bookingApi.deleteClosure(closure.id)).toEqual({ deletedId: closure.id });
  });

  it('az admin módosítja a foglalási beállításokat', async () => {
    useAuthStore.setState({ user: staff(Role.ADMIN) });
    expect((await bookingApi.updateSettings({ holdMinutes: 30 })).holdMinutes).toBe(30);
  });

  it('a recepciós nem vesz fel bérletsablont, szolgáltatást, és nem hosszabbít, fagyaszt', async () => {
    useAuthStore.setState({ user: staff(Role.RECEPTIONIST) });
    const template = mockStudioEngine.getTemplates()[0]!;
    for (const call of [
      () => api.createPassTemplate({ name: 'X', type: template.type, totalPasses: 5, durationDays: 30, price: 1000 }),
      () => api.updatePassTemplate(template.id, { price: 2000 }),
      () => api.createService({ name: 'X', category: mockStudioEngine.getServices()[0]!.category, durationMinutes: 30, priceHuf: 1000 }),
      () => api.extendPass('pass-1', 7, 'teszt'),
      () => api.toggleFreezePass('pass-1', 'teszt'),
    ]) {
      expect(await codeOf(call)).toBe('AUTH.FORBIDDEN');
    }
  });
});
