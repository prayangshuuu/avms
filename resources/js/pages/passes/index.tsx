import { ConfirmDialog } from '@/components/confirm-dialog';
import { CopyButton } from '@/components/copy-button';
import { DateTime } from '@/components/date-time';
import { FormField } from '@/components/form-field';
import { ResourceView } from '@/components/resource-view';
import { SubmitButton } from '@/components/submit-button';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    VISITOR_PASS_PURPOSE_LABELS,
    VISITOR_PASS_STATUS_LABELS,
    VisitorPassStatusBadge,
    type VisitorPassPurposeValue,
} from '@/components/visitor-pass-status-badge';
import { useApiResource } from '@/hooks/use-api-resource';
import AppLayout from '@/layouts/app-layout';
import { ApiRequestError, apiRequest } from '@/lib/api';
import { API_ENDPOINTS, appRoute } from '@/lib/routes';
import { toast } from '@/lib/toast';
import { type VisitorPassItem } from '@/pages/dashboard';
import { type BreadcrumbItem } from '@/types';
import { Head } from '@inertiajs/react';
import { ArrowUpRight, Plus, QrCode } from 'lucide-react';
import { FormEvent, useState } from 'react';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Dashboard', href: appRoute('dashboard') },
    { title: 'Visitor Passes', href: appRoute('passes.index') },
];

function toLocalInputValue(date: Date): string {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export default function VisitorPassesIndex() {
    const [statusFilter, setStatusFilter] = useState<string>('all');
    const queryUrl = statusFilter === 'all' ? API_ENDPOINTS.visitorPasses : `${API_ENDPOINTS.visitorPasses}?status=${statusFilter}`;
    const passesRes = useApiResource<VisitorPassItem[]>(queryUrl);

    const [visitorName, setVisitorName] = useState('');
    const [unitNumber, setUnitNumber] = useState('A-402');
    const [visitorPhone, setVisitorPhone] = useState('');
    const [purpose, setPurpose] = useState<VisitorPassPurposeValue>('guest');
    const [vehiclePlate, setVehiclePlate] = useState('');
    const [notes, setNotes] = useState('');
    const [validFrom, setValidFrom] = useState(() => toLocalInputValue(new Date()));
    const [validUntil, setValidUntil] = useState(() => toLocalInputValue(new Date(Date.now() + 4 * 60 * 60 * 1000)));
    const [submitting, setSubmitting] = useState(false);
    const [fieldErrors, setFieldErrors] = useState<Record<string, string | undefined>>({});
    const [cancellingId, setCancellingId] = useState<number | null>(null);

    function applyDurationPreset(hours: number) {
        const start = validFrom ? new Date(validFrom) : new Date();
        const base = Number.isNaN(start.getTime()) ? new Date() : start;
        setValidUntil(toLocalInputValue(new Date(base.getTime() + hours * 60 * 60 * 1000)));
    }

    async function handleCreate(e: FormEvent) {
        e.preventDefault();
        setSubmitting(true);
        setFieldErrors({});

        try {
            const res = await apiRequest<VisitorPassItem>(API_ENDPOINTS.visitorPasses, {
                method: 'POST',
                body: {
                    visitor_name: visitorName,
                    unit_number: unitNumber,
                    visitor_phone: visitorPhone || null,
                    purpose,
                    vehicle_plate: vehiclePlate || null,
                    notes: notes || null,
                    valid_from: new Date(validFrom).toISOString(),
                    valid_until: new Date(validUntil).toISOString(),
                },
            });

            toast(`Pass ${res.data.entry_code} created for ${res.data.visitor_name}.`, 'success');
            setVisitorName('');
            setVisitorPhone('');
            setVehiclePlate('');
            setNotes('');
            passesRes.reload();
        } catch (err) {
            if (err instanceof ApiRequestError) {
                setFieldErrors({
                    visitor_name: err.field('visitor_name'),
                    unit_number: err.field('unit_number'),
                    purpose: err.field('purpose'),
                    valid_from: err.field('valid_from'),
                    valid_until: err.field('valid_until'),
                });
                toast(err.message, 'error');
            } else {
                toast('Could not create visitor pass.', 'error');
            }
        } finally {
            setSubmitting(false);
        }
    }

    async function handleCancel(pass: VisitorPassItem) {
        setCancellingId(pass.id);
        try {
            await apiRequest<VisitorPassItem>(`${API_ENDPOINTS.visitorPasses}/${pass.id}/cancel`, {
                method: 'POST',
            });
            toast(`Pass ${pass.entry_code} cancelled.`, 'success');
            passesRes.reload();
        } catch (err) {
            toast(err instanceof ApiRequestError ? err.message : 'Could not cancel pass.', 'error');
        } finally {
            setCancellingId(null);
        }
    }

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Visitor Passes" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div>
                    <h1 className="text-2xl font-semibold tracking-[-0.02em]">Visitor Passes</h1>
                    <p className="text-muted-foreground text-sm">Pre-register guests, deliveries, and service visits for your apartment unit.</p>
                </div>

                <form onSubmit={(e) => void handleCreate(e)} className="border-border bg-card space-y-4 rounded-xl border p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                            <QrCode className="h-4 w-4 text-teal-600" />
                            <h2 className="text-base font-semibold">Create New Visitor Pass</h2>
                        </div>
                        <div className="flex items-center gap-1.5">
                            <span className="text-muted-foreground text-xs">Duration:</span>
                            {[2, 4, 12].map((hours) => (
                                <Button
                                    key={hours}
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    className="h-7 px-2.5 text-xs"
                                    onClick={() => applyDurationPreset(hours)}
                                >
                                    {hours}h
                                </Button>
                            ))}
                        </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        <FormField id="visitor_name" label="Visitor Name" error={fieldErrors.visitor_name}>
                            {(control) => (
                                <Input
                                    {...control}
                                    value={visitorName}
                                    onChange={(e) => setVisitorName(e.target.value)}
                                    placeholder="Jordan Lee"
                                    required
                                />
                            )}
                        </FormField>

                        <FormField id="unit_number" label="Unit / Apartment" error={fieldErrors.unit_number}>
                            {(control) => (
                                <Input {...control} value={unitNumber} onChange={(e) => setUnitNumber(e.target.value)} placeholder="A-402" required />
                            )}
                        </FormField>

                        <FormField id="purpose" label="Visit Purpose" error={fieldErrors.purpose}>
                            {(control) => (
                                <select
                                    {...control}
                                    value={purpose}
                                    onChange={(e) => setPurpose(e.target.value as VisitorPassPurposeValue)}
                                    className="border-input bg-background flex h-9 w-full rounded-md border px-3 py-1 text-sm shadow-xs"
                                >
                                    <option value="guest">Guest</option>
                                    <option value="delivery">Delivery</option>
                                    <option value="service">Service / Maintenance</option>
                                    <option value="other">Other</option>
                                </select>
                            )}
                        </FormField>

                        <FormField id="valid_from" label="Valid From" error={fieldErrors.valid_from}>
                            {(control) => (
                                <Input {...control} type="datetime-local" value={validFrom} onChange={(e) => setValidFrom(e.target.value)} required />
                            )}
                        </FormField>

                        <FormField id="valid_until" label="Valid Until" error={fieldErrors.valid_until}>
                            {(control) => (
                                <Input
                                    {...control}
                                    type="datetime-local"
                                    value={validUntil}
                                    onChange={(e) => setValidUntil(e.target.value)}
                                    required
                                />
                            )}
                        </FormField>

                        <FormField id="vehicle_plate" label="Vehicle Plate (optional)">
                            {(control) => (
                                <Input {...control} value={vehiclePlate} onChange={(e) => setVehiclePlate(e.target.value)} placeholder="ABC-1234" />
                            )}
                        </FormField>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <FormField id="visitor_phone" label="Visitor Phone (optional)">
                            {(control) => (
                                <Input
                                    {...control}
                                    value={visitorPhone}
                                    onChange={(e) => setVisitorPhone(e.target.value)}
                                    placeholder="+1 555 010 2030"
                                />
                            )}
                        </FormField>
                        <FormField id="notes" label="Notes for Security (optional)">
                            {(control) => (
                                <Input
                                    {...control}
                                    value={notes}
                                    onChange={(e) => setNotes(e.target.value)}
                                    placeholder="Delivering package to lobby or unit"
                                />
                            )}
                        </FormField>
                    </div>

                    <div className="flex justify-end">
                        <SubmitButton pending={submitting}>
                            <Plus className="h-4 w-4" />
                            {submitting ? 'Generating...' : 'Generate Visitor Pass'}
                        </SubmitButton>
                    </div>
                </form>

                <div className="border-border bg-card rounded-xl border p-5">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                        <h2 className="text-base font-semibold">Your Passes</h2>
                        <div className="flex flex-wrap gap-1.5">
                            {(['all', 'expected', 'checked_in', 'checked_out', 'cancelled'] as const).map((status) => (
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
                    </div>

                    <ResourceView resource={passesRes} empty="No visitor passes found. Create a visitor pass above or switch your status filter.">
                        {(passes) => (
                            <div className="divide-border divide-y">
                                {passes.map((pass) => (
                                    <div key={pass.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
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
                                                {pass.vehicle_plate ? ` · Plate ${pass.vehicle_plate}` : ''} · <DateTime value={pass.valid_from} /> →{' '}
                                                <DateTime value={pass.valid_until} />
                                            </p>
                                            {pass.notes && <p className="text-muted-foreground text-xs italic">“{pass.notes}”</p>}
                                        </div>
                                        <div className="flex shrink-0 flex-wrap items-center gap-2">
                                            <CopyButton value={pass.share_url} label="Copy Link" />
                                            <Button variant="outline" size="sm" asChild>
                                                <a href={`/passes/${pass.pass_token}`} target="_blank" rel="noreferrer">
                                                    Open Pass
                                                    <ArrowUpRight className="h-3.5 w-3.5" />
                                                </a>
                                            </Button>
                                            {pass.status === 'expected' && (
                                                <ConfirmDialog
                                                    trigger="Cancel"
                                                    triggerVariant="ghost"
                                                    title="Cancel visitor pass?"
                                                    description={`This will invalidate entry code ${pass.entry_code} for ${pass.visitor_name}.`}
                                                    confirmLabel="Cancel Pass"
                                                    destructive
                                                    pending={cancellingId === pass.id}
                                                    onConfirm={() => void handleCancel(pass)}
                                                />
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
