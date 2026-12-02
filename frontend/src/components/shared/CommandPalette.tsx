'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Users,
  Truck,
  Bookmark,
  Folder,
  Package,
  FileText,
  Wrench,
  Plus,
  Search,
  ArrowRight,
  Settings,
} from 'lucide-react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

interface CommandItem {
  id: string;
  label: string;
  group: 'Navegación' | 'Acciones Rápidas';
  href: string;
  keywords: string;
  icon: React.ComponentType<{ className?: string }>;
}

const COMMANDS: CommandItem[] = [
  { id: 'new-cot', label: 'Nueva Cotización', group: 'Acciones Rápidas', href: '/cotizaciones/nueva', keywords: 'crear cotizar presupuesto propuesta', icon: Plus },
  { id: 'new-ot', label: 'Órdenes de Trabajo (Calendario / Tabla)', group: 'Acciones Rápidas', href: '/ordenes-trabajo', keywords: 'instalacion agenda tecnico', icon: Wrench },
  { id: 'nav-dash', label: 'Dashboard Ejecutivo', group: 'Navegación', href: '/', keywords: 'inicio resumen kpi metricas', icon: LayoutDashboard },
  { id: 'nav-cli', label: 'Clientes', group: 'Navegación', href: '/clientes', keywords: 'cartera prospectos contactos', icon: Users },
  { id: 'nav-cot', label: 'Cotizaciones', group: 'Navegación', href: '/cotizaciones', keywords: 'propuestas folios ventas', icon: FileText },
  { id: 'nav-ot', label: 'Órdenes de Trabajo', group: 'Navegación', href: '/ordenes-trabajo', keywords: 'instalaciones servicio tecnico ot', icon: Wrench },
  { id: 'nav-prod', label: 'Catálogo de Productos', group: 'Navegación', href: '/productos', keywords: 'camaras dvr nvr inventario precios', icon: Package },
  { id: 'nav-prov', label: 'Proveedores', group: 'Navegación', href: '/proveedores', keywords: 'distribuidores compras', icon: Truck },
  { id: 'nav-marc', label: 'Marcas', group: 'Navegación', href: '/marcas', keywords: 'dahua hikvision imou fabricantes', icon: Bookmark },
  { id: 'nav-cat', label: 'Categorías', group: 'Navegación', href: '/categorias', keywords: 'clasificacion tipos', icon: Folder },
  { id: 'nav-conf', label: 'Configuración de Empresa', group: 'Navegación', href: '/configuracion', keywords: 'empresa banco moneda iva pdf logo', icon: Settings },
];

export interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CommandPalette({ open, onOpenChange }: CommandPaletteProps) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return COMMANDS;
    return COMMANDS.filter((c) =>
      `${c.label} ${c.group} ${c.keywords}`.toLowerCase().includes(q)
    );
  }, [query]);

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setQuery('');
      setSelectedIndex(0);
    }
    onOpenChange(nextOpen);
  };

  const handleSelect = (item: CommandItem) => {
    handleOpenChange(false);
    router.push(item.href);
  };

  const safeIndex = filtered.length > 0 ? Math.min(selectedIndex, filtered.length - 1) : 0;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(filtered.length > 0 ? (safeIndex + 1) % filtered.length : 0);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(
        filtered.length > 0 ? (safeIndex - 1 + filtered.length) % filtered.length : 0
      );
    } else if (e.key === 'Enter' && filtered[safeIndex]) {
      e.preventDefault();
      handleSelect(filtered[safeIndex]);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="sm:max-w-lg p-0 gap-0 border-zinc-800 bg-zinc-950 text-zinc-100 overflow-hidden shadow-2xl"
      >
        <div className="flex items-center border-b border-zinc-800/80 px-3.5 py-2.5 gap-2.5">
          <Search className="h-4 w-4 text-zinc-500 shrink-0" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Ir a módulo o acción rápida..."
            className="w-full bg-transparent text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
          />
          <kbd className="hidden sm:inline-flex items-center rounded border border-zinc-800 bg-zinc-900 px-1.5 py-0.5 text-[10px] font-mono text-zinc-500">
            ESC
          </kbd>
        </div>

        <div className="max-h-80 overflow-y-auto p-2 custom-scrollbar">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-xs text-zinc-500">
              No hay coincidencias para &quot;{query}&quot;.
            </div>
          ) : (
            <div className="space-y-1">
              {filtered.map((item, idx) => {
                const Icon = item.icon;
                const active = idx === safeIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onMouseEnter={() => setSelectedIndex(idx)}
                    onClick={() => handleSelect(item)}
                    className={cn(
                      'flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm transition-colors cursor-pointer',
                      active
                        ? 'bg-blue-600/15 text-zinc-100 border border-blue-500/20'
                        : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200 border border-transparent'
                    )}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={cn(
                          'flex h-7 w-7 shrink-0 items-center justify-center rounded-md border',
                          active
                            ? 'border-blue-500/30 bg-blue-500/10 text-blue-400'
                            : 'border-zinc-800 bg-zinc-900 text-zinc-400'
                        )}
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium truncate">{item.label}</p>
                        <p className="text-[10px] uppercase tracking-wider text-zinc-500">
                          {item.group}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className={cn('h-3.5 w-3.5 shrink-0', active ? 'text-blue-400' : 'text-zinc-600')} />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
