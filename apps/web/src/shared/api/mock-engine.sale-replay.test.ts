import { PaymentMethod } from '@reform/shared';
import { beforeEach, describe, expect, it } from 'vitest';
import { mockStudioEngine } from './mock-engine';

/** TICKET-80: a demómotor ugyanúgy védi az eladást az ismétléstől, mint az API. */
describe('mock-engine — ismételt eladás', () => {
  const sale = () => {
    const [guest] = mockStudioEngine.getGuests();
    const template = mockStudioEngine.getTemplates().find((t) => !t.womenOnly && t.isActive)!;
    return {
      guestId: guest.id,
      passTemplateId: template.id,
      paymentMethod: PaymentMethod.CASH,
      operationKey: 'eladas-1',
    };
  };
  const revenue = () => mockStudioEngine.getDailyFinanceSummary().totalRevenue;

  beforeEach(() => {
    localStorage.clear();
    mockStudioEngine.resetDatabase();
  });

  it('ugyanaz a kulcs: az eredeti eladás, változatlan bevétel; más tartalommal hiba', () => {
    const data = sale();
    const first = mockStudioEngine.sellPass(data);
    const after = revenue();
    expect(mockStudioEngine.sellPass(data).paymentId).toBe(first.paymentId);
    expect(revenue()).toBe(after);
    expect(() =>
      mockStudioEngine.sellPass({ ...data, paymentMethod: PaymentMethod.POS_CARD }),
    ).toThrowError(expect.objectContaining({ code: 'PASS.SALE_ALREADY_RECORDED' }));

    mockStudioEngine.sellPass({ ...data, operationKey: 'eladas-2' });
    expect(revenue()).toBe(after + first.amount);
  });

  it('befizetés ugyanazzal a kulccsal: egyszer könyvel; más összeggel hiba', () => {
    const data = {
      guestId: mockStudioEngine.getGuests()[0].id,
      amountHuf: 3000,
      paymentMethod: PaymentMethod.CASH,
      operationKey: 'befizetes-1',
    };
    const before = revenue();
    const first = mockStudioEngine.recordPayment(data);
    expect(mockStudioEngine.recordPayment(data).id).toBe(first.id);
    expect(revenue()).toBe(before + 3000);
    expect(() => mockStudioEngine.recordPayment({ ...data, amountHuf: 4000 })).toThrowError(
      expect.objectContaining({ code: 'PAYMENT.ALREADY_RECORDED' }),
    );

    mockStudioEngine.recordPayment({ ...data, operationKey: 'befizetes-2' });
    expect(revenue()).toBe(before + 6000);
  });
});
