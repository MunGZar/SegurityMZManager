import React from 'react';
import { Search, RefreshCw, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

export interface FilterToolbarProps {
  search: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
  includeDeleted?: boolean;
  onIncludeDeletedChange?: (checked: boolean) => void;
  deletedLabel?: string;
  onRefresh?: () => void;
  hasActiveFilters?: boolean;
  onClearFilters?: () => void;
  children?: React.ReactNode;
}

export function FilterToolbar({
  search,
  onSearchChange,
  searchPlaceholder = 'Buscar...',
  includeDeleted,
  onIncludeDeletedChange,
  deletedLabel = 'Mostrar eliminados',
  onRefresh,
  hasActiveFilters = false,
  onClearFilters,
  children,
}: FilterToolbarProps) {
  return (
    <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/50 p-4 space-y-3">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <Input
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            className="h-9 pl-9 pr-8 bg-zinc-950/80 border-zinc-800 text-sm text-zinc-100 placeholder:text-zinc-500 focus-visible:border-blue-500 focus-visible:ring-blue-500/20"
          />
          {search && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Limpiar búsqueda"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {hasActiveFilters && onClearFilters && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onClearFilters}
              className="h-9 px-2.5 text-xs text-zinc-400 hover:text-zinc-100 border border-zinc-800/80 hover:bg-zinc-800/60 cursor-pointer"
            >
              <X className="h-3.5 w-3.5 mr-1" />
              Limpiar filtros
            </Button>
          )}

          {onIncludeDeletedChange !== undefined && includeDeleted !== undefined && (
            <label className="flex h-9 items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-950/60 px-3 text-xs font-medium text-zinc-400 hover:text-zinc-200 cursor-pointer select-none transition-colors">
              <input
                type="checkbox"
                checked={includeDeleted}
                onChange={(e) => onIncludeDeletedChange(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-zinc-700 bg-zinc-900 text-blue-600 focus:ring-blue-500 focus:ring-offset-zinc-900"
              />
              <span>{deletedLabel}</span>
            </label>
          )}

          {onRefresh && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={onRefresh}
              title="Actualizar listado"
              className="h-9 w-9 border border-zinc-800 bg-zinc-950/60 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 cursor-pointer"
            >
              <RefreshCw className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>

      {children && (
        <div className="pt-3 border-t border-zinc-800/70">
          {children}
        </div>
      )}
    </div>
  );
}
