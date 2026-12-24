import { NavLink } from '@/components/nav-link';
import { Button } from '@/components/ui/button';
import { VisitorPassStatusBadge } from '@/components/visitor-pass-status-badge';
import { VisitorQrBadge } from '@/components/visitor-qr-badge';
import { useModules } from '@/hooks/use-modules';
import PublicShellLayout from '@/layouts/public-shell-layout';
import { homeFor, isAdmin } from '@/lib/navigation';
import { appRoute } from '@/lib/routes';
import { SharedData } from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowRight, Building2, CheckCircle2, QrCode, ShieldCheck } from 'lucide-react';

export default function Welcome() {
    const { auth, branding, name } = usePage<SharedData>().props;
    const isOn = useModules();
    const appName = branding?.name || name;

    return (
        <PublicShellLayout>
            <Head title={`${appName} — Apartment Visitors Management`} />
            <section className="mx-auto grid max-w-5xl items-center gap-10 py-6 lg:grid-cols-[1.2fr_0.8fr] lg:py-10">
                <div className="space-y-6">
                    <h1 className="text-3xl font-semibold tracking-[-0.03em] text-balance sm:text-5xl">
                        {branding?.tagline || 'Smart Apartment Visitor Passes & Gate Check-In'}
                    </h1>
                    <p className="text-muted-foreground max-w-[60ch] text-base leading-relaxed">
                        Pre-register guests, deliveries, and service technicians in seconds. Share a one-tap digital pass with a unique entry code and
                        QR badge, and let building security check visitors in and out with one click.
                    </p>

                    <div className="flex flex-wrap items-center gap-3">
                        {auth?.user ? (
                            <Button size="lg" asChild>
                                <NavLink href={homeFor(auth.user)}>
                                    {isAdmin(auth.user) ? 'Open Gate & Admin' : 'Go to Dashboard'}
                                    <ArrowRight className="h-4 w-4" />
                                </NavLink>
                            </Button>
                        ) : (
                            <>
                                <Button size="lg" asChild>
                                    <Link href={appRoute('login')}>
                                        Sign in
                                        <ArrowRight className="h-4 w-4" />
                                    </Link>
                                </Button>
                                {isOn('registrations') && (
                                    <Button size="lg" variant="outline" asChild>
                                        <Link href={appRoute('register')}>Resident sign up</Link>
                                    </Button>
                                )}
                            </>
                        )}
                    </div>

                    <dl className="border-border divide-border divide-y border-t pt-6">
                        <div className="flex items-start gap-3 py-3">
                            <QrCode className="mt-0.5 h-5 w-5 shrink-0 text-teal-600 dark:text-teal-400" />
                            <div>
                                <dt className="text-sm font-medium">Instant Digital Passes</dt>
                                <dd className="text-muted-foreground text-sm">
                                    Time-bounded passes with a 6-character entry code—no app download required for guests.
                                </dd>
                            </div>
                        </div>
                        <div className="flex items-start gap-3 py-3">
                            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-teal-600 dark:text-teal-400" />
                            <div>
                                <dt className="text-sm font-medium">One-Click Gate Check-In</dt>
                                <dd className="text-muted-foreground text-sm">
                                    Security verifies codes at the Gate Desk, rejects expired passes, and logs every arrival and exit.
                                </dd>
                            </div>
                        </div>
                        <div className="flex items-start gap-3 py-3">
                            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-teal-600 dark:text-teal-400" />
                            <div>
                                <dt className="text-sm font-medium">Live Unit Visibility</dt>
                                <dd className="text-muted-foreground text-sm">
                                    Residents see check-in status in real time and can cancel upcoming passes anytime.
                                </dd>
                            </div>
                        </div>
                    </dl>
                </div>

                <div className="border-border bg-card mx-auto w-full max-w-sm overflow-hidden rounded-2xl border shadow-md">
                    <div className="bg-slate-900 px-5 py-4 text-white">
                        <div className="flex items-center justify-between gap-2">
                            <span className="flex items-center gap-1.5 text-xs font-medium tracking-wider text-teal-300 uppercase">
                                <Building2 className="h-3.5 w-3.5" />
                                Sample Pass
                            </span>
                            <VisitorPassStatusBadge status="expected" label="Valid for Entry" darkSurface />
                        </div>
                        <p className="mt-3 text-xl font-semibold tracking-tight">Jordan Lee</p>
                        <p className="text-xs text-slate-300">
                            Visiting Unit <span className="font-semibold text-white">A-402</span> · Guest
                        </p>
                    </div>
                    <div className="flex flex-col items-center gap-3 p-6 text-center">
                        <VisitorQrBadge code="AVM-4K9P2T" token="preview-pass-token" size={148} />
                        <div>
                            <p className="text-muted-foreground text-[11px] font-medium tracking-wider uppercase">Gate Entry Code</p>
                            <p className="mt-0.5 font-mono text-2xl font-bold tracking-widest tabular-nums">AVM-4K9P2T</p>
                        </div>
                    </div>
                </div>
            </section>
        </PublicShellLayout>
    );
}
