import { DateTime } from '@/components/date-time';
import { Badge } from '@/components/ui/badge';
import { VisitorQrBadge } from '@/components/visitor-qr-badge';
import PublicShellLayout from '@/layouts/public-shell-layout';
import { type SharedData } from '@/types';
import { Head, usePage } from '@inertiajs/react';
import { Building2, Car, CheckCircle2, Clock, ShieldAlert, UserCheck } from 'lucide-react';

interface PublicPassProps {
    pass: {
        visitor_name: string;
        unit_number: string;
        purpose: string;
        vehicle_plate: string | null;
        entry_code: string;
        pass_token: string;
        status: 'expected' | 'checked_in' | 'checked_out' | 'cancelled' | 'expired';
        valid_from: string;
        valid_until: string;
        checked_in_at: string | null;
        checked_out_at: string | null;
    };
}

const STATUS_CONFIG: Record<
    PublicPassProps['pass']['status'],
    { label: string; banner: string; badge: string; message: string }
> = {
    expected: {
        label: 'Valid for Entry',
        banner: 'bg-teal-500/10 text-teal-800 dark:text-teal-200 border-teal-500/30',
        badge: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
        message: 'Show this entry code to building security at the gate.',
    },
    checked_in: {
        label: 'Checked In',
        banner: 'bg-emerald-500/10 text-emerald-800 dark:text-emerald-200 border-emerald-500/30',
        badge: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
        message: 'Visitor has checked in at the gate.',
    },
    checked_out: {
        label: 'Checked Out',
        banner: 'bg-slate-500/10 text-slate-700 dark:text-slate-300 border-slate-500/30',
        badge: 'bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30',
        message: 'This visit is complete.',
    },
    cancelled: {
        label: 'Cancelled',
        banner: 'bg-rose-500/10 text-rose-800 dark:text-rose-200 border-rose-500/30',
        badge: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30',
        message: 'This pass was cancelled by the resident and is no longer valid.',
    },
    expired: {
        label: 'Expired',
        banner: 'bg-zinc-500/10 text-zinc-700 dark:text-zinc-300 border-zinc-500/30',
        badge: 'bg-zinc-500/15 text-zinc-600 dark:text-zinc-400 border-zinc-500/30',
        message: 'The valid window for this pass has ended.',
    },
};

export default function PublicVisitorPassShow({ pass }: PublicPassProps) {
    const { branding, name } = usePage<SharedData>().props;
    const appName = branding?.name || name;
    const cfg = STATUS_CONFIG[pass.status];

    return (
        <PublicShellLayout>
            <Head title={`Visitor Pass · ${pass.entry_code}`} />
            <div className="mx-auto max-w-md py-4">
                <div className="border-border bg-card overflow-hidden rounded-2xl border shadow-sm">
                    <div className="bg-slate-900 px-6 py-5 text-white">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2 text-xs font-medium tracking-wider text-teal-300 uppercase">
                                <Building2 className="h-4 w-4" />
                                {appName} · Digital Visitor Pass
                            </div>
                            <Badge variant="outline" className={cfg.badge}>
                                {cfg.label}
                            </Badge>
                        </div>
                        <h1 className="mt-3 text-2xl font-semibold tracking-tight">{pass.visitor_name}</h1>
                        <p className="mt-0.5 text-sm text-slate-300">
                            Visiting Unit <span className="font-semibold text-white">{pass.unit_number}</span> · {pass.purpose}
                        </p>
                    </div>

                    <div className="space-y-5 p-6">
                        <div className={`flex items-start gap-2.5 rounded-lg border p-3 text-xs ${cfg.banner}`}>
                            {pass.status === 'cancelled' || pass.status === 'expired' ? (
                                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                            ) : pass.status === 'checked_in' ? (
                                <UserCheck className="mt-0.5 h-4 w-4 shrink-0" />
                            ) : (
                                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                            )}
                            <span>{cfg.message}</span>
                        </div>

                        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed p-5 text-center">
                            <VisitorQrBadge code={pass.entry_code} token={pass.pass_token} size={168} />
                            <div>
                                <p className="text-muted-foreground text-xs tracking-wider uppercase">Gate Entry Code</p>
                                <p className="mt-1 font-mono text-3xl font-bold tracking-widest">{pass.entry_code}</p>
                            </div>
                        </div>

                        <div className="space-y-2 text-sm">
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-muted-foreground flex items-center gap-1.5">
                                    <Clock className="h-4 w-4" />
                                    Valid From
                                </span>
                                <span className="font-medium">
                                    <DateTime value={pass.valid_from} />
                                </span>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-muted-foreground flex items-center gap-1.5">
                                    <Clock className="h-4 w-4" />
                                    Valid Until
                                </span>
                                <span className="font-medium">
                                    <DateTime value={pass.valid_until} />
                                </span>
                            </div>
                            {pass.vehicle_plate && (
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-muted-foreground flex items-center gap-1.5">
                                        <Car className="h-4 w-4" />
                                        Vehicle Plate
                                    </span>
                                    <span className="font-mono font-medium">{pass.vehicle_plate}</span>
                                </div>
                            )}
                            {pass.checked_in_at && (
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-muted-foreground">Checked In At</span>
                                    <span className="font-medium">
                                        <DateTime value={pass.checked_in_at} />
                                    </span>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </PublicShellLayout>
    );
}
