import React from 'react';
import { cn } from '@/lib/utils';

export type StatusVariant =
  | 'deleted'
  | 'active'
  | 'inactive'
  | 'prospect'
  | 'draft'
  | 'info'
  | 'success'
  | 'warning'
  | 'danger'
  | 'progress';

export interface StatusBadgeProps {
  variant?: StatusVariant;
  label?: string;
  className?: string;
  dot?: boolean;
}

const variantStyles: Record<StatusVariant, { defaultLabel: string; classes: string; dotColor: string }> = {
  deleted: {
    defaultLabel: 'Eliminado',
    classes: 'bg-red-950/40 border-red-500/30 text-red-400',
    dotColor: 'bg-red-400',
  },
  active: {
    defaultLabel: 'Activo',
    classes: 'bg-emerald-950/40 border-emerald-500/30 text-emerald-400',
    dotColor: 'bg-emerald-400',
  },
  success: {
    defaultLabel: 'Completado',
    classes: 'bg-emerald-950/40 border-emerald-500/30 text-emerald-400',
    dotColor: 'bg-emerald-400',
  },
  inactive: {
    defaultLabel: 'Inactivo',
    classes: 'bg-zinc-800/80 border-zinc-700 text-zinc-400',
    dotColor: 'bg-zinc-400',
  },
  draft: {
    defaultLabel: 'Borrador',
    classes: 'bg-zinc-800/80 border-zinc-700 text-zinc-300',
    dotColor: 'bg-zinc-400',
  },
  prospect: {
    defaultLabel: 'Prospecto',
    classes: 'bg-sky-950/40 border-sky-500/30 text-sky-400',
    dotColor: 'bg-sky-400',
  },
  info: {
    defaultLabel: 'Info',
    classes: 'bg-sky-950/40 border-sky-500/30 text-sky-400',
    dotColor: 'bg-sky-400',
  },
  progress: {
    defaultLabel: 'En proceso',
    classes: 'bg-blue-950/50 border-blue-500/35 text-blue-300',
    dotColor: 'bg-blue-400',
  },
  warning: {
    defaultLabel: 'Pendiente',
    classes: 'bg-amber-950/40 border-amber-500/30 text-amber-300',
    dotColor: 'bg-amber-400',
  },
  danger: {
    defaultLabel: 'Urgente',
    classes: 'bg-red-950/50 border-red-500/35 text-red-300',
    dotColor: 'bg-red-400',
  },
};

export function StatusBadge({
  variant = 'inactive',
  label,
  className = '',
  dot = false,
}: StatusBadgeProps) {
  const config = variantStyles[variant] || variantStyles.inactive;
  const displayLabel = label || config.defaultLabel;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border whitespace-nowrap',
        config.classes,
        className
      )}
    >
      {dot && <span className={cn('h-1.5 w-1.5 rounded-full shrink-0', config.dotColor)} />}
      {displayLabel}
    </span>
  );
}

const COTIZACION_MAP: Record<string, { variant: StatusVariant; label: string }> = {
  BORRADOR: { variant: 'draft', label: 'Borrador' },
  ENVIADA: { variant: 'info', label: 'Enviada' },
  APROBADA: { variant: 'success', label: 'Aprobada' },
  RECHAZADA: { variant: 'danger', label: 'Rechazada' },
  VENCIDA: { variant: 'warning', label: 'Vencida' },
};

export function CotizacionEstadoBadge({ estado, isDeleted }: { estado: string; isDeleted?: boolean }) {
  if (isDeleted) return <StatusBadge variant="deleted" label="Eliminada" dot />;
  const cfg = COTIZACION_MAP[estado] || { variant: 'inactive' as StatusVariant, label: estado };
  return <StatusBadge variant={cfg.variant} label={cfg.label} dot />;
}

const ORDEN_ESTADO_MAP: Record<string, { variant: StatusVariant; label: string }> = {
  PENDIENTE: { variant: 'warning', label: 'Pendiente' },
  PROGRAMADA: { variant: 'info', label: 'Programada' },
  EN_PROCESO: { variant: 'progress', label: 'En proceso' },
  FINALIZADA: { variant: 'success', label: 'Finalizada' },
  CANCELADA: { variant: 'danger', label: 'Cancelada' },
};

export function OrdenEstadoBadge({ estado, isDeleted }: { estado: string; isDeleted?: boolean }) {
  if (isDeleted) return <StatusBadge variant="deleted" label="Eliminada" dot />;
  const cfg = ORDEN_ESTADO_MAP[estado] || { variant: 'inactive' as StatusVariant, label: estado };
  return <StatusBadge variant={cfg.variant} label={cfg.label} dot />;
}

const PRIORIDAD_MAP: Record<string, { variant: StatusVariant; label: string }> = {
  BAJA: { variant: 'inactive', label: 'Baja' },
  MEDIA: { variant: 'info', label: 'Media' },
  ALTA: { variant: 'warning', label: 'Alta' },
  URGENTE: { variant: 'danger', label: 'Urgente' },
};

export function PrioridadBadge({ prioridad }: { prioridad: string }) {
  const cfg = PRIORIDAD_MAP[prioridad] || { variant: 'inactive' as StatusVariant, label: prioridad };
  return <StatusBadge variant={cfg.variant} label={cfg.label} className="text-[11px] px-2 py-0.5" />;
}
