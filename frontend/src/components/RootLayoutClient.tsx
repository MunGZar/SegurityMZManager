'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, Search, ChevronRight } from 'lucide-react';
import { Sidebar } from '@/components/Sidebar';
import { MobileBottomNav } from '@/components/MobileBottomNav';
import { AuthProvider } from '@/context/AuthContext';
import { EmpresaProvider } from '@/context/EmpresaContext';
import { AuthGuard } from '@/components/AuthGuard';
import { CommandPalette } from '@/components/shared/CommandPalette';
import { Toaster } from 'sonner';
import { cn } from '@/lib/utils';

const ROUTE_LABELS: Record<string, string> = {
  clientes: 'Clientes',
  proveedores: 'Proveedores',
  marcas: 'Marcas',
  categorias: 'Categorías',
  productos: 'Productos',
  cotizaciones: 'Cotizaciones',
  nueva: 'Nueva Cotización',
  editar: 'Editar',
  'ordenes-trabajo': 'Órdenes de Trabajo',
  usuarios: 'Usuarios',
  configuracion: 'Configuración',
};

export function RootLayoutClient({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isLoginPage = pathname === '/login';
  const hideMobileNav =
    pathname === '/cotizaciones/nueva' || Boolean(pathname?.endsWith('/editar'));

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const saved = localStorage.getItem('smz_sidebar_collapsed');
        if (saved === 'true') setCollapsed(true);
      } catch {
        // ignore storage errors
      }
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const toggleCollapse = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('smz_sidebar_collapsed', String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  useEffect(() => {
    if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // Ignorar si el navegador bloquea SW en HTTP local
      });
    }
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const breadcrumbs = useMemo(() => {
    if (!pathname || pathname === '/') {
      return [{ label: 'Dashboard', href: '/' }];
    }
    const segments = pathname.split('/').filter(Boolean);
    const items: Array<{ label: string; href: string }> = [
      { label: 'Inicio', href: '/' },
    ];
    let acc = '';
    segments.forEach((seg, index) => {
      acc += `/${seg}`;
      const isUuid = /^[0-9a-f-]{8,}$/i.test(seg);
      const label = isUuid ? 'Detalle' : ROUTE_LABELS[seg] || seg;
      items.push({
        label,
        href: index === segments.length - 1 ? '' : acc,
      });
    });
    return items;
  }, [pathname]);

  return (
    <AuthProvider>
      <EmpresaProvider>
        <Toaster richColors theme="dark" closeButton position="top-right" />
      {isLoginPage ? (
        <div className="min-h-screen w-full bg-zinc-950 text-zinc-100">
          {children}
        </div>
      ) : (
        <AuthGuard>
          <div className="min-h-screen bg-zinc-950 text-zinc-100">
            <Sidebar
              collapsed={collapsed}
              onToggleCollapse={toggleCollapse}
              mobileOpen={mobileOpen}
              onMobileClose={() => setMobileOpen(false)}
            />

            <div
              className={cn(
                'min-h-screen min-w-0 overflow-x-hidden flex flex-col bg-zinc-950 transition-[padding] duration-200',
                collapsed ? 'lg:pl-[72px]' : 'lg:pl-64'
              )}
            >
              {/* Top Utility Bar */}
              <header className="sticky top-0 z-20 flex min-h-14 pt-[env(safe-area-inset-top)] items-center justify-between gap-4 border-b border-zinc-800/80 bg-zinc-950/85 px-4 sm:px-6 backdrop-blur-md print:hidden">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => setMobileOpen(true)}
                    aria-label="Abrir menú de navegación"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900/70 text-zinc-300 hover:bg-zinc-800 hover:text-white lg:hidden"
                  >
                    <Menu className="h-4 w-4" />
                  </button>

                  <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs min-w-0 overflow-hidden">
                    {breadcrumbs.map((crumb, idx) => (
                      <React.Fragment key={`${crumb.label}-${idx}`}>
                        {idx > 0 && <ChevronRight className="h-3.5 w-3.5 text-zinc-600 shrink-0" />}
                        {crumb.href ? (
                          <Link
                            href={crumb.href}
                            className="text-zinc-400 hover:text-zinc-100 transition-colors truncate"
                          >
                            {crumb.label}
                          </Link>
                        ) : (
                          <span className="font-medium text-zinc-200 truncate">{crumb.label}</span>
                        )}
                      </React.Fragment>
                    ))}
                  </nav>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setCommandOpen(true)}
                    className="flex h-8 items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-900/70 px-2.5 text-xs text-zinc-400 hover:border-zinc-700 hover:text-zinc-200 transition-colors cursor-pointer"
                  >
                    <Search className="h-3.5 w-3.5 text-zinc-500" />
                    <span className="hidden sm:inline">Navegación rápida...</span>
                    <kbd className="hidden sm:inline-flex items-center rounded border border-zinc-800 bg-zinc-950 px-1.5 py-0.5 text-[10px] font-mono text-zinc-500">
                      Ctrl+K
                    </kbd>
                  </button>
                </div>
              </header>

              <main
                className={cn(
                  'flex-1 p-4 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto',
                  hideMobileNav ? 'pb-28 lg:pb-8' : 'pb-24 lg:pb-8'
                )}
              >
                {children}
              </main>
            </div>

            {!hideMobileNav && <MobileBottomNav onOpenMenu={() => setMobileOpen(true)} />}
            <CommandPalette open={commandOpen} onOpenChange={setCommandOpen} />
          </div>
        </AuthGuard>
      )}
      </EmpresaProvider>
    </AuthProvider>
  );
}
