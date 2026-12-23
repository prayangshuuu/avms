import { NavLink } from '@/components/nav-link';
import { Button } from '@/components/ui/button';
import { useModules } from '@/hooks/use-modules';
import PublicShellLayout from '@/layouts/public-shell-layout';
import { homeFor, isAdmin } from '@/lib/navigation';
import { appRoute } from '@/lib/routes';
import { SharedData } from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';
import { CheckCircle2, QrCode, ShieldCheck } from 'lucide-react';

export default function Welcome() {
    const { auth, branding, name } = usePage<SharedData>().props;
    const isOn = useModules();
    const appName = branding?.name || name;

    return (
        <PublicShellLayout>
            <Head title={`${appName} — Apartment Visitors Management`} />
            <section className="mx-auto max-w-4xl space-y-8 py-4">
                <div className="border-border bg-card rounded-xl border p-8 shadow-sm">
                    <span className="inline-flex items-center rounded-full bg-teal-500/10 px-3 py-1 text-xs font-medium text-teal-700 dark:text-teal-300">
                        Apartment Visitors Management System
                    </span>
                    <h1 className="mt-4 text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
                        {branding?.tagline || 'Smart Apartment Visitor Passes & Gate Check-In'}
                    </h1>
                    <p className="text-muted-foreground mt-3 max-w-2xl leading-relaxed">
                        Pre-register guests, deliveries, and service technicians in seconds. Share a one-tap digital pass with a unique entry
                        code and QR badge, and let building security check visitors in and out with one click.
                    </p>
                    <div className="mt-6 flex flex-wrap items-center gap-3">
                        {auth?.user ? (
                            <Button asChild>
                                <NavLink href={homeFor(auth.user)}>{isAdmin(auth.user) ? 'Open Gate & Admin' : 'Go to Dashboard'}</NavLink>
                            </Button>
                        ) : (
                            <>
                                <Button asChild>
                                    <Link href={appRoute('login')}>Sign in</Link>
                                </Button>
                                {isOn('registrations') && (
                                    <Button variant="outline" asChild>
                                        <Link href={appRoute('register')}>Resident sign up</Link>
                                    </Button>
                                )}
                            </>
                        )}
                    </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                    <div className="border-border bg-card rounded-lg border p-5">
                        <QrCode className="h-5 w-5 text-teal-600 dark:text-teal-400" />
                        <h2 className="mt-3 font-medium">Instant Digital Passes</h2>
                        <p className="text-muted-foreground mt-1 text-sm">
                            Create time-bounded passes with a 6-character entry code and shareable link—no app download required for guests.
                        </p>
                    </div>
                    <div className="border-border bg-card rounded-lg border p-5">
                        <ShieldCheck className="h-5 w-5 text-teal-600 dark:text-teal-400" />
                        <h2 className="mt-3 font-medium">One-Click Gate Check-In</h2>
                        <p className="text-muted-foreground mt-1 text-sm">
                            Security verifies entry codes at the Gate Desk, rejects expired passes automatically, and logs every arrival and exit.
                        </p>
                    </div>
                    <div className="border-border bg-card rounded-lg border p-5">
                        <CheckCircle2 className="h-5 w-5 text-teal-600 dark:text-teal-400" />
                        <h2 className="mt-3 font-medium">Live Unit Visibility</h2>
                        <p className="text-muted-foreground mt-1 text-sm">
                            Residents see when their guests check in or out and can cancel upcoming passes anytime.
                        </p>
                    </div>
                </div>
            </section>
        </PublicShellLayout>
    );
}
