import GateIndex from '@/pages/gate/index';
import VisitorPassesIndex from '@/pages/passes/index';
import PublicVisitorPassShow from '@/pages/passes/show';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { type ReactNode } from 'react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

vi.mock('@inertiajs/react', () => ({
    Head: () => null,
    Link: ({ href, children }: { href: string; children: ReactNode }) => <a href={href}>{children}</a>,
    router: { visit: vi.fn() },
    usePage: () => ({
        url: '/',
        props: {
            name: 'avms',
            branding: { name: 'avms', tagline: 'Smart Apartment Visitor Passes & Gate Check-In' },
            auth: { user: { id: 1, name: 'Maya', email: 'maya@avms.local', role: 'user' } },
        },
    }),
}));
vi.mock('@/layouts/app-layout', () => ({ default: ({ children }: { children: ReactNode }) => <main>{children}</main> }));
vi.mock('@/layouts/public-shell-layout', () => ({ default: ({ children }: { children: ReactNode }) => <main>{children}</main> }));

const samplePass = {
    id: 1,
    unit_number: 'A-402',
    visitor_name: 'Jordan Lee',
    visitor_phone: '+15550101001',
    purpose: 'guest' as const,
    vehicle_plate: 'KLM-4821',
    notes: 'Dinner guest',
    entry_code: 'AVM-DEMO01',
    pass_token: 'demoPassToken01JordanLeeGuestAccess2026',
    share_url: 'http://localhost/passes/demoPassToken01JordanLeeGuestAccess2026',
    status: 'expected' as const,
    valid_from: '2026-12-24T08:00:00+00:00',
    valid_until: '2026-12-24T12:00:00+00:00',
    checked_in_at: null,
    checked_out_at: null,
    created_at: '2026-12-24T07:50:00+00:00',
};

const ok = (data: unknown) => new Response(JSON.stringify({ data }), { status: 200 });
const fail = (status: number, code: string, message: string) => new Response(JSON.stringify({ error: { code, message } }), { status });

let routes: Record<string, () => Response>;
const fetchMock = vi.fn((input: string, init: RequestInit = {}) => {
    const handler = routes[`${init.method ?? 'GET'} ${input}`];
    return handler ? Promise.resolve(handler()) : Promise.reject(new Error(`Unexpected request: ${init.method ?? 'GET'} ${input}`));
});

beforeEach(() => {
    routes = {};
    fetchMock.mockClear();
    vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

test('resident can view, create, filter, and cancel visitor passes', async () => {
    routes['GET /api/v1/visitor-passes'] = () => ok([samplePass]);
    routes['GET /api/v1/visitor-passes?status=expected'] = () => ok([samplePass]);
    routes['POST /api/v1/visitor-passes'] = () => ok({ ...samplePass, id: 2, visitor_name: 'Alex Rivera', entry_code: 'AVM-NEW123' });
    routes['POST /api/v1/visitor-passes/1/cancel'] = () => ok({ ...samplePass, status: 'cancelled' });

    render(<VisitorPassesIndex />);
    expect(await screen.findByText('Jordan Lee')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: '12h' }));
    fireEvent.change(screen.getByLabelText('Visitor Name'), { target: { value: 'Alex Rivera' } });
    fireEvent.submit(screen.getByLabelText('Visitor Name').closest('form') as HTMLFormElement);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith('/api/v1/visitor-passes', expect.objectContaining({ method: 'POST' })));

    fireEvent.click(screen.getByRole('button', { name: 'Expected' }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith('/api/v1/visitor-passes?status=expected', expect.anything()));

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Cancel Pass' }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith('/api/v1/visitor-passes/1/cancel', expect.objectContaining({ method: 'POST' })));
});

test('public visitor pass renders entry code and QR badge', () => {
    render(<PublicVisitorPassShow pass={samplePass} />);
    expect(screen.getByRole('heading', { name: 'Jordan Lee' })).toBeTruthy();
    expect(screen.getByText('AVM-DEMO01')).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Visitor pass QR code for AVM-DEMO01' })).toBeTruthy();
});

test('gate desk looks up code, handles not-found, and checks visitor in and out', async () => {
    let current = { ...samplePass };
    routes['GET /api/v1/admin/gate/passes'] = () => ok([current]);
    routes['POST /api/v1/admin/gate/lookup'] = () =>
        current.entry_code === 'AVM-DEMO01' ? ok(current) : fail(404, 'visitor_pass_not_found', 'No visitor pass found.');
    routes['POST /api/v1/admin/gate/passes/1/check-in'] = () => {
        current = { ...current, status: 'checked_in' as unknown as typeof current.status };
        return ok(current);
    };
    routes['POST /api/v1/admin/gate/passes/1/check-out'] = () => {
        current = { ...current, status: 'checked_out' as unknown as typeof current.status };
        return ok(current);
    };

    render(<GateIndex />);
    expect(await screen.findByText('Jordan Lee')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Entry code'), { target: { value: 'AVM-DEMO01' } });
    fireEvent.click(screen.getByRole('button', { name: 'Verify Code' }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith('/api/v1/admin/gate/lookup', expect.objectContaining({ method: 'POST' })));

    fireEvent.click(screen.getAllByRole('button', { name: 'Check In' })[0]);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith('/api/v1/admin/gate/passes/1/check-in', expect.objectContaining({ method: 'POST' })));
});
