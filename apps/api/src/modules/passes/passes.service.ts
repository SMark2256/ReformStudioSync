import { Injectable, Optional } from '@nestjs/common';
import {
  appError,
  CheckInResultPayload,
  CheckInRevokedPayload,
  CheckInStatus,
  CheckInWarningCode,
  computePassDebt,
  computeRemainingPasses,
  countActiveDeductions,
  DAY_TICKET_DURATION_DAYS,
  DAY_TICKET_TOTAL_PASSES,
  dayTicketValidUntil,
  debtDeniedMessage,
  DEFAULT_STUDIO_ID,
  evaluateEntryDebt,
  EXPIRING_SOON_THRESHOLD_DAYS,
  frozenDaysBetween,
  greetingFields,
  isBirthdayToday,
  getPassStatus,
  isPassFreezable,
  isPassOpen,
  nextPassDebtSince,
  passCoversService,
  passDeductionError,
  GuestPassDto,
  PassTemplateDto,
  PassType,
  PassUsageLogDto,
  ServiceCategory,
  ServiceDto,
  toStudioDayKey,
  womenOnlyAccess,
} from '@reform/shared';
import { createHash } from 'crypto';
import { PrismaService } from '../../prisma/prisma.service';
import { loadBookingSettings, type Tx } from '../bookings/booking-engine';
import {
  entryDebtInput,
  guestPassDebtHuf,
  logCheckInOverride,
  requireOverrideReason,
} from '../check-ins/check-in-override';
import { MonitorGateway } from '../monitor/monitor.gateway';
import {
  logCorrection,
  recordArrival,
  recordDeduction,
  reverseDeduction,
  voidArrival,
} from './pass-ledger';
import { PASS_DEBT_INCLUDE, passDebtFields } from './pass-debt';
import {
  CreatePassTemplateDto,
  CreateServiceDto,
  DeductPassUsageDto,
  ExtendPassDto,
  ReversePassUsageDto,
  SellPassDto,
  ToggleFreezePassDto,
  UpdatePassTemplateDto,
} from './passes.dto';

export interface PassSaleResult {
  pass: GuestPassDto;
  paymentId: string;
  amount: number;
}

/** Az eladási kérés tartalmának lenyomata, a kulcs nélkül. */
function saleHash(dto: SellPassDto): string {
  const content = [
    dto.guestId,
    dto.passTemplateId,
    dto.paymentMethod,
    dto.startDate ?? null,
    dto.customAmount ?? null,
    dto.paidAmount ?? null,
    dto.note?.trim() || null,
  ];
  return createHash('sha256').update(JSON.stringify(content)).digest('hex');
}

@Injectable()
export class PassesService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly monitorGateway?: MonitorGateway,
  ) {}

  async listServices(
    includeInactive = false,
    studioId = DEFAULT_STUDIO_ID,
  ): Promise<ServiceDto[]> {
    const services = await this.prisma.service.findMany({
      where: {
        studioId,
        ...(includeInactive ? {} : { isActive: true }),
      },
      orderBy: { name: 'asc' },
    });

    return services.map((s) => ({
      id: s.id,
      studioId: s.studioId,
      name: s.name,
      category: s.category as unknown as ServiceCategory,
      durationMinutes: s.durationMinutes,
      priceHuf: s.priceHuf,
      womenOnly: s.womenOnly,
      isActive: s.isActive,
      createdAt: s.createdAt.toISOString(),
    }));
  }

  async createService(
    dto: CreateServiceDto,
    studioId = DEFAULT_STUDIO_ID,
  ): Promise<ServiceDto> {
    const created = await this.prisma.service.create({
      data: {
        studioId,
        name: dto.name.trim(),
        category: dto.category,
        durationMinutes: dto.durationMinutes,
        priceHuf: dto.priceHuf,
        womenOnly: dto.womenOnly ?? false,
      },
    });

    return {
      id: created.id,
      studioId: created.studioId,
      name: created.name,
      category: created.category as unknown as ServiceCategory,
      durationMinutes: created.durationMinutes,
      priceHuf: created.priceHuf,
      womenOnly: created.womenOnly,
      isActive: created.isActive,
      createdAt: created.createdAt.toISOString(),
    };
  }

  async listTemplates(
    includeInactive = false,
    studioId = DEFAULT_STUDIO_ID,
  ): Promise<PassTemplateDto[]> {
    const templates = await this.prisma.passTemplate.findMany({
      where: {
        studioId,
        ...(includeInactive ? {} : { isActive: true }),
      },
      include: { service: true },
      orderBy: { price: 'asc' },
    });

    return templates.map((t) => ({
      id: t.id,
      studioId: t.studioId,
      serviceId: t.serviceId,
      serviceName: t.service?.name ?? null,
      womenOnly: t.service?.womenOnly ?? false,
      name: t.name,
      type: t.type as unknown as PassType,
      totalPasses: t.totalPasses,
      durationDays: t.durationDays,
      price: Number(t.price),
      isActive: t.isActive,
      createdAt: t.createdAt.toISOString(),
    }));
  }

  async createTemplate(
    dto: CreatePassTemplateDto,
    studioId = DEFAULT_STUDIO_ID,
  ): Promise<PassTemplateDto> {
    if (dto.type === PassType.OCCASION_BASED && !dto.totalPasses) {
      throw appError('PASS.TEMPLATE_TOTAL_REQUIRED');
    }
    // A bérlet csak arra használható, amire eladták (TICKET-78): kezelés nélkül nincs új sablon.
    const service = dto.serviceId
      ? await this.prisma.service.findFirst({
          where: { id: dto.serviceId, studioId, isActive: true },
        })
      : null;
    if (!service) throw appError('PASS.TEMPLATE_SERVICE_REQUIRED');
    // Napijegy: mindig egy alkalom, az érvényességet eladáskor a zárás adja (TICKET-7).
    const isDayTicket = dto.type === PassType.DAY_TICKET;

    const created = await this.prisma.passTemplate.create({
      data: {
        studioId,
        serviceId: service.id,
        name: dto.name.trim(),
        type: dto.type,
        totalPasses: isDayTicket
          ? DAY_TICKET_TOTAL_PASSES
          : dto.type === PassType.OCCASION_BASED
            ? (dto.totalPasses ?? 1)
            : null,
        durationDays: isDayTicket ? DAY_TICKET_DURATION_DAYS : dto.durationDays,
        price: dto.price,
      },
      include: { service: true },
    });

    return {
      id: created.id,
      studioId: created.studioId,
      serviceId: created.serviceId,
      serviceName: created.service?.name ?? null,
      womenOnly: created.service?.womenOnly ?? false,
      name: created.name,
      type: created.type as unknown as PassType,
      totalPasses: created.totalPasses,
      durationDays: created.durationDays,
      price: Number(created.price),
      isActive: created.isActive,
      createdAt: created.createdAt.toISOString(),
    };
  }

  async updateTemplate(
    id: string,
    dto: UpdatePassTemplateDto,
    studioId = DEFAULT_STUDIO_ID,
  ): Promise<PassTemplateDto> {
    const existing = await this.prisma.passTemplate.findFirst({
      where: { id, studioId },
    });
    if (!existing) {
      throw appError('PASS.TEMPLATE_NOT_FOUND');
    }

    const updated = await this.prisma.passTemplate.update({
      where: { id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
        ...(dto.price !== undefined ? { price: dto.price } : {}),
        ...(dto.durationDays !== undefined &&
        existing.type !== 'DAY_TICKET'
          ? { durationDays: dto.durationDays }
          : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
      },
      include: { service: true },
    });

    return {
      id: updated.id,
      studioId: updated.studioId,
      serviceId: updated.serviceId,
      serviceName: updated.service?.name ?? null,
      womenOnly: updated.service?.womenOnly ?? false,
      name: updated.name,
      type: updated.type as unknown as PassType,
      totalPasses: updated.totalPasses,
      durationDays: updated.durationDays,
      price: Number(updated.price),
      isActive: updated.isActive,
      createdAt: updated.createdAt.toISOString(),
    };
  }

  /**
   * Bérlet eladása. A bérlet, a napló, a befizetés és a hozzárendelés egy tranzakció. Ismételt
   * kérésnél (`operationKey`, TICKET-80) az eredeti eladás jár vissza: az egymás utánit a keresés,
   * a párhuzamosat a `payments` egyedi kulcsa fogja meg (a vesztes tranzakció visszagördül).
   */
  async sellPass(
    dto: SellPassDto,
    staffUserId: string,
    studioId = DEFAULT_STUDIO_ID,
  ): Promise<PassSaleResult> {
    if (!dto.operationKey) return this.createSale(dto, staffUserId, studioId);
    const recorded = await this.findSale(dto, studioId);
    if (recorded) return recorded;
    try {
      return await this.createSale(dto, staffUserId, studioId);
    } catch (err) {
      const winner =
        (err as { code?: string }).code === 'P2002' ? await this.findSale(dto, studioId) : null;
      if (winner) return winner;
      throw err;
    }
  }

  /** A kulccsal már rögzített eladás; más tartalmú kérésnél hiba. */
  private async findSale(dto: SellPassDto, studioId: string): Promise<PassSaleResult | null> {
    const payment = await this.prisma.payment.findFirst({
      where: { studioId, operationKey: dto.operationKey },
      include: {
        guestPass: {
          include: { passTemplate: true, service: true, usageLogs: true, ...PASS_DEBT_INCLUDE },
        },
      },
    });
    if (!payment) return null;
    if (!payment.guestPass || payment.operationHash !== saleHash(dto)) {
      throw appError('PASS.SALE_ALREADY_RECORDED');
    }
    return {
      pass: this.mapPass(payment.guestPass),
      paymentId: payment.id,
      amount: Number(payment.amount),
    };
  }

  private createSale(
    dto: SellPassDto,
    staffUserId: string,
    studioId: string,
  ): Promise<PassSaleResult> {
    return this.prisma.$transaction(async (tx) => {
      const guest = await tx.guest.findFirst({
        where: { id: dto.guestId, studioId },
      });
      if (!guest) {
        throw appError('GUEST.NOT_FOUND', {
          message: 'A kiválasztott vendég nem található.',
        });
      }

      const template = await tx.passTemplate.findFirst({
        where: { id: dto.passTemplateId, studioId, isActive: true },
        include: { service: true },
      });
      if (!template) {
        throw appError('PASS.TEMPLATE_NOT_FOUND', {
          message: 'A kiválasztott bérletsablon nem található vagy inaktív.',
        });
      }
      // Régi sablon kezelés nélkül: bármire levonható lenne, ezért nem adható el (TICKET-78).
      if (!template.serviceId) throw appError('PASS.TEMPLATE_WITHOUT_SERVICE');
      // Csak nőknek szóló bérlet férfi vendégnek nem adható el (TICKET-42).
      if (
        womenOnlyAccess(guest.gender, template.service?.womenOnly) === 'DENIED'
      ) {
        throw appError('PASS.WOMEN_ONLY');
      }

      // Napijegy: a vásárlás napján zárásig érvényes; a lejáratot most számoljuk és tároljuk, így a
      // nyitvatartás későbbi módosítása nem hat rá. Egyedi kezdődátum napijegynél nincs.
      let startDate = dto.startDate ? new Date(dto.startDate) : new Date();
      let expirationDate = new Date(
        startDate.getTime() + template.durationDays * 24 * 60 * 60 * 1000,
      );
      let validUntil: Date | null = null;
      if (template.type === 'DAY_TICKET') {
        startDate = new Date();
        validUntil = await this.dayTicketExpiry(tx, studioId, startDate);
        if (!validUntil) throw appError('PASS.DAY_TICKET_CLOSED');
        expirationDate = validUntil;
      }
      const amount =
        dto.customAmount !== undefined
          ? dto.customAmount
          : Number(template.price);
      const priceHuf = Math.round(amount);
      // Részletfizetés (TICKET-14): a most fizetett rész; a maradék a bérlet hátraléka.
      const paidAmount = dto.paidAmount ?? amount;
      if (Math.round(paidAmount) > priceHuf) {
        throw appError('PASS.PAID_EXCEEDS_PRICE');
      }
      const now = new Date();
      const debt = computePassDebt({ priceHuf }, [
        { amountHuf: Math.round(paidAmount), isCancelled: false },
      ]);

      const guestPass = await tx.guestPass.create({
        data: {
          studioId,
          guestId: guest.id,
          passTemplateId: template.id,
          serviceId: template.serviceId ?? null,
          type: template.type,
          totalPasses: template.totalPasses,
          remainingPasses: template.totalPasses,
          startDate,
          expirationDate,
          validUntil,
          isActive: true,
          isFrozen: false,
          priceHuf,
          debtSince: nextPassDebtSince(null, debt, now),
        },
        include: {
          passTemplate: true,
          service: true,
        },
      });

      await tx.passUsageLog.create({
        data: {
          guestPassId: guestPass.id,
          guestId: guest.id,
          serviceId: template.serviceId ?? null,
          employeeId: staffUserId,
          delta: template.totalPasses ?? 0,
          note: `Bérlet vásárlás: ${template.name}${dto.note ? ` (${dto.note})` : ''}`,
        },
      });

      const payment = await tx.payment.create({
        data: {
          studioId,
          guestId: guest.id,
          guestPassId: guestPass.id,
          recordedByUserId: staffUserId,
          amount: paidAmount,
          paymentMethod: dto.paymentMethod,
          note:
            dto.note?.trim() ||
            `${template.name} értékesítés${debt.status === 'OUTSTANDING' ? ' [Részletfizetés]' : ''}`,
          ...(dto.operationKey
            ? { operationKey: dto.operationKey, operationHash: saleHash(dto) }
            : {}),
        },
      });

      // A hátralék a hozzárendelésekből számolódik, ezért ez nem maradhat el (TICKET-14).
      await tx.paymentAllocation.create({
        data: {
          paymentId: payment.id,
          passId: guestPass.id,
          amountHuf: Math.round(paidAmount),
        },
      });

      return {
        pass: this.mapPass({
          ...guestPass,
          allocations: [
            { amountHuf: Math.round(paidAmount), payment: { isCancelled: false } },
          ],
        }),
        paymentId: payment.id,
        amount: Number(payment.amount),
      };
    });
  }

  /**
   * 2.4 Alkalmas kezelés: Recepciós kézzel kiválasztja a kezelést és az aktív bérletet.
   * Szerver ellenőrzi a jogosultságot, lejáratot és alkalomszámot -> atomi tranzakciós levonás ->
   * Vendégmonitor: "Üdvözlünk, Kovács Anna! Hypoxi. Hátralévő alkalmak: 6. Kellemes kezelést kívánunk!"
   * 1–2 alkalomnál, lejáratkor és kimerüléskor recepciós figyelmeztetés.
   */
  async deductTreatmentUsage(
    dto: DeductPassUsageDto,
    staffUserId: string,
    studioId = DEFAULT_STUDIO_ID,
  ): Promise<CheckInResultPayload> {
    const now = new Date();
    const overrideReason = requireOverrideReason(dto);

    const payload = await this.prisma.$transaction(async (tx) => {
      if (dto.operationKey) {
        const existingOp = await tx.passUsageLog.findUnique({
          where: { operationKey: dto.operationKey },
          include: {
            guest: true,
            service: true,
            guestPass: { include: { passTemplate: true } },
          },
        });
        if (existingOp && existingOp.guest) {
          return {
            usageId: existingOp.id,
            mode: 'TREATMENT_GREETING' as const,
            status: CheckInStatus.SUCCESS,
            guestId: existingOp.guestId ?? undefined,
            barcode: existingOp.guest.barcode,
            guestName: `${existingOp.guest.lastName} ${existingOp.guest.firstName}`,
            serviceName:
              existingOp.service?.name ??
              existingOp.guestPass.passTemplate.name,
            // A korábbi levonás szolgáltatásának üdvözlése (TICKET-43).
            ...greetingFields(existingOp.service),
            passName: existingOp.guestPass.passTemplate.name,
            passType: existingOp.guestPass.type as unknown as PassType,
            remainingPasses:
              existingOp.guestPass.type === 'TIME_BASED'
                ? ('Korlátlan' as const)
                : (existingOp.guestPass.remainingPasses ?? 0),
            totalPasses: existingOp.guestPass.totalPasses,
            expirationDate: existingOp.guestPass.expirationDate.toISOString(),
            warnings: [],
            suggestedRenewalTemplateId: existingOp.guestPass.passTemplateId,
            isBirthday: isBirthdayToday(existingOp.guest.birthDate, now),
            timestamp: existingOp.usedAt.toISOString(),
          } satisfies CheckInResultPayload;
        }
      }

      // A tagdíjak és a bérletek hátraléka a tartozás miatti tiltáshoz (TICKET-15).
      const guest = await tx.guest.findFirst({
        where: { id: dto.guestId, studioId },
        include: {
          memberships: { include: { dues: true } },
          passes: {
            select: {
              createdAt: true,
              priceHuf: true,
              cancelledAt: true,
              type: true,
              remainingPasses: true,
              startDate: true,
              expirationDate: true,
              validUntil: true,
              isFrozen: true,
              ...PASS_DEBT_INCLUDE,
            },
          },
        },
      });
      if (!guest || !guest.isActive) {
        throw appError('GUEST.NOT_FOUND', {
          message: 'A kiválasztott vendég nem található vagy inaktív.',
        });
      }

      const pass = await tx.guestPass.findFirst({
        where: { id: dto.passId, guestId: guest.id, studioId },
        include: {
          passTemplate: { include: { service: true } },
          service: true,
          usageLogs: true,
        },
      });
      if (!pass) {
        throw appError('PASS.NOT_FOUND', {
          message: 'A kiválasztott bérlet nem található.',
        });
      }

      const service = await tx.service.findFirst({
        where: { id: dto.serviceId, studioId },
      });
      if (!service) {
        throw appError('COMMON.NOT_FOUND', {
          message: 'A kiválasztott kezelés nem található.',
        });
      }
      const serviceName = service.name;

      // Szolgáltatáshoz kötött bérletről csak az adott kezelés vonható le;
      // a szolgáltatáshoz nem kötött (általános alkalmas) bérlet bármely kezelésre használható.
      if (
        !passCoversService(
          pass.serviceId ?? pass.passTemplate.serviceId,
          service.id,
        )
      ) {
        throw appError('PASS.SERVICE_MISMATCH');
      }

      // Csak nőknek szóló kezelés vagy bérlet: férfi vendég nem léptethető be vele (TICKET-42).
      const womenOnly = womenOnlyAccess(
        guest.gender,
        service.womenOnly ||
          !!(pass.service ?? pass.passTemplate.service)?.womenOnly,
      );
      if (womenOnly === 'DENIED') throw appError('CHECKIN.WOMEN_ONLY');

      const remaining = computeRemainingPasses(
        pass.totalPasses,
        pass.usageLogs ?? [],
      );
      const status = getPassStatus({ ...pass, remainingPasses: remaining }, now);
      const deductionError = passDeductionError(status);
      if (deductionError) throw appError(deductionError);

      // Tartozás a türelmi időn túl (TICKET-15): csak kivételes beengedéssel (indoklás, audit).
      const debt = evaluateEntryDebt(entryDebtInput(guest, now), now);
      const passDebtHuf = guestPassDebtHuf(guest);
      if (debt.blocked && !overrideReason) {
        throw appError('CHECKIN.DEBT_BLOCKED', {
          message: debtDeniedMessage(debt, passDebtHuf),
        });
      }
      const overridden = debt.blocked && !!overrideReason;

      const checkInLog = await recordArrival(tx, {
        studioId,
        guestId: guest.id,
        guestPassId: pass.id,
        staffUserId,
        visitType: 'TREATMENT',
        reason: overridden
          ? `Kezelés: ${serviceName} (kivételes beengedés: ${overrideReason})`
          : `Kezelés: ${serviceName}`,
      });
      if (overridden && overrideReason) {
        await logCheckInOverride(tx, {
          studioId,
          staffUserId,
          checkInId: checkInLog.id,
          guestId: guest.id,
          guestName: `${guest.lastName} ${guest.firstName}`,
          debt,
          passDebtHuf,
          reason: overrideReason,
        });
      }

      const { usageId, remaining: newRemaining } = await recordDeduction(
        tx,
        { ...pass, remainingPasses: remaining },
        {
          guestId: guest.id,
          staffUserId,
          checkInId: checkInLog.id,
          serviceId: service.id,
          operationKey: dto.operationKey,
          note: dto.note?.trim() || `Kezelés: ${serviceName}`,
          balanceChangedError: 'PASS.BALANCE_CHANGED',
        },
      );

      const warnings: CheckInWarningCode[] = [];
      if (womenOnly === 'GENDER_MISSING') warnings.push('GENDER_MISSING');
      // A napijegy egyetlen alkalmának felhasználása és aznapi lejárata várt, nem kell rá figyelmeztetés.
      if (pass.type === 'OCCASION_BASED' && typeof newRemaining === 'number') {
        if (newRemaining === 0) {
          warnings.push('DEPLETED_PASS');
          warnings.push('LAST_OCCASION');
        } else if (newRemaining === 1) {
          warnings.push('LAST_OCCASION');
        } else if (newRemaining === 2) {
          warnings.push('LOW_OCCASIONS');
        }
      }

      const daysLeft = Math.ceil(
        (pass.expirationDate.getTime() - now.getTime()) / (24 * 60 * 60 * 1000),
      );
      if (pass.type !== 'DAY_TICKET' && daysLeft <= EXPIRING_SOON_THRESHOLD_DAYS) {
        warnings.push('EXPIRING_SOON');
      }

      return {
        checkInId: checkInLog.id,
        usageId,
        mode: 'TREATMENT_GREETING' as const,
        status: CheckInStatus.SUCCESS,
        guestId: guest.id,
        barcode: guest.barcode,
        guestName: `${guest.lastName} ${guest.firstName}`,
        serviceName,
        // A monitor a kezelés kategóriájához illő szöveggel köszön (TICKET-43).
        ...greetingFields(service),
        passName: pass.passTemplate.name,
        passType: pass.type as unknown as PassType,
        remainingPasses: newRemaining,
        totalPasses: pass.totalPasses,
        expirationDate: pass.expirationDate.toISOString(),
        warnings,
        overridden: overridden || undefined,
        suggestedRenewalTemplateId: pass.passTemplateId,
        isBirthday: isBirthdayToday(guest.birthDate, now),
        timestamp: now.toISOString(),
      } satisfies CheckInResultPayload;
    });

    this.monitorGateway?.emitCheckInResult(payload, studioId);
    return payload;
  }

  /**
   * Téves levonás visszavonása (POST /api/pass-usages/:id/reverse), kötelező indoklással.
   * Csak `delta < 0` levonás vonható vissza, egyszer. A kapcsolt beléptetés is sztornózódik
   * (és a látogatás törlődik), így a beléptetés-sztornó már nem ír jóvá még egyszer.
   */
  async reversePassUsage(
    usageId: string,
    dto: ReversePassUsageDto,
    staffUserId: string,
    studioId = DEFAULT_STUDIO_ID,
  ): Promise<CheckInRevokedPayload> {
    const payload = await this.prisma.$transaction(async (tx) => {
      const usage = await tx.passUsageLog.findFirst({
        where: { id: usageId },
        include: {
          guestPass: { include: { guest: true, passTemplate: true } },
          service: true,
          checkIn: true,
        },
      });

      if (!usage || usage.guestPass.studioId !== studioId) {
        throw appError('PASS.USAGE_NOT_FOUND');
      }

      if (usage.reversedAt) {
        throw appError('PASS.USAGE_ALREADY_REVERSED');
      }

      if (usage.delta >= 0) {
        throw appError('PASS.USAGE_NOT_REVERSIBLE');
      }

      const now = new Date();
      const reason = dto.reversalReason.trim();
      const restoredRemaining = await reverseDeduction(tx, usage, reason, now);

      const checkInVoided = usage.checkIn
        ? await voidArrival(tx, usage.checkIn, `Levonás visszavonva: ${reason}`)
        : false;

      const guestName = `${usage.guestPass.guest.lastName} ${usage.guestPass.guest.firstName}`;
      await logCorrection(tx, {
        studioId,
        staffUserId,
        action: 'PASS_USAGE_REVERSED',
        entityType: 'PassUsageLog',
        entityId: usage.id,
        details: `Alkalomlevonás visszavonva (${guestName})${checkInVoided ? ', a beléptetés sztornózva' : ''}: ${reason}`,
      });

      return {
        checkInId: usage.checkInId ?? usage.id,
        guestId: usage.guestPass.guestId,
        guestName,
        serviceName: usage.service?.name ?? usage.guestPass.passTemplate.name,
        restoredRemainingPasses: restoredRemaining,
        timestamp: now.toISOString(),
      } satisfies CheckInRevokedPayload;
    });

    this.monitorGateway?.emitCheckInRevoked(payload, studioId);
    return payload;
  }

  async extendPass(
    passId: string,
    dto: ExtendPassDto,
    studioId = DEFAULT_STUDIO_ID,
  ): Promise<GuestPassDto> {
    return this.prisma.$transaction(async (tx) => {
      const pass = await tx.guestPass.findFirst({
        where: { id: passId, studioId },
        include: { passTemplate: true },
      });

      if (!pass) {
        throw appError('PASS.NOT_FOUND');
      }
      if (pass.type === 'DAY_TICKET') {
        throw appError('PASS.DAY_TICKET_FIXED');
      }

      const baseDate =
        pass.expirationDate.getTime() > Date.now()
          ? pass.expirationDate
          : new Date();
      const newExpiration = new Date(
        baseDate.getTime() + dto.additionalDays * 24 * 60 * 60 * 1000,
      );

      const shouldActivate = isPassOpen(pass, pass.remainingPasses);

      const updated = await tx.guestPass.update({
        where: { id: pass.id },
        data: {
          expirationDate: newExpiration,
          isActive: shouldActivate,
        },
        include: { passTemplate: true, usageLogs: true, ...PASS_DEBT_INCLUDE },
      });

      await tx.passUsageLog.create({
        data: {
          guestPassId: pass.id,
          guestId: pass.guestId,
          delta: 0,
          note: `Hosszabbítás (+${dto.additionalDays} nap): ${dto.note.trim()}`,
        },
      });

      return this.mapPass(updated);
    });
  }

  async toggleFreezePass(
    passId: string,
    dto: ToggleFreezePassDto,
    staffUserId: string,
    studioId = DEFAULT_STUDIO_ID,
  ): Promise<GuestPassDto> {
    return this.prisma.$transaction(async (tx) => {
      const pass = await tx.guestPass.findFirst({
        where: { id: passId, studioId },
        include: { passTemplate: true, usageLogs: true, ...PASS_DEBT_INCLUDE },
      });

      if (!pass) {
        throw appError('PASS.NOT_FOUND');
      }

      const now = new Date();

      if (!pass.isFrozen) {
        if (pass.type === 'DAY_TICKET') {
          throw appError('PASS.DAY_TICKET_FIXED');
        }
        // Csak érvényes bérlet fagyasztható; a feloldás mindig mehet.
        const status = getPassStatus(
          {
            ...pass,
            remainingPasses: computeRemainingPasses(
              pass.totalPasses,
              pass.usageLogs,
            ),
          },
          now,
        );
        if (!isPassFreezable(status)) {
          throw appError('PASS.NOT_FREEZABLE');
        }

        const updated = await tx.guestPass.update({
          where: { id: pass.id },
          data: {
            isFrozen: true,
            frozenAt: now,
          },
          include: { passTemplate: true, usageLogs: true, ...PASS_DEBT_INCLUDE },
        });

        await tx.passUsageLog.create({
          data: {
            guestPassId: pass.id,
            guestId: pass.guestId,
            employeeId: staffUserId,
            delta: 0,
            note: `Bérlet fagyasztva${dto.note ? `: ${dto.note.trim()}` : ''}`,
          },
        });

        return this.mapPass(updated);
      } else {
        const frozenDays = frozenDaysBetween(pass.frozenAt ?? now, now);
        const newExpiration = new Date(
          pass.expirationDate.getTime() + frozenDays * 24 * 60 * 60 * 1000,
        );

        const updated = await tx.guestPass.update({
          where: { id: pass.id },
          data: {
            isFrozen: false,
            frozenAt: null,
            expirationDate: newExpiration,
          },
          include: { passTemplate: true, usageLogs: true, ...PASS_DEBT_INCLUDE },
        });

        await tx.passUsageLog.create({
          data: {
            guestPassId: pass.id,
            guestId: pass.guestId,
            employeeId: staffUserId,
            delta: 0,
            note: `Fagyasztás feloldva (+${frozenDays} nap jóváírva a lejáratra)`,
          },
        });

        return this.mapPass(updated);
      }
    });
  }

  /**
   * A napijegy lejárata: a vásárlás napjának zárása a foglalási modul nyitvatartásából (heti
   * nyitvatartás és az aznapi munkaszüneti/zárási felülírás); zárt napon és zárástól `null`.
   */
  private async dayTicketExpiry(
    tx: Tx,
    studioId: string,
    soldAt: Date,
  ): Promise<Date | null> {
    const [settings, overrides] = await Promise.all([
      loadBookingSettings(tx, studioId),
      tx.bookingHolidayOverride.findMany({
        where: { studioId, dayKey: toStudioDayKey(soldAt) },
      }),
    ]);
    return dayTicketValidUntil(soldAt, settings, overrides);
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private mapPass(p: any): GuestPassDto {
    const usageLogs: PassUsageLogDto[] = (p.usageLogs ?? []).map(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (l: any) => ({
        id: l.id,
        guestPassId: l.guestPassId,
        guestId: l.guestId ?? p.guestId,
        serviceId: l.serviceId ?? null,
        serviceName: l.service?.name ?? null,
        employeeId: l.employeeId ?? null,
        employeeName: l.employee?.name ?? null,
        delta: l.delta,
        usedAt: l.usedAt.toISOString(),
        reversedAt: l.reversedAt ? l.reversedAt.toISOString() : null,
        reversalReason: l.reversalReason ?? null,
        checkInId: l.checkInId ?? null,
        note: l.note,
      }),
    );

    const calculatedRemainingPasses = computeRemainingPasses(
      p.totalPasses,
      usageLogs,
    );

    return {
      id: p.id,
      studioId: p.studioId,
      guestId: p.guestId,
      passTemplateId: p.passTemplateId,
      passTemplateName: p.passTemplate?.name,
      serviceId: p.serviceId ?? p.passTemplate?.serviceId ?? null,
      serviceName: p.service?.name ?? p.passTemplate?.service?.name ?? null,
      type: p.type as PassType,
      totalPasses: p.totalPasses,
      remainingPasses: p.remainingPasses,
      calculatedRemainingPasses,
      usedPassesCount: countActiveDeductions(usageLogs),
      startDate: p.startDate.toISOString(),
      expirationDate: p.expirationDate.toISOString(),
      validUntil: p.validUntil ? p.validUntil.toISOString() : null,
      isActive: p.isActive,
      isFrozen: p.isFrozen,
      frozenAt: p.frozenAt ? p.frozenAt.toISOString() : null,
      cancelledAt: p.cancelledAt ? p.cancelledAt.toISOString() : null,
      status: getPassStatus({
        ...p,
        remainingPasses: calculatedRemainingPasses,
      }),
      createdAt: p.createdAt.toISOString(),
      usageLogs,
      ...passDebtFields(p),
    };
  }
}
