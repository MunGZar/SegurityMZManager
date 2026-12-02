import React from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { TableHead } from '@/components/ui/table';
import { cn } from '@/lib/utils';

export interface TableSortHeaderProps {
  field: string;
  sortBy: string;
  sortOrder?: 'asc' | 'desc';
  onSort: (field: string) => void;
  children: React.ReactNode;
  className?: string;
}

export function TableSortHeader({
  field,
  sortBy,
  sortOrder,
  onSort,
  children,
  className = '',
}: TableSortHeaderProps) {
  const active = sortBy === field;

  return (
    <TableHead
      className={cn(
        'text-zinc-400 font-semibold h-10 px-4 cursor-pointer select-none group hover:text-zinc-100 transition-colors',
        active && 'text-zinc-100',
        className
      )}
      onClick={() => onSort(field)}
    >
      <span className="inline-flex items-center gap-1.5">
        {children}
        {active ? (
          sortOrder === 'desc' ? (
            <ArrowDown className="h-3.5 w-3.5 text-blue-400 shrink-0" />
          ) : (
            <ArrowUp className="h-3.5 w-3.5 text-blue-400 shrink-0" />
          )
        ) : (
          <ArrowUpDown className="h-3.5 w-3.5 text-zinc-600 group-hover:text-zinc-400 shrink-0" />
        )}
      </span>
    </TableHead>
  );
}
