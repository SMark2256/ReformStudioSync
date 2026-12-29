import {
  greetingFor,
  GuestDto,
  isOccasionPassType,
  passCoversService,
  PassStatus,
  PassType,
  ServiceDto,
  womenOnlyAccess,
} from '@reform/shared';
import React, { useId, useState } from 'react';
import {
  formatPassExpiry,
  GuestPicker,
  withSelectableGuest,
} from '@/entities/guest';
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Badge,
  Button,
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
} from '@/shared/ui';

// Választható elem (kezelés, bérlet): `secondary` gomb, a kijelölt `aria-pressed`, halvány
// kiemelő háttérrel. A levonás csak a `primary` gombbal történik.
const optionClassName =
  'h-auto whitespace-normal coarse:h-auto coarse:min-h-11 aria-pressed:border-primary aria-pressed:bg-primary-soft';

const blockTitleClassName = 'mb-2 text-xs font-semibold text-muted-foreground';

interface DeductTreatmentModalProps {
  isOpen: boolean;
  initialGuest: GuestDto | null;
  /** Előre kijelölt kezelés (pl. beolvasás után, ha csak egy jöhet szóba). */
  initialServiceId?: string | null;
  /** Előre kijelölt bérlet (pl. beolvasás után, ha csak egy jöhet szóba). */
  initialPassId?: string | null;
  /** Tájékoztató az ablak tetején (pl. miért nyílt meg a beolvasás után). */
  notice?: string;
  guests: GuestDto[];
  services: ServiceDto[];
  isSubmitting?: boolean;
  onClose: () => void;
  onConfirmDeduct: (data: {
    guestId: string;
    passId: string;
    serviceId: string;
    operationKey: string;
    note?: string;
  }) => void;
  onOpenSellPass?: (guest: GuestDto) => void;
}

export const DeductTreatmentModal: React.FC<DeductTreatmentModalProps> = (props) =>
  props.isOpen ? (
    <DeductForm key={props.initialGuest?.id} {...props} />
  ) : null;

const DeductForm: React.FC<DeductTreatmentModalProps> = ({
  initialGuest,
  initialServiceId,
  initialPassId,
  notice,
  guests,
  services,
  isSubmitting = false,
  onClose,
  onConfirmDeduct,
  onOpenSellPass,
}) => {
  const fieldId = useId();
  const [selectedGuestId, setSelectedGuestId] = useState(initialGuest?.id ?? '');
  const [passId, setPassId] = useState(initialPassId);
  const [note, setNote] = useState<string>('');
  const [showErrors, setShowErrors] = useState(false);

  const treatmentServices = services.filter((s) => s.isActive);

  const [chosenServiceId, setChosenServiceId] = useState(initialServiceId ?? '');

  const guestOptions = withSelectableGuest(guests, initialGuest);
  const selectedGuest =
    guestOptions.find((g) => g.id === selectedGuestId) ?? null;

  // Csak nőknek szóló kezelés és ilyen szolgáltatáshoz kötött bérlet férfi vendéggel nem választható
  // (TICKET-42, a szerver is ellenőrzi).
  const isWomenOnly = (serviceId: string | null | undefined) =>
    !!services.find((s) => s.id === serviceId)?.womenOnly;
  const isBlocked = (serviceId: string | null | undefined) =>
    womenOnlyAccess(selectedGuest?.gender, isWomenOnly(serviceId)) === 'DENIED';

  // A szerver szabálya: csak aktív (számolt állapot) bérlet, és ha szolgáltatáshoz kötött, csak arra a kezelésre.
  const openPasses = (selectedGuest?.passes ?? []).filter(
    (p) => p.status === PassStatus.ACTIVE && !isBlocked(p.serviceId),
  );
  // Ha a vendég bérletei egyetlen kezelésre szólnak, az a kijelölt; különben a recepciós választ
  // (TICKET-78).
  const passServiceIds = [...new Set(openPasses.map((p) => p.serviceId ?? ''))];
  const onlyServiceId = passServiceIds.length === 1 ? passServiceIds[0] : '';
  const selectedServiceId =
    treatmentServices.find((s) => s.id === (chosenServiceId || onlyServiceId))?.id ?? '';
  const activePasses = selectedServiceId
    ? openPasses.filter((p) => passCoversService(p.serviceId, selectedServiceId))
    : [];

  const selectedPass =
    activePasses.find((p) => p.id === passId) ??
    activePasses.find((p) => p.serviceId === selectedServiceId) ??
    activePasses[0];
  const selectedService = treatmentServices.find(
    (s) => s.id === selectedServiceId && !isBlocked(s.id),
  );
  const genderMissing =
    !!selectedGuest &&
    womenOnlyAccess(
      selectedGuest.gender,
      isWomenOnly(selectedService?.id) || isWomenOnly(selectedPass?.serviceId),
    ) === 'GENDER_MISSING';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || !selectedGuest) return;
    if (!selectedPass || !selectedService) {
      setShowErrors(true);
      return;
    }
    onConfirmDeduct({
      guestId: selectedGuest.id,
      passId: selectedPass.id,
      serviceId: selectedServiceId,
      operationKey: `deduct-${selectedPass.id}-${Date.now()}`,
      note: note.trim() || undefined,
    });
  };

  const serviceError = showErrors && !selectedService;
  const passError = showErrors && !!selectedGuest && !selectedPass;

  const remainingAfterDeduction =
    selectedPass && isOccasionPassType(selectedPass.type)
      ? Math.max(0, (selectedPass.remainingPasses ?? 1) - 1)
      : 'Korlátlan';

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent onInteractOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>
            Alkalmas Kezelés Kiválasztása & Bérlet Levonás
          </DialogTitle>
          <DialogDescription>
            Kezelés kiválasztása, bérletellenőrzés és egy alkalom levonása.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && e.target instanceof HTMLInputElement && e.target.type === 'search') {
              e.preventDefault();
            }
          }}
          className="flex min-h-0 flex-1 flex-col"
        >
          <DialogBody className="space-y-5">
            {notice && selectedGuestId === initialGuest?.id && (
              <Alert>
                <AlertDescription>{notice}</AlertDescription>
              </Alert>
            )}

              <GuestPicker
                guests={guestOptions}
                value={selectedGuestId}
                onChange={(guestId) => {
                  if (guestId === selectedGuestId) return;
                  setSelectedGuestId(guestId);
                  setChosenServiceId('');
                  setPassId(null);
                  setNote('');
                  setShowErrors(false);
                }}
                describeGuest={(g) =>
                  `${
                    (g.passes ?? []).filter(
                      (p) => p.status === PassStatus.ACTIVE,
                    ).length
                  } aktív bérlet`
                }
              />
            {selectedGuest ? (
            <div className="space-y-5">
            <div
              role="group"
              aria-labelledby={`${fieldId}-services`}
              aria-describedby={
                serviceError ? `${fieldId}-services-error` : undefined
              }
            >
              <h3 id={`${fieldId}-services`} className={blockTitleClassName}>
                Kezelés (a vendégmonitoron is megjelenik)
              </h3>
              {treatmentServices.length === 0 ? (
                <Alert>
                  <AlertDescription>
                    <AlertTitle>Még nincs kezelés felvéve.</AlertTitle>
                    Alkalom levonásához előbb egy admin vegyen fel kezelést a
                    Bérletek és termékek oldalon.
                  </AlertDescription>
                </Alert>
              ) : (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {treatmentServices.map((srv) => (
                    <Button
                      key={srv.id}
                      variant="secondary"
                      aria-pressed={srv.id === selectedServiceId}
                      disabled={isBlocked(srv.id)}
                      onClick={() => {
                        if (srv.id !== selectedServiceId) setPassId(null);
                        setChosenServiceId(srv.id);
                      }}
                      className={`${optionClassName} flex-col items-start gap-0.5 p-3 text-left`}
                    >
                      <span className="text-[13px] font-semibold text-foreground">
                        {srv.name}
                      </span>
                      <span className="text-xs font-normal text-muted-foreground">
                        {isBlocked(srv.id)
                          ? 'Csak nőknek, férfi vendéggel nem választható'
                          : `${srv.durationMinutes} perc, ${srv.priceHuf.toLocaleString('hu-HU')} Ft`}
                      </span>
                    </Button>
                  ))}
                </div>
              )}
              {serviceError && (
                <p
                  id={`${fieldId}-services-error`}
                  role="alert"
                  className="mt-2 text-xs text-destructive"
                >
                  {treatmentServices.length === 0
                    ? 'Kezelés nélkül nem vonható le alkalom. Előbb vegyél fel kezelést.'
                    : 'Nincs kiválasztott kezelés. Válaszd ki, melyik kezelésre vonod le az alkalmat.'}
                </p>
              )}
            </div>

            <div role="group" aria-labelledby={`${fieldId}-passes`}>
              <h3 id={`${fieldId}-passes`} className={blockTitleClassName}>
                Aktív bérlet ({activePasses.length} elérhető)
              </h3>

              {openPasses.length > 0 && !selectedServiceId ? (
                <p className="text-[13px] text-muted-foreground">
                  A vendégnek több kezelésre is van bérlete. Válaszd ki, melyikre jött.
                </p>
              ) : activePasses.length === 0 ? (
                <Alert variant="destructive" className="flex-wrap items-center">
                  <AlertDescription>
                    <AlertTitle>Nincs felhasználható aktív bérlet.</AlertTitle>
                    {openPasses.length > 0
                      ? 'A vendég érvényes bérlete nem erre a kezelésre szól.'
                      : 'A vendégnek nincs érvényes bérlete, vagy minden alkalma elfogyott, illetve fagyasztva van.'}
                  </AlertDescription>
                  {selectedGuest && onOpenSellPass && (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        onClose();
                        onOpenSellPass(selectedGuest);
                      }}
                    >
                      Új bérlet eladása
                    </Button>
                  )}
                </Alert>
              ) : (
                <div className="space-y-2">
                  {activePasses.map((p) => {
                    const rem = p.remainingPasses ?? 0;
                    const isLow =
                      p.type === PassType.OCCASION_BASED && rem <= 2;

                    return (
                      <Button
                        key={p.id}
                        variant="secondary"
                        aria-pressed={p.id === selectedPass?.id}
                        onClick={() => setPassId(p.id)}
                        className={`${optionClassName} w-full flex-wrap justify-between gap-2 p-3 text-left`}
                      >
                        <span className="flex min-w-0 flex-col gap-0.5">
                          <span className="flex flex-wrap items-center gap-2">
                            <span className="text-[13px] font-semibold text-foreground">
                              {p.passTemplateName}
                            </span>
                            {isLow && (
                              <Badge variant="warning">
                                Már csak {rem} alkalom
                              </Badge>
                            )}
                          </span>
                          <span className="text-xs font-normal text-muted-foreground">
                            Érvényes: {formatPassExpiry(p)}, eddig felhasznált: {p.usedPassesCount ?? 0} alk.
                          </span>
                        </span>
                        <span className="flex flex-col items-end">
                          <span className="text-xs font-normal text-muted-foreground">
                            Jelenlegi egyenleg
                          </span>
                          <span className="text-[13px] font-semibold tabular-nums text-foreground">
                            {p.type === PassType.TIME_BASED
                              ? 'Korlátlan'
                              : `${rem} / ${p.totalPasses} db`}
                          </span>
                        </span>
                      </Button>
                    );
                  })}
                </div>
              )}
              {passError && activePasses.length > 0 && (
                <p role="alert" className="mt-2 text-xs text-destructive">
                  Nincs kiválasztott bérlet. Válaszd ki, melyik bérletből vonod
                  le az alkalmat.
                </p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor={`${fieldId}-note`}>
                Megjegyzés a kezeléshez (nem kötelező)
              </Label>
              <Input
                id={`${fieldId}-note`}
                data-barcode-ignore
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Pl. Hypoxi L250 gép, 30 perc"
              />
            </div>

            {genderMissing && (
              <Alert>
                <AlertDescription>
                  Ez a kezelés csak nőknek szól, de a vendég neme nincs
                  megadva. Pótold a vendégadatlapon.
                </AlertDescription>
              </Alert>
            )}

            {selectedGuest && selectedPass && selectedService && (
              <Alert>
                <AlertDescription>
                  <AlertTitle className="text-xs text-muted-foreground">
                    A vendégmonitoron levonás után
                  </AlertTitle>
                  „Üdvözlünk, {selectedGuest.lastName} {selectedGuest.firstName}
                  ! {selectedService.name}. Hátralévő alkalmak:{' '}
                  {remainingAfterDeduction}. {greetingFor(selectedService).wish}”
                </AlertDescription>
              </Alert>
            )}
            </div>
            ) : (
              <p className="text-[13px] text-muted-foreground">
                Válaszd ki, kinek a bérletéből vonod le az alkalmat.
              </p>
            )}
          </DialogBody>

          <DialogFooter>
            <Button variant="secondary" onClick={onClose}>
              Mégse
            </Button>
            <Button type="submit" variant="primary" disabled={isSubmitting || !selectedGuest}>
              {isSubmitting ? 'Levonás...' : '1 Alkalom Levonása & Üdvözlés'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
