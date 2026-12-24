import { appRoute } from '@/lib/routes';
import { type Module, type NavItem, type User } from '@/types';
import { LayoutGrid, LockKeyhole, QrCode, Shield, ShieldCheck } from 'lucide-react';

export const isAdmin = (user: User | null | undefined): boolean => user?.role === 'admin';

/** Admin accounts cannot open the user workspace, so their home is the admin panel. */
export const homeFor = (user: User | null | undefined): string => appRoute(isAdmin(user) ? 'admin' : 'dashboard');

const accountItems: NavItem[] = [{ title: 'Security & MFA', url: appRoute('security.mfa'), icon: LockKeyhole }];

const workspaceItems: NavItem[] = [
    { title: 'Dashboard', url: appRoute('dashboard'), icon: LayoutGrid },
    { title: 'Visitor Passes', url: appRoute('passes.index'), icon: QrCode },
    // make:module adds new modules above this line.
    { title: 'Sessions & Privacy', url: appRoute('security.account'), icon: Shield },
];

const adminItems: NavItem[] = [
    { title: 'Gate Check-In', url: appRoute('gate.index'), icon: ShieldCheck },
    { title: 'Admin panel', url: appRoute('admin'), icon: LayoutGrid },
];

type IsOn = (module: Module) => boolean;

export const mainNavItems = (admin: boolean, isOn: IsOn): NavItem[] =>
    admin ? [...adminItems, ...accountItems] : workspaceItems.filter((item) => !item.module || isOn(item.module));

export const paletteNavItems = (user: User | null | undefined, isOn: IsOn): NavItem[] =>
    user ? [...mainNavItems(isAdmin(user), isOn), ...(isAdmin(user) ? [] : accountItems)] : [];

export const footerNavItems: NavItem[] = [];

/** Served outside Inertia, so these need a full page load. */
export const isExternalPage = (url: string): boolean => url.startsWith('/admin') || url.startsWith('/docs/');
