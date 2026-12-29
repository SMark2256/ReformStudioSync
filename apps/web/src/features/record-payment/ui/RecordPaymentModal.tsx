import {
  GuestDto,
  GuestPassDto,
  MembershipDueStatus,
  PassStatus,
  PaymentMethod,
} from '@reform/shared';
import React, { useId, useRef, useState } from 'react';
import {
  GuestPicker,
  getPassDebtView,
  PASS_STATUS_BADGE,
  withSelectableGuest,
} from '@/entities/guest';
import {
  Button,
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogSummary,
  DialogTitle,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  ToggleGroup,
  ToggleGroupItem,
} from '@/shared/ui';
import { cn } from '@/shared/lib/utils';

type TargetType = 'DUE' | 'PASS' | 'CUSTOM';

const PAYMENT_METHODS = [
  { id: PaymentMethod.CASH, label: 'Készpénz' },
  { id: PaymentMethod.POS_CARD, label: 'Bankkártya' },
  { id: PaymentMethod.BANK_TRANSFER, label: 'Átutalás' },
];

const fieldGroupClassName = 'flex flex-col gap-1.5';

const isValidAmount = (amountHuf: number) =>
  Number.isInteger(amountHuf) && amountHuf >= 1;

const DEFAULT_AMOUNT_HUF = 22000;

/** Bérlet választásakor a szerver adta hátralék az előtöltött összeg (TICKET-14). */
const passDefaultAmount = (pass: GuestPassDto | undefined) => {
  const debt = pass && getPassDebtView(pass);
  return debt?.kind === 'outstanding' ? debt.debtHuf : DEFAULT_AMOUNT_HUF;
};

const openDuesFor = (guest: GuestDto | null) =>
  (guest?.memberships ?? []).flatMap((m) =>
    (m.dues ?? []).filter(
      (d) =>
        d.status === MembershipDueStatus.PENDING ||
        d.status === MembershipDueStatus.PARTIAL,
    ),
  );

function initialPayment(guest: GuestDto | null, dueId?: string | null) {
  const dues = openDuesFor(guest);
  const due = dues.find((d) => d.id === dueId) ?? dues[0];
  const passes = guest?.passes ?? [];
  const pass =
    passes.find((p) => getPassDebtView(p).kind === 'outstanding') ?? passes[0];
  const targetType: TargetType = due ? 'DUE' : pass ? 'PASS' : 'CUSTOM';
  return {
    targetType,
    selectedDueId: due?.id ?? '',
    selectedPassId: due ? '' : pass?.id ?? '',
    amountHuf: due?.remainingHuf ?? passDefaultAmount(pass),
  };
}

interface RecordPaymentModalProps {
  isOpen: boolean;
  initialGuest: GuestDto | null;
  guests: GuestDto[];
  preselectedDueId?: string | null;
  isSubmitting?: boolean;
  onClose: () => void;
  onConfirmPayment: (data: {
    guestId: string;
    amountHuf: number;
    paymentMethod: PaymentMethod;
    membershipDueId?: string | null;
    passId?: string | null;
    note?: string;
  }) => void;
}

export const RecordPaymentModal: React.FC<RecordPaymentModalProps> = (props) =>
  props.isOpen ? (
    <PaymentForm key={props.initialGuest?.id} {...props} />
  ) : null;

const PaymentForm: React.FC<RecordPaymentModalProps> = ({
  initialGuest,
  guests,
  preselectedDueId,
  isSubmitting = false,
  onClose,
  onConfirmPayment,
}) => {
  const fieldId = useId();
  const [selectedGuestId, setSelectedGuestId] = useState(initialGuest?.id ?? '');
  const guestOptions = withSelectableGuest(guests, initialGuest);
  const selectedGuest =
    guestOptions.find((g) => g.id === selectedGuestId) ?? null;
  const [payment, setPayment] = useState(() =>
    initialPayment(selectedGuest, preselectedDueId),
  );
  const { targetType, selectedDueId, selectedPassId, amountHuf } = payment;
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    PaymentMethod.CASH,
  );
  const [note, setNote] = useState<string>('');
  const [showAmountError, setShowAmountError] = useState(false);
  const amountInputRef = useRef<HTMLInputElement>(null);

  const openDues = openDuesFor(selectedGuest);
  const hasTarget =
    targetType === 'CUSTOM' ||
    (targetType === 'DUE' && openDues.some((d) => d.id === selectedDueId)) ||
    (targetType === 'PASS' && selectedGuest?.passes?.some((p) => p.id === selectedPassId));

  const selectGuest = (guestId: string) => {
    if (guestId === selectedGuestId) return;
    const guest = guestOptions.find((g) => g.id === guestId) ?? null;
    setSelectedGuestId(guestId);
    setPayment(initialPayment(guest));
    setPaymentMethod(PaymentMethod.CASH);
    setNote('');
    setShowAmountError(false);
  };

  const amountInvalid = showAmountError && !isValidAmount(amountHuf);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || !selectedGuest || !hasTarget) return;
    if (!isValidAmount(amountHuf)) {
      setShowAmountError(true);
      amountInputRef.current?.focus();
      return;
    }
    onConfirmPayment({
      guestId: selectedGuest.id,
      amountHuf,
      paymentMethod,
      membershipDueId: targetType === 'DUE' ? selectedDueId || null : null,
      passId: targetType === 'PASS' ? selectedPassId || null : null,
      note: note.trim() || undefined,
    });
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent onInteractOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>Befizetés rögzítése</DialogTitle>
          <DialogDescription>
            Készpénz, bankkártya vagy átutalás hozzárendelése havi tagdíjhoz
            vagy bérlethez.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && e.target instanceof HTMLInputElement && e.target.type === 'search') {
              e.preventDefault();
            }
          }}
          noValidate
          className="flex min-h-0 flex-1 flex-col">
          <DialogBody className="space-y-4">
            <GuestPicker
              guests={guestOptions}
              value={selectedGuestId}
              onChange={selectGuest}
            />

            {selectedGuest ? (
            <div className="space-y-4">
            <div className={fieldGroupClassName}>
              <span
                id={`${fieldId}-target`}
                className="text-xs font-semibold text-muted-foreground"
              >
                A befizetés célja
              </span>
              <ToggleGroup
                type="single"
                aria-labelledby={`${fieldId}-target`}
                value={targetType}
                onValueChange={(value) => {
                  if (value === 'DUE' || value === 'PASS' || value === 'CUSTOM') {
                    setPayment({ ...payment, targetType: value });
                  }
                }}
              >
                <ToggleGroupItem value="DUE">
                  Tagdíj ({openDues.length})
                </ToggleGroupItem>
                <ToggleGroupItem value="PASS">Bérlet</ToggleGroupItem>
                <ToggleGroupItem value="CUSTOM">Egyéb</ToggleGroupItem>
              </ToggleGroup>
            </div>

            {targetType === 'DUE' &&
              (openDues.length === 0 ? (
                <p className="text-[13px] text-muted-foreground">
                  Ennek a vendégnek nincs nyitott havi tagdíja.
                </p>
              ) : (
                <div className={fieldGroupClassName}>
                  <Label htmlFor={`${fieldId}-due`}>Tagdíj</Label>
                  <Select
                    value={selectedDueId}
                    onValueChange={(value) => {
                      const d = openDues.find((x) => x.id === value);
                      if (d) setPayment({ ...payment, selectedDueId: value, amountHuf: d.remainingHuf });
                    }}
                  >
                    <SelectTrigger id={`${fieldId}-due`}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {openDues.map((d) => (
                        <SelectItem key={d.id} value={d.id}>
                          {d.period} havi tagdíj, hátralék:{' '}
                          {d.remainingHuf.toLocaleString('hu-HU')} Ft (összesen:{' '}
                          {d.amountHuf.toLocaleString('hu-HU')} Ft)
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ))}

            {targetType === 'PASS' && (
              <div className={fieldGroupClassName}>
                <Label htmlFor={`${fieldId}-pass`}>Bérlet</Label>
                <Select
                  value={selectedPassId}
                  onValueChange={(value) => {
                    const pass = selectedGuest.passes?.find((p) => p.id === value);
                    if (pass) setPayment({ ...payment, selectedPassId: value, amountHuf: passDefaultAmount(pass) });
                  }}
                >
                  <SelectTrigger id={`${fieldId}-pass`}>
                    <SelectValue placeholder="Válassz bérletet" />
                  </SelectTrigger>
                  <SelectContent>
                    {(selectedGuest?.passes ?? []).map((p) => {
                      const debt = getPassDebtView(p);
                      return (
                        <SelectItem key={p.id} value={p.id}>
                          {p.passTemplateName} (
                          {new Date(p.createdAt).toLocaleDateString('hu-HU')})
                          {p.status !== PassStatus.ACTIVE &&
                            `, ${PASS_STATUS_BADGE[p.status].label.toLowerCase()}`}
                          {debt.kind === 'outstanding' &&
                            `, hátralék: ${debt.debtHuf.toLocaleString('hu-HU')} Ft`}
                          {debt.kind === 'unknown' && ', hátralék nem ismert'}
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div className={fieldGroupClassName}>
                <Label htmlFor={`${fieldId}-amount`}>
                  Fizetett összeg (Ft)
                </Label>
                {/* Az ellenőrzést az `isValidAmount` végzi (`noValidate`); a `min` és a `required`
                    csak a léptetőnek és a felolvasónak szól. Lépésköz nincs: bármely egész Ft jó. */}
                <Input
                  ref={amountInputRef}
                  id={`${fieldId}-amount`}
                  type="number"
                  min={1}
                  required
                  value={amountHuf}
                  onChange={(e) => setPayment({ ...payment, amountHuf: Number(e.target.value) })}
                  aria-invalid={amountInvalid}
                  aria-describedby={`${fieldId}-amount-hint`}
                  className="tabular-nums"
                />
                <span
                  id={`${fieldId}-amount-hint`}
                  className={cn(
                    'text-xs',
                    amountInvalid ? 'text-destructive' : 'text-muted-foreground',
                  )}
                >
                  {amountInvalid
                    ? 'A fizetett összeg legalább 1 Ft-os egész szám legyen. Add meg a befizetett összeget.'
                    : 'Részbefizetés és túlfizetés is rögzíthető.'}
                </span>
              </div>

              <div className={fieldGroupClassName}>
                <Label htmlFor={`${fieldId}-note`}>Megjegyzés</Label>
                <Input
                  id={`${fieldId}-note`}
                  data-barcode-ignore
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Pl. havi tagdíj, részbefizetés"
                />
              </div>
            </div>

            <div className={fieldGroupClassName}>
              <span
                id={`${fieldId}-method`}
                className="text-xs font-semibold text-muted-foreground"
              >
                Fizetési mód
              </span>
              <ToggleGroup
                type="single"
                aria-labelledby={`${fieldId}-method`}
                value={paymentMethod}
                onValueChange={(value) =>
                  value && setPaymentMethod(value as PaymentMethod)
                }
              >
                {PAYMENT_METHODS.map((m) => (
                  <ToggleGroupItem key={m.id} value={m.id}>
                    {m.label}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </div>
            </div>
            ) : (
              <p className="text-[13px] text-muted-foreground">
                A befizetéshez válassz vendéget.
              </p>
            )}
          </DialogBody>

          <DialogFooter>
            {selectedGuest && <DialogSummary
              label="Rögzítendő összeg"
              value={`${amountHuf.toLocaleString('hu-HU')} Ft`}
            />}
            <Button variant="secondary" onClick={onClose}>
              Mégse
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={isSubmitting || !selectedGuest || !hasTarget}
            >
              {isSubmitting ? 'Rögzítés...' : 'Befizetés rögzítése'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
