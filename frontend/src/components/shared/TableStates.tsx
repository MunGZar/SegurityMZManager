import React from 'react';
import { LucideIcon } from 'lucide-react';

export interface TableLoadingStateProps {
  message?: string;
  rows?: number;
}

export function TableLoadingState({ message = 'Cargando registros...', rows = 5 }: TableLoadingStateProps) {
  return (
    <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 overflow-hidden">
      <div className="divide-y divide-zinc-800/60">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex items-center justify-between gap-4 px-4 py-3.5 animate-pulse">
            <div className="flex items-center gap-3 flex-1">
              <div className="h-4 w-24 rounded bg-zinc-800/80" />
              <div className="h-4 w-48 rounded bg-zinc-800/60" />
            </div>
            <div className="hidden sm:flex items-center gap-4">
              <div className="h-4 w-24 rounded bg-zinc-800/60" />
              <div className="h-5 w-20 rounded-full bg-zinc-800/70" />
            </div>
            <div className="h-7 w-24 rounded bg-zinc-800/70" />
          </div>
        ))}
      </div>
      <div className="border-t border-zinc-800/60 bg-zinc-950/40 px-4 py-2 text-center text-xs text-zinc-500">
        {message}
      </div>
    </div>
  );
}

export interface TableEmptyStateProps {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export function TableEmptyState({ icon: Icon, title, description, action }: TableEmptyStateProps) {
  return (
    <div className="rounded-xl border border-dashed border-zinc-800 bg-zinc-900/20 py-16 px-4 text-center">
      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900/80 text-zinc-500">
        <Icon className="h-6 w-6 stroke-[1.5]" />
      </div>
      <p className="text-sm font-semibold text-zinc-300">{title}</p>
      {description && <p className="mx-auto mt-1 max-w-sm text-xs text-zinc-500">{description}</p>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}
