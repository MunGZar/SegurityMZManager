'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Users,
  Truck,
  Bookmark,
  Folder,
  Package,
  FileText,
  ShoppingBag,
  Wrench,
  DollarSign,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  X,
  Settings,
  Shield,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';
import { isFeatureEnabled, FeatureFlags } from '@/lib/feature-flags';

interface MenuItem {
  name: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  flag?: keyof FeatureFlags;
  adminOnly?: boolean;
}

interface MenuGroup {
  label: string;
  items: MenuItem[];
}

const menuGroups: MenuGroup[] = [
  {
    label: 'General',
    items: [{ name: 'Dashboard', href: '/', icon: LayoutDashboard }],
  },
  {
    label: 'Comercial & Operaciones',
    items: [
      { name: 'Clientes', href: '/clientes', icon: Users },
      { name: 'Cotizaciones', href: '/cotizaciones', icon: FileText },
      { name: 'Órdenes de Trabajo', href: '/ordenes-trabajo', icon: Wrench },
    ],
  },
  {
    label: 'Catálogo & Abastecimiento',
    items: [
      { name: 'Productos', href: '/productos', icon: Package },
      { name: 'Proveedores', href: '/proveedores', icon: Truck },
      { name: 'Marcas', href: '/marcas', icon: Bookmark },
      { name: 'Categorías', href: '/categorias', icon: Folder },
      { name: 'Compras', href: '/compras', icon: ShoppingBag, flag: 'comprasModule' },
      { name: 'Finanzas', href: '/finanzas', icon: DollarSign, flag: 'finanzasModule' },
    ],
  },
  {
    label: 'Sistema',
    items: [
      { name: 'Usuarios', href: '/usuarios', icon: Shield, adminOnly: true },
      { name: 'Configuración', href: '/configuracion', icon: Settings },
    ],
  },
];

export interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onMobileClose: () => void;
}

export function Sidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onMobileClose,
}: SidebarProps) {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  const renderSidebarContent = (isMobile: boolean) => {
    const isCompact = !isMobile && collapsed;

    return (
      <div className="flex h-full flex-col bg-zinc-950 text-zinc-100">
        {/* Brand Header */}
        <div
          className={cn(
            'flex h-14 items-center border-b border-zinc-800/80 px-4 shrink-0',
            isCompact ? 'justify-center' : 'justify-between'
          )}
        >
          <Link
            href="/"
            onClick={isMobile ? onMobileClose : undefined}
            className="flex items-center gap-2.5 min-w-0"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/logo1.svg"
              alt="SegurityMZ"
              className="h-9 w-9 shrink-0 object-contain"
            />
            {!isCompact && (
              <div className="min-w-0">
                <span className="block truncate text-sm font-semibold tracking-tight text-zinc-100">
                  Segurity<span className="text-sky-400">MZ</span>
                </span>
                <span className="block text-[9px] font-medium uppercase tracking-widest text-zinc-500">
                  Quotes &amp; Systems
                </span>
              </div>
            )}
          </Link>

          {isMobile ? (
            <button
              type="button"
              onClick={onMobileClose}
              aria-label="Cerrar menú"
              className="rounded-md p-1.5 text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100"
            >
              <X className="h-4 w-4" />
            </button>
          ) : (
            !isCompact && (
              <button
                type="button"
                onClick={onToggleCollapse}
                title="Colapsar barra lateral"
                className="rounded-md p-1.5 text-zinc-500 hover:bg-zinc-900 hover:text-zinc-200 transition-colors cursor-pointer"
              >
                <PanelLeftClose className="h-4 w-4" />
              </button>
            )
          )}
        </div>

        {/* Navigation Groups */}
        <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4 custom-scrollbar">
          {menuGroups.map((group) => {
            const visibleItems = group.items.filter(
              (item) =>
                (!item.flag || isFeatureEnabled(item.flag)) &&
                (!item.adminOnly || user?.rol !== 'OPERADOR')
            );
            if (visibleItems.length === 0) return null;

            return (
              <div key={group.label} className="space-y-1">
                {!isCompact && (
                  <p className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                    {group.label}
                  </p>
                )}
                {visibleItems.map((item) => {
                  const isActive =
                    item.href === '/'
                      ? pathname === '/'
                      : pathname === item.href || pathname.startsWith(`${item.href}/`);

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={isMobile ? onMobileClose : undefined}
                      title={isCompact ? item.name : undefined}
                      className={cn(
                        'group relative flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors',
                        isCompact && 'justify-center px-0',
                        isActive
                          ? 'bg-blue-600/12 text-blue-400 ring-1 ring-inset ring-blue-500/25'
                          : 'text-zinc-400 hover:bg-zinc-900/80 hover:text-zinc-100'
                      )}
                    >
                      <item.icon
                        className={cn(
                          'h-4 w-4 shrink-0 transition-colors',
                          isActive ? 'text-blue-400' : 'text-zinc-500 group-hover:text-zinc-300'
                        )}
                      />
                      {!isCompact && <span className="truncate">{item.name}</span>}
                    </Link>
                  );
                })}
              </div>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="border-t border-zinc-800/80 p-3 space-y-2 shrink-0">
          {!isMobile && isCompact && (
            <button
              type="button"
              onClick={onToggleCollapse}
              title="Expandir barra lateral"
              className="flex w-full items-center justify-center rounded-lg p-2 text-zinc-500 hover:bg-zinc-900 hover:text-zinc-200 transition-colors cursor-pointer"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          )}

          {!isCompact && (
            <div className="flex items-center gap-2.5 rounded-lg border border-zinc-800/80 bg-zinc-900/50 p-2">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-zinc-800 text-xs font-semibold text-zinc-200">
                {user?.nombre?.substring(0, 2).toUpperCase() || 'AD'}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium text-zinc-200">
                  {user?.nombre || 'Administrador'}
                </p>
                <p className="truncate text-[11px] text-zinc-500">
                  {user?.email || 'admin@seguritymz.com'}
                </p>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={logout}
            title={isCompact ? 'Cerrar sesión' : undefined}
            className={cn(
              'flex w-full items-center justify-center gap-2 rounded-lg border border-zinc-800 bg-zinc-900/40 px-3 py-2 text-xs font-medium text-zinc-400 hover:border-red-500/30 hover:bg-red-500/10 hover:text-red-400 transition-colors cursor-pointer',
              isCompact && 'px-0'
            )}
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" />
            {!isCompact && <span>Cerrar sesión</span>}
          </button>
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-30 hidden lg:block border-r border-zinc-800/80 transition-[width] duration-200',
          collapsed ? 'w-[72px]' : 'w-64'
        )}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={onMobileClose}
          />
          <aside className="fixed inset-y-0 left-0 z-50 w-72 border-r border-zinc-800 bg-zinc-950 shadow-2xl pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}
    </>
  );
}
