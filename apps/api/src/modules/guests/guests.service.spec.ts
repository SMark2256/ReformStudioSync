import {
  CheckInStatus,
  GUEST_ARRIVALS_LIMIT,
  MEMBERSHIP_ARRIVAL_PASS_NAME,
  Role,
  VisitType,
} from '@reform/shared';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GuestsService } from './guests.service';

const STUDIO = 'default-studio';
const staff = { id: 'staff-1', name: 'Kiss Réka' };
const hypoxiPass = {
  id: 'pass-hypoxi',
  studioId: STUDIO,
  guestId: 'guest-1',
  passTemplateId: 'tpl-hypoxi',
  serviceId: 'srv-hypoxi',
  type: 'OCCASION_BASED',
  totalPasses: 10,
  remainingPasses: 9,
  startDate: new Date('2026-11-01T09:00:00.000Z'),
  expirationDate: new Date('2026-12-31T22:59:59.000Z'),
  isActive: true,
  isFrozen: false,
  frozenAt: null,
  cancelledAt: null,
  createdAt: new Date('2026-11-01T09:00:00.000Z'),
  passTemplate: {
    name: '10 Alkalmas Hypoxi Bérlet',
    serviceId: 'srv-hypoxi',
    service: { name: 'Hypoxi' },
  },
  service: { name: 'Hypoxi' },
};
const circuitPass = {
  ...hypoxiPass,
  id: 'pass-circuit',
  passTemplateId: 'tpl-circuit',
  serviceId: null,
  type: 'TIME_BASED',
  totalPasses: null,
  remainingPasses: null,
  passTemplate: { name: 'Havi Köredzés Bérlet', serviceId: null, service: null },
  service: null,
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const checkIn = (overrides: Record<string, any>) => ({
  studioId: STUDIO,
  guestId: 'guest-1',
  guestPassId: null,
  guestPass: null,
  userId: staff.id,
  user: staff,
  visitType: 'CIRCUIT_TRAINING',
  status: 'SUCCESS',
  reason: null,
  passUsage: null,
  ...overrides,
});

describe('GuestsService — belépések a vendégadatlapon (TICKET-40)', () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let prismaMock: any;
  let service: GuestsService;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const givenGuest = (checkIns: any[]) => {
    prismaMock.guest.findFirst.mockResolvedValue({
      id: 'guest-1',
      studioId: STUDIO,
      barcode: '100002',
      firstName: 'Dóra',
      lastName: 'Horváth',
      email: null,
      phone: null,
      birthDate: null,
      nameDay: null,
      status: 'ACTIVE',
      notes: null,
      isActive: true,
      createdAt: new Date('2026-10-01T09:00:00.000Z'),
      updatedAt: new Date('2026-10-01T09:00:00.000Z'),
      passes: [],
      checkIns,
    });
  };

  beforeEach(() => {
    prismaMock = { guest: { findFirst: vi.fn() } };
    const financeMock = { ensureDuesForGuest: vi.fn().mockResolvedValue(undefined) };
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    service = new GuestsService(prismaMock as any, financeMock as any, {} as any);
  });

  it('a lekérés a beléptetési naplót kéri, legújabb elöl, korlátozva, dupla beolvasás nélkül', async () => {
    givenGuest([]);
    await service.findOne('guest-1', STUDIO);

    // Az első hívás a stúdió-ellenőrzés, a második a teljes lekérdezés.
    const { include } = prismaMock.guest.findFirst.mock.calls[1][0];
    expect(include.checkIns).toMatchObject({
      where: { status: { not: 'DUPLICATE_SCAN' } },
      orderBy: { createdAt: 'desc' },
      take: GUEST_ARRIVALS_LIMIT,
    });
    expect(include.checkIns.include).toMatchObject({
      user: true,
      passUsage: { include: { service: true } },
    });
  });

  it('kezelés, tagsággal és időalapú bérlettel történt köredzés, sztornó és elutasítás leképezése', async () => {
    givenGuest([
      checkIn({
        id: 'chk-treatment',
        createdAt: new Date('2026-11-10T08:00:00.000Z'),
        visitType: 'TREATMENT',
        guestPassId: hypoxiPass.id,
        guestPass: hypoxiPass,
        reason: 'Kezelés: Hypoxi',
        passUsage: { service: { name: 'Hypoxi' } },
      }),
      checkIn({
        id: 'chk-membership',
        createdAt: new Date('2026-11-11T07:30:00.000Z'),
      }),
      checkIn({
        id: 'chk-circuit-pass',
        createdAt: new Date('2026-11-09T16:00:00.000Z'),
        guestPassId: circuitPass.id,
        guestPass: circuitPass,
      }),
      checkIn({
        id: 'chk-voided',
        createdAt: new Date('2026-11-08T10:00:00.000Z'),
        visitType: 'TREATMENT',
        status: 'CANCELLED',
        guestPassId: hypoxiPass.id,
        guestPass: hypoxiPass,
        reason: 'Recepciós sztornó: Téves beléptetés',
        passUsage: { service: { name: 'Hypoxi' } },
      }),
      checkIn({
        id: 'chk-denied',
        createdAt: new Date('2026-11-07T10:00:00.000Z'),
        status: 'DENIED',
        guestPassId: hypoxiPass.id,
        guestPass: hypoxiPass,
        reason: 'Nincs érvényes bérlet.',
      }),
    ]);

    const guest = await service.findOne('guest-1', STUDIO);

    expect(guest.arrivals?.map((a) => a.id)).toEqual([
      'chk-membership',
      'chk-treatment',
      'chk-circuit-pass',
      'chk-voided',
      'chk-denied',
    ]);
    const byId = Object.fromEntries((guest.arrivals ?? []).map((a) => [a.id, a]));

    expect(byId['chk-treatment']).toEqual({
      id: 'chk-treatment',
      occurredAt: '2026-11-10T08:00:00.000Z',
      visitType: VisitType.TREATMENT,
      serviceName: 'Hypoxi',
      guestPassId: hypoxiPass.id,
      passName: '10 Alkalmas Hypoxi Bérlet',
      staffName: 'Kiss Réka',
      status: CheckInStatus.SUCCESS,
      reason: null,
    });
    expect(byId['chk-membership']).toMatchObject({
      visitType: VisitType.CIRCUIT_TRAINING,
      serviceName: null,
      guestPassId: null,
      passName: MEMBERSHIP_ARRIVAL_PASS_NAME,
      status: CheckInStatus.SUCCESS,
    });
    expect(byId['chk-circuit-pass']).toMatchObject({
      guestPassId: circuitPass.id,
      passName: 'Havi Köredzés Bérlet',
      status: CheckInStatus.SUCCESS,
    });
    expect(byId['chk-voided']).toMatchObject({
      status: CheckInStatus.CANCELLED,
      reason: 'Recepciós sztornó: Téves beléptetés',
      serviceName: 'Hypoxi',
    });
    // Elutasításnál a napló a legutóbbi bérletet jegyzi, szolgáltatás nem történt.
    expect(byId['chk-denied']).toMatchObject({
      status: CheckInStatus.DENIED,
      reason: 'Nincs érvényes bérlet.',
      serviceName: null,
      passName: '10 Alkalmas Hypoxi Bérlet',
    });
  });

  it('a dupla beolvasás nem belépés, és a rögzítő hiányában a recepció a rögzítő', async () => {
    givenGuest([
      checkIn({
        id: 'chk-dup',
        createdAt: new Date('2026-11-11T07:30:05.000Z'),
        status: 'DUPLICATE_SCAN',
      }),
      checkIn({
        id: 'chk-ok',
        createdAt: new Date('2026-11-11T07:30:00.000Z'),
        user: null,
      }),
    ]);

    const guest = await service.findOne('guest-1', STUDIO);

    expect(guest.arrivals?.map((a) => a.id)).toEqual(['chk-ok']);
    expect(guest.arrivals?.[0].staffName).toBe('Recepciós Munkatárs');
  });
});

describe('GuestsService — vendég lekérése, stúdió-ellenőrzéssel', () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let prismaMock: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let financeMock: any;
  let service: GuestsService;

  const fullGuest = {
    id: 'guest-1',
    studioId: STUDIO,
    barcode: '100002',
    firstName: 'Dóra',
    lastName: 'Horváth',
    email: null,
    phone: null,
    birthDate: null,
    nameDay: null,
    status: 'ACTIVE',
    notes: null,
    isActive: true,
    createdAt: new Date('2026-10-01T09:00:00.000Z'),
    updatedAt: new Date('2026-10-01T09:00:00.000Z'),
    passes: [],
    memberships: [
      {
        id: 'mem-1',
        studioId: STUDIO,
        guestId: 'guest-1',
        serviceId: null,
        service: null,
        monthlyFeeHuf: 15000,
        startDate: new Date('2026-10-01T00:00:00.000Z'),
        dueDay: 1,
        status: 'ACTIVE',
        pausedAt: null,
        terminatedAt: null,
        resumedAt: null,
        createdAt: new Date('2026-10-01T09:00:00.000Z'),
        dues: [
          {
            id: 'due-potolt',
            membershipId: 'mem-1',
            period: '2026-12',
            dueDate: new Date('2026-12-01T00:00:00.000Z'),
            amountHuf: 15000,
            paidAmountHuf: 0,
            status: 'PENDING',
            createdAt: new Date('2026-12-13T09:00:00.000Z'),
          },
        ],
      },
    ],
  };

  beforeEach(() => {
    prismaMock = {
      guest: {
        // Csak a saját stúdió vendégét találja meg, mint az éles szűrő.
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        findFirst: vi.fn(({ where, select }: any) =>
          Promise.resolve(
            where.id === 'guest-1' && where.studioId === STUDIO
              ? select
                ? { id: 'guest-1' }
                : fullGuest
              : null,
          ),
        ),
      },
    };
    financeMock = { ensureDuesForGuest: vi.fn().mockResolvedValue(1) };
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    service = new GuestsService(prismaMock as any, financeMock as any, {} as any);
  });

  it('a saját stúdió vendégénél a díjtételek pótlása a teljes lekérdezés előtt fut, és látszik', async () => {
    const guest = await service.findOne('guest-1', STUDIO);

    expect(prismaMock.guest.findFirst).toHaveBeenNthCalledWith(1, {
      where: { id: 'guest-1', studioId: STUDIO },
      select: { id: true },
    });
    expect(financeMock.ensureDuesForGuest).toHaveBeenCalledWith('guest-1');
    const [checkOrder, fetchOrder] = prismaMock.guest.findFirst.mock.invocationCallOrder;
    const [ensureOrder] = financeMock.ensureDuesForGuest.mock.invocationCallOrder;
    expect(checkOrder).toBeLessThan(ensureOrder);
    expect(ensureOrder).toBeLessThan(fetchOrder);
    expect(guest.memberships?.[0].dues.map((d) => d.id)).toEqual(['due-potolt']);
  });

  it('idegen stúdió vendégénél 404, és díjtétel sem pótlódik', async () => {
    await expect(service.findOne('guest-1', 'other-studio')).rejects.toMatchObject({
      code: 'GUEST.NOT_FOUND',
      status: 404,
    });
    expect(financeMock.ensureDuesForGuest).not.toHaveBeenCalled();
  });

  it('nem létező vendégnél ugyanaz a 404, pótlás nélkül', async () => {
    await expect(service.findOne('nincs-ilyen', STUDIO)).rejects.toMatchObject({
      code: 'GUEST.NOT_FOUND',
      status: 404,
    });
    expect(financeMock.ensureDuesForGuest).not.toHaveBeenCalled();
  });

  it('a bérletlista is a stúdió-ellenőrzésen megy át', async () => {
    await expect(service.findGuestPasses('guest-1', 'other-studio')).rejects.toMatchObject({
      code: 'GUEST.NOT_FOUND',
      status: 404,
    });
    expect(financeMock.ensureDuesForGuest).not.toHaveBeenCalled();
  });
});

describe('GuestsService — mérés rögzítése, stúdió-ellenőrzéssel', () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let prismaMock: any;
  let service: GuestsService;

  const created = {
    id: 'ms-new',
    guestId: 'guest-1',
    recordedById: staff.id,
    measuredAt: new Date('2026-11-10T09:00:00.000Z'),
    weightKg: 70,
    recordedBy: staff,
  };

  beforeEach(() => {
    prismaMock = {
      guest: {
        // Csak a saját stúdió vendégét találja meg, mint az éles szűrő.
        findFirst: vi.fn(({ where }) =>
          Promise.resolve(
            where.id === 'guest-1' && where.studioId === STUDIO ? { id: 'guest-1' } : null,
          ),
        ),
      },
      measurement: { create: vi.fn().mockResolvedValue(created) },
    };
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    service = new GuestsService(prismaMock as any, {} as any, {} as any);
  });

  it('a saját stúdió vendégéhez rögzíthető a mérés', async () => {
    const res = await service.addMeasurement('guest-1', { weightKg: 70 }, STUDIO, staff.id);

    expect(prismaMock.guest.findFirst).toHaveBeenCalledWith({
      where: { id: 'guest-1', studioId: STUDIO },
      select: { id: true },
    });
    expect(prismaMock.measurement.create).toHaveBeenCalledTimes(1);
    expect(res).toMatchObject({ id: 'ms-new', guestId: 'guest-1', weightKg: 70 });
  });

  it('idegen stúdió vendégéhez nem rögzíthető: 404, és mérés nem jön létre', async () => {
    await expect(
      service.addMeasurement('guest-1', { weightKg: 70 }, 'other-studio', staff.id),
    ).rejects.toMatchObject({ code: 'GUEST.NOT_FOUND', status: 404 });
    expect(prismaMock.measurement.create).not.toHaveBeenCalled();
  });

  it('nem létező vendégnél ugyanaz a 404', async () => {
    await expect(
      service.addMeasurement('nincs-ilyen', { weightKg: 70 }, STUDIO, staff.id),
    ).rejects.toMatchObject({ code: 'GUEST.NOT_FOUND', status: 404 });
    expect(prismaMock.measurement.create).not.toHaveBeenCalled();
  });
});

// Csak a saját stúdió vendégét találja meg, mint az éles szűrő.
const guestFindFirstInStudio = () =>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  vi.fn(({ where }: any) =>
    Promise.resolve(
      where.id === 'guest-1' && where.studioId === STUDIO ? { id: 'guest-1' } : null,
    ),
  );

const guestRow = { id: 'guest-1', studioId: STUDIO, lastName: 'Horváth', firstName: 'Dóra' };

const pendingDoc = {
  id: 'doc-1',
  guestId: 'guest-1',
  documentType: 'GDPR_CONSENT',
  title: 'Adatkezelési nyilatkozat',
  contentText: 'Szöveg',
  fieldsJson: null,
  signatureDataUrl: null,
  signedAt: null,
  status: 'PENDING_SIGNATURE',
  createdAt: new Date('2026-11-10T09:00:00.000Z'),
  guest: guestRow,
};

describe('GuestsService — fotó mentése, stúdió-ellenőrzéssel', () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let prismaMock: any;
  let service: GuestsService;
  const dto = { fileUrl: 'data:image/webp;base64,AAAA', compressedSizeBytes: 1000 };

  beforeEach(() => {
    prismaMock = {
      guest: { findFirst: guestFindFirstInStudio() },
      service: {
        // Csak a saját stúdió kezelését találja meg, mint az éles szűrő.
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        findFirst: vi.fn(({ where }: any) =>
          Promise.resolve(
            where.id === 'srv-hypoxi' && where.studioId === STUDIO ? { id: 'srv-hypoxi' } : null,
          ),
        ),
      },
      guestPhoto: {
        create: vi.fn().mockResolvedValue({
          id: 'ph-new',
          guestId: 'guest-1',
          serviceId: null,
          service: null,
          takenAt: new Date('2026-11-10T09:00:00.000Z'),
          fileUrl: dto.fileUrl,
          mimeType: 'image/webp',
          originalSizeBytes: 0,
          compressedSizeBytes: 1000,
          width: 0,
          height: 0,
          visibilityRole: 'RECEPTIONIST',
          note: null,
        }),
      },
    };
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    service = new GuestsService(prismaMock as any, {} as any, {} as any);
  });

  it('a saját stúdió vendégéhez menthető a fotó', async () => {
    const res = await service.addPhoto('guest-1', dto, STUDIO);

    expect(prismaMock.guest.findFirst).toHaveBeenCalledWith({
      where: { id: 'guest-1', studioId: STUDIO },
      select: { id: true },
    });
    expect(prismaMock.guestPhoto.create).toHaveBeenCalledTimes(1);
    expect(res).toMatchObject({ id: 'ph-new', guestId: 'guest-1' });
  });

  it('idegen stúdió vendégéhez nem menthető: 404, és fotó nem jön létre', async () => {
    await expect(service.addPhoto('guest-1', dto, 'other-studio')).rejects.toMatchObject({
      code: 'GUEST.NOT_FOUND',
      status: 404,
    });
    expect(prismaMock.guestPhoto.create).not.toHaveBeenCalled();
  });

  it('nem létező vendégnél ugyanaz a 404', async () => {
    await expect(service.addPhoto('nincs-ilyen', dto, STUDIO)).rejects.toMatchObject({
      code: 'GUEST.NOT_FOUND',
      status: 404,
    });
    expect(prismaMock.guestPhoto.create).not.toHaveBeenCalled();
  });

  it('kezelés nélkül nincs kezelés-ellenőrzés', async () => {
    await service.addPhoto('guest-1', dto, STUDIO);

    expect(prismaMock.service.findFirst).not.toHaveBeenCalled();
    expect(prismaMock.guestPhoto.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ serviceId: null }) }),
    );
  });

  it('a saját stúdió kezelésével menthető a fotó', async () => {
    await service.addPhoto('guest-1', { ...dto, serviceId: 'srv-hypoxi' }, STUDIO);

    expect(prismaMock.service.findFirst).toHaveBeenCalledWith({
      where: { id: 'srv-hypoxi', studioId: STUDIO },
      select: { id: true },
    });
    expect(prismaMock.guestPhoto.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ serviceId: 'srv-hypoxi' }) }),
    );
  });

  it('idegen stúdió kezelésével nem menthető: 404, és fotó nem jön létre', async () => {
    prismaMock.service.findFirst.mockResolvedValue(null);

    await expect(
      service.addPhoto('guest-1', { ...dto, serviceId: 'srv-idegen' }, STUDIO),
    ).rejects.toMatchObject({ code: 'COMMON.NOT_FOUND', status: 404 });
    expect(prismaMock.service.findFirst).toHaveBeenCalledWith({
      where: { id: 'srv-idegen', studioId: STUDIO },
      select: { id: true },
    });
    expect(prismaMock.guestPhoto.create).not.toHaveBeenCalled();
  });

  it('ismeretlen kezelésnél ugyanaz a 404', async () => {
    await expect(
      service.addPhoto('guest-1', { ...dto, serviceId: 'nincs-ilyen' }, STUDIO),
    ).rejects.toMatchObject({ code: 'COMMON.NOT_FOUND', status: 404 });
    expect(prismaMock.guestPhoto.create).not.toHaveBeenCalled();
  });
});

describe('GuestsService — dokumentum létrehozása, stúdió-ellenőrzéssel', () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let prismaMock: any;
  let service: GuestsService;
  const dto = {
    documentType: 'GDPR_CONSENT',
    title: 'Adatkezelési nyilatkozat',
    contentText: 'Szöveg',
  } as const;

  beforeEach(() => {
    prismaMock = {
      guest: { findFirst: guestFindFirstInStudio() },
      guestDocument: { create: vi.fn().mockResolvedValue(pendingDoc) },
    };
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    service = new GuestsService(prismaMock as any, {} as any, {} as any);
  });

  it('a saját stúdió vendégéhez létrehozható a dokumentum', async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const res = await service.createDocument('guest-1', dto as any, STUDIO);

    expect(prismaMock.guest.findFirst).toHaveBeenCalledWith({
      where: { id: 'guest-1', studioId: STUDIO },
      select: { id: true },
    });
    expect(prismaMock.guestDocument.create).toHaveBeenCalledTimes(1);
    expect(res).toMatchObject({ id: 'doc-1', guestId: 'guest-1', guestName: 'Horváth Dóra' });
  });

  it('idegen stúdió vendégéhez nem hozható létre: 404, és dokumentum nem jön létre', async () => {
    await expect(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      service.createDocument('guest-1', dto as any, 'other-studio'),
    ).rejects.toMatchObject({ code: 'GUEST.NOT_FOUND', status: 404 });
    expect(prismaMock.guestDocument.create).not.toHaveBeenCalled();
  });

  it('nem létező vendégnél ugyanaz a 404', async () => {
    await expect(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      service.createDocument('nincs-ilyen', dto as any, STUDIO),
    ).rejects.toMatchObject({ code: 'GUEST.NOT_FOUND', status: 404 });
    expect(prismaMock.guestDocument.create).not.toHaveBeenCalled();
  });
});

describe('GuestsService — aláírásra váró dokumentumok, stúdióra szűrve', () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let prismaMock: any;
  let service: GuestsService;

  beforeEach(() => {
    prismaMock = {
      guestDocument: {
        // Csak a saját stúdió vendégeinek dokumentumait adja vissza, mint az éles szűrő.
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        findMany: vi.fn(({ where }: any) =>
          Promise.resolve(where.guest?.studioId === STUDIO ? [pendingDoc] : []),
        ),
      },
    };
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    service = new GuestsService(prismaMock as any, {} as any, {} as any);
  });

  it('a saját stúdió vendégeinek váró dokumentumai jönnek', async () => {
    const res = await service.listPendingDocuments(STUDIO);

    expect(prismaMock.guestDocument.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { status: 'PENDING_SIGNATURE', guest: { studioId: STUDIO } },
      }),
    );
    expect(res).toHaveLength(1);
    expect(res[0]).toMatchObject({ id: 'doc-1', guestName: 'Horváth Dóra' });
  });

  it('idegen stúdió dokumentumai nem jönnek', async () => {
    await expect(service.listPendingDocuments('other-studio')).resolves.toEqual([]);
  });
});

describe('GuestsService — dokumentum aláírása, stúdió-ellenőrzéssel', () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let prismaMock: any;
  let service: GuestsService;
  const dto = { signatureDataUrl: 'data:image/png;base64,AAAA' };

  beforeEach(() => {
    prismaMock = {
      guestDocument: {
        // Csak a saját stúdió vendégének dokumentumát találja meg, mint az éles szűrő.
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        findFirst: vi.fn(({ where }: any) =>
          Promise.resolve(
            where.id === 'doc-1' && where.guest?.studioId === STUDIO ? pendingDoc : null,
          ),
        ),
        update: vi.fn().mockResolvedValue({
          ...pendingDoc,
          signatureDataUrl: dto.signatureDataUrl,
          signedAt: new Date('2026-11-10T10:00:00.000Z'),
          status: 'SIGNED',
        }),
      },
    };
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    service = new GuestsService(prismaMock as any, {} as any, {} as any);
  });

  it('a saját stúdió vendégének dokumentuma aláírható', async () => {
    const res = await service.signDocument('doc-1', dto, STUDIO);

    expect(prismaMock.guestDocument.findFirst).toHaveBeenCalledWith({
      where: { id: 'doc-1', guest: { studioId: STUDIO } },
      include: { guest: true },
    });
    expect(prismaMock.guestDocument.update).toHaveBeenCalledTimes(1);
    expect(res).toMatchObject({ id: 'doc-1', status: 'SIGNED' });
  });

  it('idegen stúdió dokumentuma nem írható alá: 404, és nincs módosítás', async () => {
    await expect(service.signDocument('doc-1', dto, 'other-studio')).rejects.toMatchObject({
      code: 'GUEST.DOCUMENT_NOT_FOUND',
      status: 404,
    });
    expect(prismaMock.guestDocument.update).not.toHaveBeenCalled();
  });

  it('nem létező dokumentumnál ugyanaz a 404', async () => {
    await expect(service.signDocument('nincs-ilyen', dto, STUDIO)).rejects.toMatchObject({
      code: 'GUEST.DOCUMENT_NOT_FOUND',
      status: 404,
    });
    expect(prismaMock.guestDocument.update).not.toHaveBeenCalled();
  });
});

describe('GuestsService — belső megjegyzés, stúdió-ellenőrzéssel', () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let prismaMock: any;
  let service: GuestsService;
  const dto = { content: 'Térdfájdalom, kíméletes program.' };

  beforeEach(() => {
    prismaMock = {
      guest: { findFirst: guestFindFirstInStudio() },
      guestNote: {
        create: vi.fn().mockResolvedValue({
          id: 'note-new',
          guestId: 'guest-1',
          authorId: staff.id,
          author: staff,
          content: dto.content,
          createdAt: new Date('2026-11-10T09:00:00.000Z'),
        }),
      },
    };
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    service = new GuestsService(prismaMock as any, {} as any, {} as any);
  });

  it('a saját stúdió vendégéhez rögzíthető a megjegyzés', async () => {
    const res = await service.addInternalNote('guest-1', dto, STUDIO, staff.id);

    expect(prismaMock.guest.findFirst).toHaveBeenCalledWith({
      where: { id: 'guest-1', studioId: STUDIO },
      select: { id: true },
    });
    expect(prismaMock.guestNote.create).toHaveBeenCalledTimes(1);
    expect(res).toMatchObject({ id: 'note-new', guestId: 'guest-1', authorName: staff.name });
  });

  it('idegen stúdió vendégéhez nem rögzíthető: 404, és megjegyzés nem jön létre', async () => {
    await expect(
      service.addInternalNote('guest-1', dto, 'other-studio', staff.id),
    ).rejects.toMatchObject({ code: 'GUEST.NOT_FOUND', status: 404 });
    expect(prismaMock.guestNote.create).not.toHaveBeenCalled();
  });

  it('nem létező vendégnél ugyanaz a 404', async () => {
    await expect(
      service.addInternalNote('nincs-ilyen', dto, STUDIO, staff.id),
    ).rejects.toMatchObject({ code: 'GUEST.NOT_FOUND', status: 404 });
    expect(prismaMock.guestNote.create).not.toHaveBeenCalled();
  });
});

describe('GuestsService — mérés törlése (TICKET-8)', () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let prismaMock: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let txMock: any;
  let service: GuestsService;

  const admin = { id: 'admin-1', studioId: STUDIO, email: 'admin@x.hu', name: 'Admin', role: Role.ADMIN };
  const recorder = { id: staff.id, studioId: STUDIO, email: 'reka@x.hu', name: staff.name, role: Role.RECEPTIONIST };
  const otherStaff = { id: 'staff-2', studioId: STUDIO, email: 'anna@x.hu', name: 'Nagy Anna', role: Role.RECEPTIONIST };
  const measurement = {
    id: 'ms-1',
    guestId: 'guest-1',
    recordedById: staff.id,
    measuredAt: new Date('2026-11-10T09:00:00.000Z'),
  };

  beforeEach(() => {
    txMock = {
      measurement: { delete: vi.fn().mockResolvedValue(measurement) },
      auditLog: { create: vi.fn().mockResolvedValue({}) },
    };
    prismaMock = {
      measurement: { findFirst: vi.fn().mockResolvedValue(measurement) },
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      $transaction: vi.fn((cb: (tx: any) => unknown) => cb(txMock)),
    };
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    service = new GuestsService(prismaMock as any, {} as any, {} as any);
  });

  it('a rögzítő munkatárs törölheti, a törlés naplózódik', async () => {
    const res = await service.deleteMeasurement('guest-1', 'ms-1', recorder);

    expect(res).toEqual({ deletedId: 'ms-1' });
    expect(prismaMock.measurement.findFirst).toHaveBeenCalledWith({
      where: { id: 'ms-1', guestId: 'guest-1', guest: { studioId: STUDIO } },
    });
    expect(txMock.measurement.delete).toHaveBeenCalledWith({ where: { id: 'ms-1' } });
    expect(txMock.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        studioId: STUDIO,
        userId: recorder.id,
        action: 'MEASUREMENT_DELETED',
        entityType: 'Measurement',
        entityId: 'ms-1',
      }),
    });
  });

  it('adminisztrátor más által rögzített mérést is törölhet', async () => {
    await expect(service.deleteMeasurement('guest-1', 'ms-1', admin)).resolves.toEqual({
      deletedId: 'ms-1',
    });
    expect(txMock.measurement.delete).toHaveBeenCalledTimes(1);
  });

  it('más munkatárs nem törölheti: 403, és semmi nem törlődik', async () => {
    await expect(service.deleteMeasurement('guest-1', 'ms-1', otherStaff)).rejects.toMatchObject({
      code: 'GUEST.MEASUREMENT_DELETE_FORBIDDEN',
      status: 403,
    });
    expect(prismaMock.$transaction).not.toHaveBeenCalled();
  });

  it('ismeretlen rögzítőjű mérést csak adminisztrátor törölhet', async () => {
    prismaMock.measurement.findFirst.mockResolvedValue({ ...measurement, recordedById: null });

    await expect(service.deleteMeasurement('guest-1', 'ms-1', recorder)).rejects.toMatchObject({
      code: 'GUEST.MEASUREMENT_DELETE_FORBIDDEN',
    });
    await expect(service.deleteMeasurement('guest-1', 'ms-1', admin)).resolves.toEqual({
      deletedId: 'ms-1',
    });
  });

  it('nem létező vagy más vendéghez tartozó mérés: 404', async () => {
    prismaMock.measurement.findFirst.mockResolvedValue(null);

    await expect(service.deleteMeasurement('guest-2', 'ms-1', admin)).rejects.toMatchObject({
      code: 'GUEST.MEASUREMENT_NOT_FOUND',
      status: 404,
    });
    expect(prismaMock.$transaction).not.toHaveBeenCalled();
  });

  it('idegen stúdió adminisztrátora sem törölheti: 404, és semmi nem törlődik', async () => {
    // Csak a saját stúdió vendégének mérését találja meg, mint az éles szűrő.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    prismaMock.measurement.findFirst.mockImplementation(({ where }: any) =>
      Promise.resolve(where.guest?.studioId === STUDIO ? measurement : null),
    );
    const foreignAdmin = { ...admin, id: 'admin-2', studioId: 'other-studio' };

    await expect(
      service.deleteMeasurement('guest-1', 'ms-1', foreignAdmin),
    ).rejects.toMatchObject({ code: 'GUEST.MEASUREMENT_NOT_FOUND', status: 404 });
    expect(prismaMock.measurement.findFirst).toHaveBeenCalledWith({
      where: { id: 'ms-1', guestId: 'guest-1', guest: { studioId: 'other-studio' } },
    });
    expect(prismaMock.$transaction).not.toHaveBeenCalled();
  });
});
