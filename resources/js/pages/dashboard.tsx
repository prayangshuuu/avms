import { CopyButton } from '@/components/copy-button';
import { DateTime } from '@/components/date-time';
import { ResourceView } from '@/components/resource-view';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useApiResource } from '@/hooks/use-api-resource';
import AppLayout from '@/layouts/app-layout';
import { API_ENDPOINTS, appRoute } from '@/lib/routes';
import { type BreadcrumbItem, type SharedData } from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowUpRight, CheckCircle2, Clock, Plus, QrCode, ShieldCheck } from 'lucide-react';

export interface VisitorPassItem {
    id: number;
    unit_number: string;
    visitor_name: string;
    visitor_phone: string | null;
    purpose: 'guest' | 'delivery' | 'service' | 'other';
    vehicle_plate: string | null;
    notes: string | null;
    entry_code: string;
    pass_token: string;
    share_url: string;
    status: 'expected' | 'checked_in' | 'checked_out' | 'cancelled' | 'expired';
    valid_from: string;
    valid_until: string;
    checked_in_at: string | null;
    checked_out_at: string | null;
    created_at: string | null;
}

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Dashboard',
        href: appRoute('dashboard'),
    },
];

const STATUS_BADGE: Record<VisitorPassItem['status'], string> = {
    expected: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
    checked_in: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
    checked_out: 'bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30',
    cancelled: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30',
    expired: 'bg-zinc-500/15 text-zinc-600 dark:text-zinc-400 border-zinc-500/30',
};

const STATUS_LABEL: Record<VisitorPassItem['status'], string> = {
    expected: 'Expected',
    checked_in: 'Checked In',
    checked_out: 'Checked Out',
    cancelled: 'Cancelled',
    expired: 'Expired',
};

export default function Dashboard() {
    const { auth, branding } = usePage<SharedData>().props;
    const user = auth.user;
    const passesRes = useApiResource<VisitorPassItem[]>(API_ENDPOINTS.visitorPassesSummary);
    const passes = passesRes.data ?? [];

    const expectedCount = passes.filter((p) => p.status === 'expected').length;
    const checkedInCount = passes.filter((p) => p.status === 'checked_in').length;
    const totalCount = passesRes.meta?.total ?? passes.length;

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Dashboard" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">Welcome back{user ? `, ${user.name}` : ''}</h1>
                        <p className="text-muted-foreground text-sm">{branding.name} · Manage your apartment visitor passes and gate arrivals.</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <Button asChild>
                            <Link href={appRoute('passes.index')}>
                                <Plus className="h-4 w-4" />
                                New Visitor Pass
                            </Link>
                        </Button>
                    </div>
                </div>

                <div className="border-border bg-card grid grid-cols-1 divide-y rounded-xl border sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                    <Link href={appRoute('passes.index')} className="hover:bg-muted/40 flex flex-col gap-1 p-4 transition-colors">
                        <span className="text-muted-foreground flex items-center justify-between text-xs font-medium">
                            Expected Visitors
                            <Clock className="h-3.5 w-3.5" />
                        </span>
                        {passesRes.loading ? (
                            <Skeleton className="mt-1 h-7 w-12" />
                        ) : (
                            <span className="text-2xl font-semibold tabular-nums">{expectedCount}</span>
                        )}
                    </Link>

                    <Link href={appRoute('passes.index')} className="hover:bg-muted/40 flex flex-col gap-1 p-4 transition-colors">
                        <span className="text-muted-foreground flex items-center justify-between text-xs font-medium">
                            Checked In Now
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                        </span>
                        {passesRes.loading ? (
                            <Skeleton className="mt-1 h-7 w-12" />
                        ) : (
                            <span className="text-2xl font-semibold tabular-nums">{checkedInCount}</span>
                        )}
                    </Link>

                    <Link href={appRoute('passes.index')} className="hover:bg-muted/40 flex flex-col gap-1 p-4 transition-colors">
                        <span className="text-muted-foreground flex items-center justify-between text-xs font-medium">
                            Total Passes
                            <QrCode className="h-3.5 w-3.5" />
                        </span>
                        {passesRes.loading ? (
                            <Skeleton className="mt-1 h-7 w-12" />
                        ) : (
                            <span className="text-2xl font-semibold tabular-nums">{totalCount}</span>
                        )}
                    </Link>
                </div>

                <div className="border-border bg-card rounded-xl border p-5">
                    <div className="mb-4 flex items-center justify-between">
                        <div>
                            <h2 className="text-base font-semibold">Recent Visitor Passes</h2>
                            <p className="text-muted-foreground text-xs">Share pass links with your guests for fast gate check-in.</p>
                        </div>
                        <Button variant="ghost" size="sm" asChild>
                            <Link href={appRoute('passes.index')}>
                                View all
                                <ArrowUpRight className="h-3.5 w-3.5" />
                            </Link>
                        </Button>
                    </div>

                    <ResourceView
                        resource={passesRes}
                        empty="No visitor passes yet. Create your first visitor pass to generate a shareable entry code and QR badge."
                    >
                        {(items) => (
                            <div className="divide-border divide-y">
                                {items.map((pass) => (
                                    <div key={pass.id} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between">
                                        <div className="space-y-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="font-medium">{pass.visitor_name}</span>
                                                <Badge variant="outline" className={STATUS_BADGE[pass.status]}>
                                                    {STATUS_LABEL[pass.status]}
                                                </Badge>
                                                <span className="bg-muted rounded px-2 py-0.5 font-mono text-xs font-semibold">
                                                    {pass.entry_code}
                                                </span>
                                            </div>
                                            <p className="text-muted-foreground text-xs">
                                                Unit {pass.unit_number} · {pass.purpose} · Valid until <DateTime value={pass.valid_until} />
                                            </p>
                                        </div>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <CopyButton value={pass.share_url} label="Copy Link" />
                                            <Button variant="outline" size="sm" asChild>
                                                <a href={`/passes/${pass.pass_token}`} target="_blank" rel="noreferrer">
                                                    Open Pass
                                                    <ArrowUpRight className="h-3.5 w-3.5" />
                                                </a>
                                            </Button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </ResourceView>
                </div>

                <div className="border-border bg-card flex items-center justify-between rounded-xl border p-4">
                    <div className="flex items-center gap-3">
                        <ShieldCheck className="text-muted-foreground h-5 w-5" />
                        <div>
                            <p className="text-sm font-medium">Account Security & Privacy</p>
                            <p className="text-muted-foreground text-xs">Manage passkeys, two-factor authentication, and active sessions.</p>
                        </div>
                    </div>
                    <Button variant="outline" size="sm" asChild>
                        <Link href={appRoute('security.mfa')}>Security</Link>
                    </Button>
                </div>
            </div>
        </AppLayout>
    );
}
