import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

export interface TablePaginationProps {
  page: number;
  limit: number;
  total: number;
  onPageChange: (page: number) => void;
  onLimitChange: (limit: number) => void;
  limitOptions?: number[];
}

export function TablePagination({
  page,
  limit,
  total,
  onPageChange,
  onLimitChange,
  limitOptions = [5, 10, 20, 50],
}: TablePaginationProps) {
  const totalPages = Math.ceil(total / limit) || 1;
  const startItem = total > 0 ? (page - 1) * limit + 1 : 0;
  const endItem = Math.min(page * limit, total);

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between px-1 py-2">
      <div className="flex flex-wrap items-center gap-4">
        <p className="text-xs text-zinc-500 tabular-nums">
          Mostrando <span className="font-semibold text-zinc-300">{startItem}</span> a{' '}
          <span className="font-semibold text-zinc-300">{endItem}</span> de{' '}
          <span className="font-semibold text-zinc-300">{total}</span> registros
        </p>

        <div className="flex items-center gap-1.5">
          <span className="text-xs text-zinc-500">Filas:</span>
          <select
            value={limit}
            onChange={(e) => onLimitChange(Number(e.target.value))}
            className="h-7 rounded-md border border-zinc-800 bg-zinc-950 px-2 text-xs text-zinc-300 focus:border-blue-500 focus:outline-none"
          >
            {limitOptions.map((pageSize) => (
              <option key={pageSize} value={pageSize}>
                {pageSize}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex items-center justify-end gap-1.5">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className="h-8 gap-1 border border-zinc-800 bg-zinc-950/60 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200 cursor-pointer disabled:opacity-40"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          Anterior
        </Button>
        <div className="flex h-8 items-center justify-center rounded-md border border-zinc-800 bg-zinc-950 px-3 text-xs font-medium text-zinc-300 tabular-nums">
          {page} / {totalPages}
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          className="h-8 gap-1 border border-zinc-800 bg-zinc-950/60 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200 cursor-pointer disabled:opacity-40"
        >
          Siguiente
          <ChevronRight className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}
