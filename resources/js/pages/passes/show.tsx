import { CopyButton } from '@/components/copy-button';
import { DateTime } from '@/components/date-time';
import {
    VISITOR_PASS_PURPOSE_LABELS,
    VisitorPassStatusBadge,
    type VisitorPassPurposeValue,
    type VisitorPassStatusValue,
} from '@/components/visitor-pass-status-badge';
import { VisitorQrBadge } from '@/components/visitor-qr-badge';
import PublicShellLayout from '@/layouts/public-shell-layout';
import { type SharedData } from '@/types';
import { Head, usePage } from '@inertiajs/react';
import { Building2, Car, CheckCircle2, Clock, ShieldAlert, UserCheck } from 'lucide-react';

interface PublicPassProps {
    pass: {
        visitor_name: string;
        unit_number: string;
        purpose: VisitorPassPurposeValue;
        vehicle_plate: string | null;
        entry_code: string;
        pass_token: string;
        status: VisitorPassStatusValue;
        valid_from: string;
        valid_until: string;
        checked_in_at: string | null;
        checked_out_at: string | null;
    };
}

const STATUS_CONFIG: Record<VisitorPassStatusValue, { label: string; banner: string; message: string }> = {
    expected: {
        label: 'Valid for Entry',
        banner: 'border-teal-500/30 bg-teal-500/10 text-teal-800 dark:text-teal-200',
        message: 'Show this entry code to building security at the gate.',
    },
    checked_in: {
        label: 'Checked In',
        banner: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200',
        message: 'Visitor has checked in at the gate.',
    },
    checked_out: {
        label: 'Checked Out',
        banner: 'border-slate-500/30 bg-slate-500/10 text-slate-700 dark:text-slate-300',
        message: 'This visit is complete.',
    },
    cancelled: {
        label: 'Cancelled',
        banner: 'border-rose-500/30 bg-rose-500/10 text-rose-800 dark:text-rose-200',
        message: 'This pass was cancelled by the resident and is no longer valid.',
    },
    expired: {
        label: 'Expired',
        banner: 'border-zinc-500/30 bg-zinc-500/10 text-zinc-700 dark:text-zinc-300',
        message: 'The valid window for this pass has ended.',
    },
};

export default function PublicVisitorPassShow({ pass }: PublicPassProps) {
    const { branding, name } = usePage<SharedData>().props;
    const appName = branding?.name || name;
    const cfg = STATUS_CONFIG[pass.status];
    const purposeLabel = VISITOR_PASS_PURPOSE_LABELS[pass.purpose] ?? pass.purpose;

    return (
        <PublicShellLayout>
            <Head title={`Visitor Pass · ${pass.entry_code}`} />
            <div className="mx-auto max-w-md py-4">
                <div className="border-border bg-card overflow-hidden rounded-2xl border shadow-md">
                    <div className="bg-slate-900 px-5 py-5 text-white sm:px-6">
                        <div className="flex items-center justify-between gap-3">
                            <div className="flex min-w-0 items-center gap-2 text-xs font-medium tracking-wider text-teal-300 uppercase">
                                <Building2 className="h-4 w-4 shrink-0" />
                                <span className="truncate">{appName} Pass</span>
                            </div>
                            <VisitorPassStatusBadge status={pass.status} label={cfg.label} darkSurface />
                        </div>
                        <h1 className="mt-3 text-2xl font-semibold tracking-[-0.02em] text-balance">{pass.visitor_name}</h1>
                        <p className="mt-1 text-sm text-slate-300">
                            Visiting Unit <span className="font-semibold text-white">{pass.unit_number}</span> · {purposeLabel}
                        </p>
                    </div>

                    <div className="space-y-5 p-5 sm:p-6">
                        <div className={`flex items-start gap-2.5 rounded-lg border p-3 text-xs leading-relaxed ${cfg.banner}`}>
                            {pass.status === 'cancelled' || pass.status === 'expired' ? (
                                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                            ) : pass.status === 'checked_in' ? (
                                <UserCheck className="mt-0.5 h-4 w-4 shrink-0" />
                            ) : (
                                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                            )}
                            <span>{cfg.message}</span>
                        </div>

                        <div className="border-border flex flex-col items-center gap-3 rounded-xl border border-dashed p-5 text-center">
                            <VisitorQrBadge code={pass.entry_code} token={pass.pass_token} size={172} />
                            <div>
                                <p className="text-muted-foreground text-[11px] font-medium tracking-wider uppercase">Gate Entry Code</p>
                                <p className="mt-1 font-mono text-3xl font-bold tracking-widest tabular-nums">{pass.entry_code}</p>
                            </div>
                            <CopyButton value={pass.entry_code} label="Copy Code" />
                        </div>

                        <dl className="divide-border divide-y text-sm">
                            <div className="flex items-center justify-between gap-3 py-2.5">
                                <dt className="text-muted-foreground flex items-center gap-1.5">
                                    <Clock className="h-4 w-4 shrink-0" />
                                    Valid From
                                </dt>
                                <dd className="text-right font-medium tabular-nums">
                                    <DateTime value={pass.valid_from} />
                                </dd>
                            </div>
                            <div className="flex items-center justify-between gap-3 py-2.5">
                                <dt className="text-muted-foreground flex items-center gap-1.5">
                                    <Clock className="h-4 w-4 shrink-0" />
                                    Valid Until
                                </dt>
                                <dd className="text-right font-medium tabular-nums">
                                    <DateTime value={pass.valid_until} />
                                </dd>
                            </div>
                            {pass.vehicle_plate && (
                                <div className="flex items-center justify-between gap-3 py-2.5">
                                    <dt className="text-muted-foreground flex items-center gap-1.5">
                                        <Car className="h-4 w-4 shrink-0" />
                                        Vehicle Plate
                                    </dt>
                                    <dd className="font-mono font-medium">{pass.vehicle_plate}</dd>
                                </div>
                            )}
                            {pass.checked_in_at && (
                                <div className="flex items-center justify-between gap-3 py-2.5">
                                    <dt className="text-muted-foreground">Checked In At</dt>
                                    <dd className="text-right font-medium tabular-nums">
                                        <DateTime value={pass.checked_in_at} />
                                    </dd>
                                </div>
                            )}
                            {pass.checked_out_at && (
                                <div className="flex items-center justify-between gap-3 py-2.5">
                                    <dt className="text-muted-foreground">Checked Out At</dt>
                                    <dd className="text-right font-medium tabular-nums">
                                        <DateTime value={pass.checked_out_at} />
                                    </dd>
                                </div>
                            )}
                        </dl>
                    </div>
                </div>
            </div>
        </PublicShellLayout>
    );
}
