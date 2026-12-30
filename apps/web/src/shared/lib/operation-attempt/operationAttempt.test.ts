import { appError } from '@reform/shared';
import { beforeEach, describe, expect, it } from 'vitest';
import { createOperationAttempt } from './operationAttempt';

/** TICKET-80: mikor számít ugyanannak a műveletnek az újrapróbálás. */
describe('createOperationAttempt', () => {
  const sale = { guestId: 'g1', passTemplateId: 't1' };
  const other = { guestId: 'g1', passTemplateId: 't2' };
  let attempt: ReturnType<typeof createOperationAttempt>;

  beforeEach(() => {
    let next = 0;
    attempt = createOperationAttempt(() => `kulcs-${++next}`);
  });

  it('elveszett válasz után ugyanaz a kulcs, módosított tartalommal is, amíg az ablak nyitva van', () => {
    expect(attempt.keyFor(sale)).toBe('kulcs-1');
    attempt.failed(appError('COMMON.NETWORK'));
    expect(attempt.keyFor(sale)).toBe('kulcs-1');
    attempt.failed(appError('COMMON.INTERNAL'));
    expect(attempt.keyFor(other)).toBe('kulcs-1');
  });

  it('újranyitva az azonos eladás kulcsa megmarad, a más tartalmú újat kap', () => {
    attempt.keyFor(sale);
    attempt.failed(appError('COMMON.NETWORK'));
    attempt.closed();
    expect(attempt.keyFor(sale)).toBe('kulcs-1');
    expect(attempt.keyFor(other)).toBe('kulcs-2');
  });

  it('siker és egyértelmű elutasítás után új eladás indul', () => {
    attempt.keyFor(sale);
    attempt.succeeded();
    expect(attempt.keyFor(sale)).toBe('kulcs-2');
    attempt.failed(appError('PASS.WOMEN_ONLY'));
    expect(attempt.keyFor(sale)).toBe('kulcs-3');
  });
});
