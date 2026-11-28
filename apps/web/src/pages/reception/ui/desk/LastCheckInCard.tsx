import {
  CheckInResultPayload,
  CheckInStatus,
  greetingForCheckIn,
  GuestDto,
} from '@reform/shared';
import {
  AlertTriangle,
  RotateCcw,
  ShieldCheck,
  Ticket,
  Users,
  Wallet,
} from 'lucide-react';
import React from 'react';
import { isTestEnvironment } from '@/shared/api';
import {
  Alert,
  AlertDescription,
  Avatar,
  Badge,
  Button,
  Card,
  CardActions,
  CardContent,
  CardHeader,
  CardTitle,
  DataList,
  DataListItem,
} from '@/shared/ui';
import {
  CHECK_IN_OVERRIDE_TEXTS,
  DENIED_REASON_LABELS,
  LAST_CHECK_IN_TEXTS as T,
} from '../../model/checkInOverrideTexts';
import {
  deniedReasonCodes,
  hasCheckInDebt,
  lastCheckInPrimaryAction,
  type LastCheckInPrimaryAction,
} from '../../model/lastCheckInActions';
import { CHECK_IN_STATUS_BADGES } from './checkInStatus';
import { formatHuf } from './format';

// A gyorsgombok sorrendje; az elsődleges ezek közül a sor végére kerül (UI-specifikáció 5.1).
const QUICK_ACTIONS = ['deduct', 'payment', 'sell'] as const;

interface LastCheckInCardProps {
  lastCheckIn: CheckInResultPayload | null;
  /** A beolvasott vendég a vendéglistából (adatlap, kezelés levonása). */
  guest: GuestDto | null;
  onOpenGuest: (guest: GuestDto) => void;
  onOpenDeduct: (guest: GuestDto) => void;
  /** Befizetés a beolvasott vendégnek (TICKET-18), tartozásnál ez az elsődleges gyorsgomb. */
  onOpenPayment: (guest: GuestDto) => void;
  onRevoke: (checkInId: string) => void;
  onForceDuplicate: (barcode: string) => void;
  /** Tartozás miatti elutasításnál (TICKET-15): a kivételes beengedés dialógusa. */
  onOverride: (checkIn: CheckInResultPayload) => void;
  onOpenSellForGuestId: (guestId: string, templateId?: string | null) => void;
}

// Az utoljára azonosított vendég: állapot, bérlet, tartozás és a gyorsműveletek.
export const LastCheckInCard: React.FC<LastCheckInCardProps> = ({
  lastCheckIn,
  guest,
  onOpenGuest,
  onOpenDeduct,
  onOpenPayment,
  onRevoke,
  onForceDuplicate,
  onOverride,
  onOpenSellForGuestId,
}) => {
  const statusBadge = lastCheckIn && CHECK_IN_STATUS_BADGES[lastCheckIn.status];
  const isDenied = lastCheckIn?.status === CheckInStatus.DENIED;
  const showsPassBalance =
    (lastCheckIn?.status === CheckInStatus.SUCCESS ||
      lastCheckIn?.status === CheckInStatus.DUPLICATE_SCAN) &&
    lastCheckIn.mode !== 'CIRCUIT_GREETING';
  // A szolgáltatás neve a közös üdvözlés-térképből (TICKET-43), mint a monitoron és a toastban.
  const greeting = lastCheckIn && greetingForCheckIn(lastCheckIn);
  const hasOverdueDues = (lastCheckIn?.overdueAmountHuf ?? 0) > 0;
  const hasPassDebt = (lastCheckIn?.passDebtHuf ?? 0) > 0;
  // Tartozás miatti elutasítás (TICKET-15): az ok a szervertől, kivételes beengedéssel feloldható.
  const canOverride = isDenied && !!lastCheckIn?.overrideAllowed;
  // Az ok szerinti elsődleges gyorsgomb (TICKET-18); a `primary` a gombsor végére kerül.
  const primaryAction = lastCheckIn && lastCheckInPrimaryAction(lastCheckIn);
  const reasonLabels = lastCheckIn
    ? deniedReasonCodes(lastCheckIn).map((code) => DENIED_REASON_LABELS[code])
    : [];
  const isTreatmentOnly =
    lastCheckIn?.status === CheckInStatus.TREATMENT_SELECTION_REQUIRED;

  // Gyorsgombok (TICKET-18): Alkalom levonása, Befizetés (elutasításnál), Új bérlet.
  const quickButton = (action: NonNullable<LastCheckInPrimaryAction>) => {
    const variant = primaryAction === action ? 'primary' : 'secondary';
    if (action === 'deduct') {
      return (
        guest && (
          <Button size="sm" variant={variant} onClick={() => onOpenDeduct(guest)}>
            <Ticket aria-hidden strokeWidth={1.75} />
            {T.deduct}
          </Button>
        )
      );
    }
    if (action === 'payment') {
      return (
        guest &&
        isDenied && (
          <Button size="sm" variant={variant} onClick={() => onOpenPayment(guest)}>
            <Wallet aria-hidden strokeWidth={1.75} />
            {T.payment}
          </Button>
        )
      );
    }
    return (
      lastCheckIn?.guestId && (
        <Button
          size="sm"
          variant={variant}
          onClick={() =>
            onOpenSellForGuestId(
              lastCheckIn.guestId!,
              lastCheckIn.suggestedRenewalTemplateId,
            )
          }
        >
          {T.sell}
        </Button>
      )
    );
  };

  return (
    <Card data-tour="reception.last-check-in">
      <CardHeader>
        <CardTitle>Utoljára azonosított vendég</CardTitle>
        {lastCheckIn && (
          <CardActions className="justify-end">
            <time
              dateTime={lastCheckIn.timestamp}
              className="font-mono text-xs text-muted-foreground"
            >
              {new Date(lastCheckIn.timestamp).toLocaleTimeString('hu-HU', {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </time>
          </CardActions>
        )}
      </CardHeader>

      <CardContent>
        {!lastCheckIn || !statusBadge ? (
          <div className="py-4 text-center text-[13px] text-muted-foreground">
            <p>Még nem történt vendégazonosítás ebben a munkamenetben.</p>
            <p className="mt-1 text-xs">
              {isTestEnvironment()
                ? 'Olvass be egy vonalkódot, vagy válassz egy tesztkártyát.'
                : 'Olvass be egy vonalkódot.'}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <Avatar name={lastCheckIn.guestName} size="lg" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-semibold text-foreground">
                    {lastCheckIn.guestName}
                  </h3>
                  <Badge variant={statusBadge.variant}>{statusBadge.label}</Badge>
                  {lastCheckIn.overridden && (
                    <Badge variant="warning">
                      {CHECK_IN_OVERRIDE_TEXTS.overriddenBadge}
                    </Badge>
                  )}
                  <Badge variant="secondary" dot={false}>
                    {lastCheckIn.mode === 'CIRCUIT_GREETING'
                      ? `${greeting?.kind} (0 levonás)`
                      : `${greeting?.kind}: ${lastCheckIn.serviceName ?? 'Alkalom levonás'}`}
                  </Badge>
                </div>
                <p className="font-mono text-xs text-muted-foreground">
                  #{lastCheckIn.barcode}
                </p>
                {reasonLabels.length > 0 ? (
                  <p className="mt-1 text-[13px] text-foreground">
                    <span className="font-medium">
                      {CHECK_IN_OVERRIDE_TEXTS.deniedReasonTitle}:{' '}
                      {reasonLabels.join(', ')}
                    </span>
                    {lastCheckIn.reason && (
                      <span className="block text-muted-foreground">
                        {lastCheckIn.reason}
                      </span>
                    )}
                  </p>
                ) : isTreatmentOnly ? (
                  <p className="mt-1 text-[13px] text-foreground">
                    <span className="font-medium">{T.treatmentOnlyTitle}</span>
                    <span className="block text-muted-foreground">
                      {T.treatmentOnlyHint}
                    </span>
                  </p>
                ) : (
                  <p className="mt-1 text-[13px] text-foreground">
                    {lastCheckIn.passName ??
                      lastCheckIn.reason ??
                      T.noActivePass}
                  </p>
                )}
              </div>
            </div>

            {hasCheckInDebt(lastCheckIn) && (
              <Alert variant="destructive">
                <AlertTriangle aria-hidden strokeWidth={1.75} />
                <AlertDescription>
                  {hasOverdueDues && (
                    <p>
                      Havi tagdíj elmaradás (csak a recepción látható):{' '}
                      {formatHuf(lastCheckIn.overdueAmountHuf!)} (
                      {lastCheckIn.overdueDays ?? 1} nap késés)
                    </p>
                  )}
                  {/* Bérlet-hátralék (TICKET-14): az összeget a szerver adja. */}
                  {hasPassDebt && (
                    <p>
                      Bérlet-hátralék: {formatHuf(lastCheckIn.passDebtHuf!)}
                      {lastCheckIn.passDebtSince &&
                        ` (${new Date(lastCheckIn.passDebtSince).toLocaleDateString('hu-HU')} óta)`}
                      {lastCheckIn.passDebtDays !== undefined &&
                        `, a vásárlás óta ${lastCheckIn.passDebtDays} nap`}
                    </p>
                  )}
                  {lastCheckIn.passDebtUnknown && (
                    <p>
                      Egy bérlet hátraléka nem ismert, ellenőrizd az adatlapon.
                    </p>
                  )}
                </AlertDescription>
              </Alert>
            )}

            {showsPassBalance && (
              <DataList>
                <DataListItem label="Fennmaradó">
                  {lastCheckIn.remainingPasses === 'Korlátlan'
                    ? 'Korlátlan'
                    : `${lastCheckIn.remainingPasses} / ${lastCheckIn.totalPasses ?? '?'} alkalom`}
                </DataListItem>
                <DataListItem label="Érvényes">
                  {lastCheckIn.expirationDate
                    ? new Date(lastCheckIn.expirationDate).toLocaleDateString(
                        'hu-HU',
                      )
                    : '—'}
                </DataListItem>
              </DataList>
            )}

            <div className="flex flex-wrap items-center gap-2">
              {guest && (
                <Button size="sm" onClick={() => onOpenGuest(guest)}>
                  <Users aria-hidden strokeWidth={1.75} />
                  {T.guestSheet}
                </Button>
              )}

              {lastCheckIn.status === CheckInStatus.SUCCESS &&
                lastCheckIn.checkInId && (
                  <Button
                    size="sm"
                    onClick={() => onRevoke(lastCheckIn.checkInId!)}
                  >
                    <RotateCcw aria-hidden strokeWidth={1.75} />
                    Sztornó
                  </Button>
                )}

              {lastCheckIn.status === CheckInStatus.DUPLICATE_SCAN && (
                <Button
                  size="sm"
                  onClick={() => onForceDuplicate(lastCheckIn.barcode)}
                >
                  Mégis rögzítés
                </Button>
              )}

              {canOverride && (
                <Button size="sm" onClick={() => onOverride(lastCheckIn)}>
                  <ShieldCheck aria-hidden strokeWidth={1.75} />
                  {CHECK_IN_OVERRIDE_TEXTS.action}
                </Button>
              )}

              {QUICK_ACTIONS.filter((a) => a !== primaryAction).map((a) => (
                <React.Fragment key={a}>{quickButton(a)}</React.Fragment>
              ))}
              {primaryAction && quickButton(primaryAction)}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
