import { Badge } from '@/components/ui/badge';

export type VisitorPassStatusValue = 'expected' | 'checked_in' | 'checked_out' | 'cancelled' | 'expired';
export type VisitorPassPurposeValue = 'guest' | 'delivery' | 'service' | 'other';

const STATUS_BADGE_CLASSES: Record<VisitorPassStatusValue, string> = {
    expected: 'border-amber-500/30 bg-amber-500/15 text-amber-700 dark:text-amber-300',
    checked_in: 'border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
    checked_out: 'border-slate-500/30 bg-slate-500/15 text-slate-700 dark:text-slate-300',
    cancelled: 'border-rose-500/30 bg-rose-500/15 text-rose-700 dark:text-rose-300',
    expired: 'border-zinc-500/30 bg-zinc-500/15 text-zinc-600 dark:text-zinc-400',
};

export const VISITOR_PASS_STATUS_LABELS: Record<VisitorPassStatusValue, string> = {
    expected: 'Expected',
    checked_in: 'Checked In',
    checked_out: 'Checked Out',
    cancelled: 'Cancelled',
    expired: 'Expired',
};

export const VISITOR_PASS_PURPOSE_LABELS: Record<VisitorPassPurposeValue, string> = {
    guest: 'Guest',
    delivery: 'Delivery',
    service: 'Service',
    other: 'Other',
};

export function VisitorPassStatusBadge({ status, label }: { status: VisitorPassStatusValue; label?: string }) {
    return (
        <Badge variant="outline" className={`shrink-0 whitespace-nowrap ${STATUS_BADGE_CLASSES[status]}`}>
            {label ?? VISITOR_PASS_STATUS_LABELS[status]}
        </Badge>
    );
}
