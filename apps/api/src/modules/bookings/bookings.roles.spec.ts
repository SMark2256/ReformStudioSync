/* eslint-disable @typescript-eslint/no-explicit-any */
import type { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthUserDto, Role } from '@reform/shared';
import { describe, expect, it } from 'vitest';
import { RolesGuard } from '../../common/roles.guard';
import { BookingsController } from './bookings.controller';

/** A foglalási beállítások jogosultsága: a törzsbeállítás az adminé, a napi munka a recepcióé is. */

const user = (role: Role): AuthUserDto => ({
  id: `${role}-1`,
  studioId: 'default-studio',
  email: `${role.toLowerCase()}@reformstudio.hu`,
  name: role,
  role,
});

const contextFor = (handler: string, role: Role): ExecutionContext =>
  ({
    getHandler: () => (BookingsController.prototype as any)[handler],
    getClass: () => BookingsController,
    switchToHttp: () => ({ getRequest: () => ({ user: user(role) }) }),
  }) as unknown as ExecutionContext;

const guard = new RolesGuard(new Reflector());

/** `true`, ha a szerepkör eléri a végpontot; a tiltás kódja, ha nem. */
function access(handler: string, role: Role): true | string {
  try {
    return guard.canActivate(contextFor(handler, role)) as true;
  } catch (err) {
    return (err as { code?: string }).code ?? 'ismeretlen';
  }
}

/** Nyitvatartás és szabályok, kezelések sorrendje és beállítása, munkaszüneti napok. */
const ADMIN_ONLY = ['updateSettings', 'reorder', 'updateTreatment', 'upsertHoliday', 'deleteHoliday'];

/** Zárvatartás, gépletiltás és a napi foglalási műveletek. */
const STAFF = [
  'createClosure',
  'deleteClosure',
  'updateResource',
  'calendar',
  'availability',
  'create',
  'settings',
  'reschedule',
  'cancel',
  'setStatus',
  'audit',
  'listWaitlist',
  'joinWaitlist',
  'cancelWaitlist',
  'syncStatus',
  'retrySync',
];

describe('foglalási végpontok jogosultsága', () => {
  it('a vezérlő a JWT és a szerepkör-guard mögött van', () => {
    const guards = Reflect.getMetadata('__guards__', BookingsController);
    expect(guards).toContain(RolesGuard);
  });

  it.each(ADMIN_ONLY)('%s: a recepciós 403-at kap, az admin eléri', (handler) => {
    expect(typeof (BookingsController.prototype as any)[handler]).toBe('function');
    expect(access(handler, Role.RECEPTIONIST)).toBe('AUTH.FORBIDDEN');
    expect(access(handler, Role.ADMIN)).toBe(true);
  });

  it.each(STAFF)('%s: a recepciós és az admin is eléri', (handler) => {
    expect(typeof (BookingsController.prototype as any)[handler]).toBe('function');
    expect(access(handler, Role.RECEPTIONIST)).toBe(true);
    expect(access(handler, Role.ADMIN)).toBe(true);
  });
});
