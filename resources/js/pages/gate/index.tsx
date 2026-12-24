import { DateTime } from '@/components/date-time';
import { ResourceView } from '@/components/resource-view';
import { SubmitButton } from '@/components/submit-button';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { VISITOR_PASS_PURPOSE_LABELS, VISITOR_PASS_STATUS_LABELS, VisitorPassStatusBadge } from '@/components/visitor-pass-status-badge';
import { useApiResource } from '@/hooks/use-api-resource';
import AppLayout from '@/layouts/app-layout';
import { ApiRequestError, apiRequest } from '@/lib/api';
import { API_ENDPOINTS, appRoute } from '@/lib/routes';
import { toast } from '@/lib/toast';
import { type VisitorPassItem } from '@/pages/dashboard';
import { type BreadcrumbItem } from '@/types';
import { Head } from '@inertiajs/react';
import { CheckCircle2, Clock, LogIn, LogOut, Search, ShieldCheck, X } from 'lucide-react';
import { FormEvent, useState } from 'react';

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Gate Check-In', href: appRoute('gate.index') }];

export default function GateIndex() {
    const [entryCode, setEntryCode] = useState('');
    const [lookingUp, setLookingUp] = useState(false);
    const [lookupError, setLookupError] = useState<string | null>(null);
    const [lookedUpPass, setLookedUpPass] = useState<VisitorPassItem | null>(null);

    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState<string>('all');
    const [busyId, setBusyId] = useState<number | null>(null);

    const params = new URLSearchParams();
    if (search.trim()) {
        params.set('q', search.trim());
    }
    if (statusFilter !== 'all') {
        params.set('status', statusFilter);
    }
    const queryString = params.toString();
    const listUrl = queryString ? `${API_ENDPOINTS.gatePasses}?${queryString}` : API_ENDPOINTS.gatePasses;
    const passesRes = useApiResource<VisitorPassItem[]>(listUrl);
    const passes = passesRes.data ?? [];
    const expectedCount = passes.filter((p) => p.status === 'expected').length;
    const checkedInCount = passes.filter((p) => p.status === 'checked_in').length;

    async function handleLookup(e: FormEvent) {
        e.preventDefault();
        const code = entryCode.trim().toUpperCase();
        if (!code) {
            return;
        }
        setLookingUp(true);
        setLookupError(null);

        try {
            const res = await apiRequest<VisitorPassItem>('/api/v1/admin/gate/lookup', {
                method: 'POST',
                body: { entry_code: code },
            });
            setLookedUpPass(res.data);
        } catch (err) {
            setLookedUpPass(null);
            setLookupError(err instanceof ApiRequestError ? err.message : 'Could not look up entry code.');
        } finally {
            setLookingUp(false);
        }
    }

    async function handleGateAction(pass: VisitorPassItem, action: 'check-in' | 'check-out') {
        setBusyId(pass.id);
        try {
            const res = await apiRequest<VisitorPassItem>(`/api/v1/admin/gate/passes/${pass.id}/${action}`, {
                method: 'POST',
            });
            toast(
                action === 'check-in'
                    ? `${res.data.visitor_name} checked in to Unit ${res.data.unit_number}.`
                    : `${res.data.visitor_name} checked out.`,
                'success',
            );
            if (lookedUpPass?.id === pass.id) {
                setLookedUpPass(res.data);
            }
            passesRes.reload();
        } catch (err) {
            toast(err instanceof ApiRequestError ? err.message : 'Gate action failed.', 'error');
        } finally {
            setBusyId(null);
        }
    }

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Gate Check-In Desk" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div>
                    <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-[-0.02em]">
                        <ShieldCheck className="h-6 w-6 text-teal-600" />
                        Gate Check-In Desk
                    </h1>
                    <p className="text-muted-foreground text-sm">Verify visitor entry codes and log arrivals and departures.</p>
                </div>

                <div className="border-border bg-card grid grid-cols-2 divide-x rounded-xl border">
                    <div className="flex flex-col gap-1 p-4">
                        <span className="text-muted-foreground flex items-center justify-between text-xs font-medium">
                            Expected
                            <Clock className="h-3.5 w-3.5" />
                        </span>
                        <span className="text-2xl font-semibold tabular-nums">{expectedCount}</span>
                    </div>
                    <div className="flex flex-col gap-1 p-4">
                        <span className="text-muted-foreground flex items-center justify-between text-xs font-medium">
                            Checked In Now
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                        </span>
                        <span className="text-2xl font-semibold tabular-nums">{checkedInCount}</span>
                    </div>
                </div>

                <div className="border-border bg-card space-y-4 rounded-xl border p-5">
                    <h2 className="text-base font-semibold">Quick Entry Code Lookup</h2>
                    <form onSubmit={(e) => void handleLookup(e)} className="flex flex-col gap-3 sm:flex-row">
                        <Input
                            value={entryCode}
                            onChange={(e) => setEntryCode(e.target.value.toUpperCase())}
                            placeholder="Enter code (e.g. AVM-DEMO01)"
                            className="font-mono uppercase sm:max-w-xs"
                            aria-label="Entry code"
                            required
                        />
                        <SubmitButton pending={lookingUp}>
                            <Search className="h-4 w-4" />
                            {lookingUp ? 'Verifying...' : 'Verify Code'}
                        </SubmitButton>
                    </form>

                    {lookupError && (
                        <div
                            className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-700 dark:text-rose-300"
                            role="alert"
                        >
                            {lookupError}
                        </div>
                    )}

                    {lookedUpPass && (
                        <div className="flex flex-col gap-4 rounded-lg border border-teal-500/30 bg-teal-500/5 p-4 sm:flex-row sm:items-center sm:justify-between">
                            <div className="min-w-0 space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-lg font-semibold">{lookedUpPass.visitor_name}</span>
                                    <VisitorPassStatusBadge status={lookedUpPass.status} />
                                    <span className="bg-muted rounded px-2 py-0.5 font-mono text-xs font-semibold tabular-nums">
                                        {lookedUpPass.entry_code}
                                    </span>
                                </div>
                                <p className="text-muted-foreground text-xs tabular-nums">
                                    Unit <span className="font-semibold">{lookedUpPass.unit_number}</span> ·{' '}
                                    {VISITOR_PASS_PURPOSE_LABELS[lookedUpPass.purpose] ?? lookedUpPass.purpose}
                                    {lookedUpPass.vehicle_plate ? ` · Plate ${lookedUpPass.vehicle_plate}` : ''} · Valid until{' '}
                                    <DateTime value={lookedUpPass.valid_until} />
                                </p>
                            </div>
                            <div className="flex shrink-0 flex-wrap items-center gap-2">
                                {lookedUpPass.status === 'expected' && (
                                    <Button
                                        type="button"
                                        disabled={busyId === lookedUpPass.id}
                                        onClick={() => void handleGateAction(lookedUpPass, 'check-in')}
                                    >
                                        <LogIn className="h-4 w-4" />
                                        Check In
                                    </Button>
                                )}
                                {lookedUpPass.status === 'checked_in' && (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        disabled={busyId === lookedUpPass.id}
                                        onClick={() => void handleGateAction(lookedUpPass, 'check-out')}
                                    >
                                        <LogOut className="h-4 w-4" />
                                        Check Out
                                    </Button>
                                )}
                                {lookedUpPass.status === 'checked_out' && (
                                    <span className="text-muted-foreground flex items-center gap-1 text-xs font-medium">
                                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                                        Visit completed
                                    </span>
                                )}
                            </div>
                        </div>
                    )}
                </div>

                <div className="border-border bg-card rounded-xl border p-5">
                    <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                        <div className="flex flex-wrap items-center gap-2">
                            <h2 className="mr-2 text-base font-semibold">Building Visitor Log</h2>
                            {(['all', 'expected', 'checked_in', 'checked_out'] as const).map((status) => (
                                <Button
                                    key={status}
                                    type="button"
                                    size="sm"
                                    variant={statusFilter === status ? 'default' : 'outline'}
                                    onClick={() => setStatusFilter(status)}
                                >
                                    {status === 'all' ? 'All' : VISITOR_PASS_STATUS_LABELS[status]}
                                </Button>
                            ))}
                        </div>
                        <div className="relative flex items-center sm:w-64">
                            <Input
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search visitor, unit, or code..."
                                className="pr-8"
                                aria-label="Search building passes"
                            />
                            {search && (
                                <button
                                    type="button"
                                    onClick={() => setSearch('')}
                                    aria-label="Clear search"
                                    className="text-muted-foreground hover:text-foreground absolute right-2.5"
                                >
                                    <X className="h-3.5 w-3.5" />
                                </button>
                            )}
                        </div>
                    </div>

                    <ResourceView resource={passesRes} empty="No visitor passes match your search or filter.">
                        {(passes) => (
                            <div className="divide-border divide-y">
                                {passes.map((pass) => (
                                    <div key={pass.id} className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                                        <div className="min-w-0 space-y-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="font-medium">{pass.visitor_name}</span>
                                                <VisitorPassStatusBadge status={pass.status} />
                                                <span className="bg-muted rounded px-2 py-0.5 font-mono text-xs font-semibold tabular-nums">
                                                    {pass.entry_code}
                                                </span>
                                            </div>
                                            <p className="text-muted-foreground text-xs tabular-nums">
                                                Unit {pass.unit_number} · {VISITOR_PASS_PURPOSE_LABELS[pass.purpose] ?? pass.purpose}
                                                {pass.vehicle_plate ? ` · Plate ${pass.vehicle_plate}` : ''} · Valid until{' '}
                                                <DateTime value={pass.valid_until} />
                                            </p>
                                        </div>
                                        <div className="flex shrink-0 flex-wrap items-center gap-2">
                                            {pass.status === 'expected' && (
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    disabled={busyId === pass.id}
                                                    onClick={() => void handleGateAction(pass, 'check-in')}
                                                >
                                                    <LogIn className="h-4 w-4" />
                                                    Check In
                                                </Button>
                                            )}
                                            {pass.status === 'checked_in' && (
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    variant="outline"
                                                    disabled={busyId === pass.id}
                                                    onClick={() => void handleGateAction(pass, 'check-out')}
                                                >
                                                    <LogOut className="h-4 w-4" />
                                                    Check Out
                                                </Button>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </ResourceView>
                </div>
            </div>
        </AppLayout>
    );
}
