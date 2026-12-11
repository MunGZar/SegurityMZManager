'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, FileText, Users, Package, Menu } from 'lucide-react';
import { cn } from '@/lib/utils';

interface MobileBottomNavProps {
  onOpenMenu: () => void;
}

const NAV_ITEMS = [
  { href: '/', label: 'Inicio', icon: LayoutDashboard },
  { href: '/cotizaciones', label: 'Cotizar', icon: FileText },
  { href: '/clientes', label: 'Clientes', icon: Users },
  { href: '/productos', label: 'Catálogo', icon: Package },
];

/**
 * Barra de navegación inferior estilo iOS para pantallas móviles.
 */
export function MobileBottomNav({ onOpenMenu }: MobileBottomNavProps) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navegación móvil principal"
      className="fixed bottom-0 inset-x-0 z-30 border-t border-zinc-800/80 bg-zinc-950/90 backdrop-blur-xl lg:hidden print:hidden pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-5 h-16 max-w-lg mx-auto px-1">
        {NAV_ITEMS.map((item) => {
          const isActive =
            item.href === '/'
              ? pathname === '/'
              : pathname?.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex flex-col items-center justify-center gap-1 min-h-[44px] rounded-xl transition-transform active:scale-95',
                isActive ? 'text-emerald-400' : 'text-zinc-400 hover:text-zinc-200',
              )}
            >
              <Icon className="h-5 w-5" />
              <span className="text-[10px] font-medium leading-none">
                {item.label}
              </span>
            </Link>
          );
        })}

        <button
          type="button"
          onClick={onOpenMenu}
          className="flex flex-col items-center justify-center gap-1 min-h-[44px] rounded-xl text-zinc-400 hover:text-zinc-200 transition-transform active:scale-95"
        >
          <Menu className="h-5 w-5" />
          <span className="text-[10px] font-medium leading-none">Más</span>
        </button>
      </div>
    </nav>
  );
}
