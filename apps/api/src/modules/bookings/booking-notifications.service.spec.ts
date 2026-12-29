import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BookingNotificationsService } from './booking-notifications.service';

/** TICKET-57: a foglalási levelek a kimenő sorba kerülnek, a belépőkód azonnal megy ki. */

const NOW = new Date('2026-11-17T10:00:00.000Z');
const STARTS_AT = new Date('2026-11-18T08:00:00.000Z');
const ENDS_AT = new Date('2026-11-18T08:30:00.000Z');

const guest = {
  id: 'guest-1',
  studioId: 'default-studio',
  firstName: 'Anna',
  lastName: 'Kiss',
  email: 'anna@example.com' as string | null,
};
const booking = {
  id: 'booking-1',
  studioId: 'default-studio',
  guestId: 'guest-1',
  treatmentId: 't-hypoxi',
  startsAt: STARTS_AT,
  endsAt: ENDS_AT,
  createdAt: new Date('2026-11-10T10:00:00.000Z'),
  passWarning: null,
};

function setup(guestRow: typeof guest = guest) {
  const prisma = {
    booking: {
      findMany: vi.fn().mockResolvedValue([booking]),
      findUnique: vi.fn().mockResolvedValue(booking),
      updateMany: vi.fn().mockResolvedValue({ count: 1 }),
    },
    guest: { findUnique: vi.fn().mockResolvedValue(guestRow) },
    bookableTreatment: { findMany: vi.fn().mockResolvedValue([{ id: 't-hypoxi', name: 'Hypoxi Trainer' }]) },
    bookingSettings: { findUnique: vi.fn().mockResolvedValue(null) },
    messageLog: { create: vi.fn().mockResolvedValue({}) },
  };
  const mail = { isConfigured: true, send: vi.fn().mockResolvedValue(undefined) };
  const outbox = { enqueue: vi.fn().mockResolvedValue({}), kick: vi.fn() };
  const config = {
    get: (key: string) => ({ JWT_SECRET: 'test-secret', PUBLIC_WEB_URL: 'https://app.example' })[key],
  };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const service = new BookingNotificationsService(prisma as any, mail as any, outbox as any, config as any);
  return { prisma, mail, outbox, service };
}

describe('BookingNotificationsService — kimenő sor (TICKET-57)', () => {
  let ctx: ReturnType<typeof setup>;

  beforeEach(() => {
    ctx = setup();
  });

  it('a visszaigazolás a sorba kerül a kezelőlinkkel, a küldés rögtön elindul', async () => {
    await ctx.service.sendConfirmation(['booking-1']);

    expect(ctx.outbox.enqueue).toHaveBeenCalledTimes(1);
    const item = ctx.outbox.enqueue.mock.calls[0][0];
    expect(item).toMatchObject({
      guestId: 'guest-1',
      recipientEmail: 'anna@example.com',
      messageType: 'BOOKING_CONFIRMATION',
      expiresAt: ENDS_AT,
    });
    expect(item.email.text).toContain('https://app.example/foglalas/kezeles/');
    expect(ctx.outbox.kick).toHaveBeenCalledTimes(1);
    expect(ctx.mail.send).not.toHaveBeenCalled();
  });

  it('a módosítás a kezelés végéig, a lemondás bármikor kiküldhető', async () => {
    await ctx.service.sendRescheduled('booking-1');
    await ctx.service.sendCancelled('booking-1');
    expect(ctx.outbox.enqueue.mock.calls.map(([item]) => [item.messageType, item.expiresAt])).toEqual([
      ['BOOKING_RESCHEDULED', ENDS_AT],
      ['BOOKING_CANCELLED', null],
    ]);
  });

  it('az emlékeztető legkésőbb a kezdésig mehet ki', async () => {
    await expect(ctx.service.sendDueReminders(NOW)).resolves.toBe(1);
    expect(ctx.outbox.enqueue.mock.calls[0][0]).toMatchObject({
      messageType: 'BOOKING_REMINDER',
      expiresAt: STARTS_AT,
    });
  });

  it('ha az emlékeztető nem került a sorba, a foglalás felszabadul a következő körre', async () => {
    ctx.outbox.enqueue.mockRejectedValue(new Error('adatbázishiba'));
    await expect(ctx.service.sendDueReminders(NOW)).resolves.toBe(0);
    expect(ctx.prisma.booking.updateMany).toHaveBeenLastCalledWith({
      where: { id: 'booking-1', reminderSentAt: NOW },
      data: { reminderSentAt: null },
    });
  });

  it('e-mail cím nélkül nem kerül levél a sorba', async () => {
    const noEmail = setup({ ...guest, email: null });
    await noEmail.service.sendConfirmation(['booking-1']);
    expect(noEmail.outbox.enqueue).not.toHaveBeenCalled();
  });

  it('a belépőkód azonnal megy ki, és a hibája a hívóhoz jut', async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await expect(ctx.service.sendGuestCode(guest as any, '123456', 10)).resolves.toBe('SENT');
    expect(ctx.mail.send).toHaveBeenCalledTimes(1);
    expect(ctx.outbox.enqueue).not.toHaveBeenCalled();

    ctx.mail.send.mockRejectedValue(new Error('SendPulse hiba'));
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await expect(ctx.service.sendGuestCode(guest as any, '123456', 10)).resolves.toBe('FAILED');
  });
});
