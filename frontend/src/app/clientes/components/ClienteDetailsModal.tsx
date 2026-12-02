import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Info,
  Phone,
  Mail,
  MapPin,
  FileText,
  Calendar,
  Layers,
  FileCheck2,
  Wrench,
  Plus,
} from 'lucide-react';
import { Cliente } from '@/services/clientes.service';
import { cotizacionesService } from '@/services/cotizaciones.service';
import { ordenesTrabajoService } from '@/services/ordenes-trabajo.service';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { StatusBadge } from '@/components/shared';
import { formatDate } from '@/lib/utils';

interface ClienteDetailsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  cliente: Cliente | null;
}

export function ClienteDetailsModal({
  open,
  onOpenChange,
  cliente,
}: ClienteDetailsModalProps) {
  const [cotizacionesCount, setCotizacionesCount] = useState<number | null>(null);
  const [ordenesCount, setOrdenesCount] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    async function loadRelated() {
      if (!open || !cliente) return;
      setCotizacionesCount(null);
      setOrdenesCount(null);
      try {
        const [cotRes, otRes] = await Promise.all([
          cotizacionesService.getAll({ clienteId: cliente.id, limit: 1 }),
          ordenesTrabajoService.getAll({ clienteId: cliente.id, limit: 1 }),
        ]);
        if (active) {
          setCotizacionesCount(cotRes.total);
          setOrdenesCount(otRes.total);
        }
      } catch {
        if (active) {
          setCotizacionesCount(0);
          setOrdenesCount(0);
        }
      }
    }
    loadRelated();
    return () => {
      active = false;
    };
  }, [open, cliente]);

  if (!cliente) return null;

  const getStatusBadge = (status: string, deletedAt?: string | null) => {
    if (deletedAt) {
      return <StatusBadge variant="deleted" label="Eliminado Lógicamente" dot />;
    }

    switch (status) {
      case 'PROSPECTO':
        return <StatusBadge variant="prospect" label="Prospecto" dot />;
      case 'ACTIVO':
        return <StatusBadge variant="active" label="Cliente Activo" dot />;
      case 'INACTIVO':
        return <StatusBadge variant="inactive" label="Inactivo" dot />;
      default:
        return null;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[560px] border-zinc-800 bg-zinc-900 text-zinc-100">
        <DialogHeader>
          <DialogTitle className="text-zinc-100 text-lg font-semibold flex items-center gap-2">
            <Info className="h-5 w-5 text-blue-400" />
            Ficha del Cliente
          </DialogTitle>
          <DialogDescription className="text-zinc-400 text-xs">
            Información de contacto, estado comercial e historial operativo.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 py-2">
          <div className="flex gap-4 items-center p-4 rounded-xl bg-zinc-950/60 border border-zinc-800/80">
            <div className="h-12 w-12 rounded-xl bg-blue-600/15 text-blue-400 border border-blue-500/25 flex items-center justify-center font-semibold text-lg uppercase shrink-0">
              {cliente.nombre.charAt(0)}
            </div>
            <div className="overflow-hidden flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-semibold text-zinc-100 leading-tight truncate">
                  {cliente.nombre}
                </h3>
                {getStatusBadge(cliente.status, cliente.deletedAt)}
              </div>
              <p className="text-xs text-zinc-500 mt-1 font-mono">
                {cliente.identificacion || 'Sin identificación'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <span className="text-[11px] text-zinc-500 font-semibold uppercase tracking-wider">
                Teléfono
              </span>
              <p className="text-sm text-zinc-200 flex items-center gap-1.5">
                <Phone className="h-3.5 w-3.5 text-zinc-500" />
                {cliente.telefono || 'No registrado'}
              </p>
            </div>
            <div className="space-y-1">
              <span className="text-[11px] text-zinc-500 font-semibold uppercase tracking-wider">
                Correo Electrónico
              </span>
              <p className="text-sm text-zinc-200 flex items-center gap-1.5 truncate">
                <Mail className="h-3.5 w-3.5 text-zinc-500 shrink-0" />
                <span className="truncate">{cliente.email || 'No registrado'}</span>
              </p>
            </div>
            <div className="space-y-1">
              <span className="text-[11px] text-zinc-500 font-semibold uppercase tracking-wider">
                Dirección Física
              </span>
              <p className="text-sm text-zinc-200 flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-zinc-500 shrink-0" />
                <span>{cliente.direccion || 'Sin dirección'}</span>
              </p>
            </div>
            <div className="space-y-1">
              <span className="text-[11px] text-zinc-500 font-semibold uppercase tracking-wider">
                Fecha de Registro
              </span>
              <p className="text-sm text-zinc-200 flex items-center gap-1.5 tabular-nums">
                <Calendar className="h-3.5 w-3.5 text-zinc-500" />
                {formatDate(cliente.createdAt, true)}
              </p>
            </div>
          </div>

          <div className="space-y-1.5 border-t border-zinc-800/70 pt-4">
            <span className="text-[11px] text-zinc-500 font-semibold uppercase tracking-wider flex items-center gap-1.5">
              <FileText className="h-3.5 w-3.5" />
              Notas Internas
            </span>
            <p className="text-xs text-zinc-300 bg-zinc-950/60 border border-zinc-800/70 p-3 rounded-lg whitespace-pre-wrap leading-relaxed">
              {cliente.notas || 'Sin anotaciones adicionales.'}
            </p>
          </div>

          <div className="border-t border-zinc-800/70 pt-4 space-y-2.5">
            <span className="text-[11px] text-zinc-500 font-semibold uppercase tracking-wider flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5" />
              Actividad Comercial y Técnica
            </span>
            <div className="grid grid-cols-2 gap-3">
              <Link
                href="/cotizaciones"
                className="p-3 rounded-lg bg-zinc-950/60 border border-zinc-800/80 hover:border-zinc-700 flex items-center gap-2.5 transition-colors"
              >
                <FileCheck2 className="h-5 w-5 text-blue-400 shrink-0" />
                <div>
                  <p className="text-[11px] text-zinc-500">Cotizaciones</p>
                  <p className="text-sm font-semibold text-zinc-200 tabular-nums">
                    {cotizacionesCount === null ? '...' : `${cotizacionesCount} registro(s)`}
                  </p>
                </div>
              </Link>
              <Link
                href="/ordenes-trabajo"
                className="p-3 rounded-lg bg-zinc-950/60 border border-zinc-800/80 hover:border-zinc-700 flex items-center gap-2.5 transition-colors"
              >
                <Wrench className="h-5 w-5 text-emerald-400 shrink-0" />
                <div>
                  <p className="text-[11px] text-zinc-500">Órdenes de Trabajo</p>
                  <p className="text-sm font-semibold text-zinc-200 tabular-nums">
                    {ordenesCount === null ? '...' : `${ordenesCount} registro(s)`}
                  </p>
                </div>
              </Link>
            </div>
          </div>
        </div>

        <DialogFooter className="pt-3 border-t border-zinc-800 flex-col sm:flex-row gap-2">
          {!cliente.deletedAt && (
            <Link
              href={`/cotizaciones/nueva?clienteId=${cliente.id}`}
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3.5 text-xs font-medium text-white hover:bg-blue-500 transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
              Nueva Cotización para Cliente
            </Link>
          )}
          <Button
            type="button"
            variant="ghost"
            onClick={() => onOpenChange(false)}
            className="h-9 border border-zinc-800 text-zinc-300 hover:bg-zinc-800 hover:text-zinc-100 cursor-pointer"
          >
            Cerrar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
