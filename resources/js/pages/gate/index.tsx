import { DateTime } from '@/components/date-time';
import { ResourceView } from '@/components/resource-view';
import { SubmitButton } from '@/components/submit-button';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useApiResource } from '@/hooks/use-api-resource';
import AppLayout from '@/layouts/app-layout';
import { ApiRequestError, apiRequest } from '@/lib/api';
import { API_ENDPOINTS, appRoute } from '@/lib/routes';
import { toast } from '@/lib/toast';
import { type VisitorPassItem } from '@/pages/dashboard';
import { type BreadcrumbItem } from '@/types';
import { Head } from '@inertiajs/react';
import { CheckCircle2, LogIn, LogOut, Search, ShieldCheck } from 'lucide-react';
import { FormEvent, useState } from 'react';

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Gate Check-In', href: appRoute('gate.index') }];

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

export default function GateIndex() {
    const [entryCode, setEntryCode] = useState('');
    const [lookingUp, setLookingUp] = useState(false);
    const [lookupError, setLookupError] = useState<string | null>(null);
    const [lookedUpPass, setLookedUpPass] = useState<VisitorPassItem | null>(null);

    const [search, setSearch] = useState('');
    const [busyId, setBusyId] = useState<number | null>(null);

    const listUrl = search.trim() ? `${API_ENDPOINTS.gatePasses}?q=${encodeURIComponent(search.trim())}` : API_ENDPOINTS.gatePasses;
    const passesRes = useApiResource<VisitorPassItem[]>(listUrl);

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
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
                            <ShieldCheck className="h-6 w-6 text-teal-600" />
                            Gate Check-In Desk
                        </h1>
                        <p className="text-muted-foreground text-sm">Verify visitor entry codes and log arrivals and departures.</p>
                    </div>
                </div>

                <div className="border-border bg-card space-y-4 rounded-xl border p-5">
                    <h2 className="text-base font-semibold">Quick Entry Code Lookup</h2>
                    <form onSubmit={(e) => void handleLookup(e)} className="flex flex-col gap-3 sm:flex-row">
                        <Input
                            value={entryCode}
                            onChange={(e) => setEntryCode(e.target.value.toUpperCase())}
                            placeholder="Enter code (e.g. AVM-4K9P2T)"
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
                            <div className="space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-lg font-semibold">{lookedUpPass.visitor_name}</span>
                                    <Badge variant="outline" className={STATUS_BADGE[lookedUpPass.status]}>
                                        {STATUS_LABEL[lookedUpPass.status]}
                                    </Badge>
                                    <span className="bg-muted rounded px-2 py-0.5 font-mono text-xs font-semibold">{lookedUpPass.entry_code}</span>
                                </div>
                                <p className="text-muted-foreground text-xs">
                                    Unit <span className="font-semibold">{lookedUpPass.unit_number}</span> · {lookedUpPass.purpose}
                                    {lookedUpPass.vehicle_plate ? ` · Plate ${lookedUpPass.vehicle_plate}` : ''} · Valid until{' '}
                                    <DateTime value={lookedUpPass.valid_until} />
                                </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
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
                    <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <h2 className="text-base font-semibold">Building Visitor Log</h2>
                        <Input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search visitor, unit, or code..."
                            className="sm:max-w-xs"
                            aria-label="Search building passes"
                        />
                    </div>

                    <ResourceView resource={passesRes} empty="No visitor passes match your search.">
                        {(passes) => (
                            <div className="divide-border divide-y">
                                {passes.map((pass) => (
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
                                                Unit {pass.unit_number} · {pass.purpose}
                                                {pass.vehicle_plate ? ` · Plate ${pass.vehicle_plate}` : ''} · Valid until{' '}
                                                <DateTime value={pass.valid_until} />
                                            </p>
                                        </div>
                                        <div className="flex flex-wrap items-center gap-2">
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
