import React, { useState, useMemo } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Clock, Eye, RefreshCw } from 'lucide-react';
import { OrdenTrabajo } from '@/services/ordenes-trabajo.service';
import { Button } from '@/components/ui/button';
import { OrdenEstadoBadge, PrioridadBadge } from '@/components/shared';
import { toLocalDateKey } from '@/lib/utils';

interface OrdenesCalendarViewProps {
  ordenes: OrdenTrabajo[];
  onView: (orden: OrdenTrabajo) => void;
  onChangeEstado: (orden: OrdenTrabajo) => void;
}

const MONTH_NAMES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

export function OrdenesCalendarView({ ordenes, onView, onChangeEstado }: OrdenesCalendarViewProps) {
  const [currentDate, setCurrentDate] = useState(new Date());

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDay = (() => {
    const day = new Date(year, month, 1).getDay();
    return day === 0 ? 6 : day - 1;
  })();

  const ordenesByDate = useMemo(() => {
    return ordenes.reduce((acc, orden) => {
      if (orden.fechaProgramada) {
        const dateKey = toLocalDateKey(orden.fechaProgramada);
        if (dateKey) {
          if (!acc[dateKey]) acc[dateKey] = [];
          acc[dateKey].push(orden);
          return acc;
        }
      }
      if (!acc['sin-fecha']) acc['sin-fecha'] = [];
      acc['sin-fecha'].push(orden);
      return acc;
    }, {} as Record<string, OrdenTrabajo[]>);
  }, [ordenes]);

  const sinFecha = ordenesByDate['sin-fecha'] || [];
  const todayKey = toLocalDateKey(new Date());

  const renderCells = () => {
    const cells = [];
    for (let i = 0; i < firstDay; i++) {
      cells.push(
        <div
          key={`pad-${i}`}
          className="min-h-[112px] rounded-lg border border-zinc-800/40 bg-zinc-950/30 p-1.5 opacity-35"
        />
      );
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const dateString = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const dayOrdenes = ordenesByDate[dateString] || [];
      const isToday = dateString === todayKey;

      cells.push(
        <div
          key={day}
          className={`min-h-[112px] rounded-lg border p-2 flex flex-col justify-between transition-colors ${
            isToday
              ? 'border-blue-500/50 bg-blue-950/15'
              : 'border-zinc-800/80 bg-zinc-950/50 hover:bg-zinc-900/60'
          }`}
        >
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span
              className={`h-6 w-6 rounded-full flex items-center justify-center font-semibold tabular-nums ${
                isToday ? 'bg-blue-600 text-white' : 'text-zinc-400'
              }`}
            >
              {day}
            </span>
            {dayOrdenes.length > 0 && (
              <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-blue-500/15 text-blue-300 border border-blue-500/25 tabular-nums">
                {dayOrdenes.length} OT
              </span>
            )}
          </div>

          <div className="space-y-1.5 overflow-y-auto max-h-[84px] custom-scrollbar">
            {dayOrdenes.map((ot) => (
              <button
                key={ot.id}
                type="button"
                onClick={() => onView(ot)}
                className="w-full text-left p-1.5 rounded-md bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 text-xs cursor-pointer transition-colors"
              >
                <div className="flex items-center justify-between gap-1 font-mono text-[11px] font-semibold text-blue-400">
                  <span className="truncate">{ot.folio}</span>
                  {ot.horaProgramada && (
                    <span className="text-[10px] text-amber-400 shrink-0">{ot.horaProgramada}</span>
                  )}
                </div>
                <div className="text-[11px] text-zinc-200 truncate font-medium">
                  {ot.cliente?.nombre}
                </div>
              </button>
            ))}
          </div>
        </div>
      );
    }

    return cells;
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-4">
        {/* Calendar Header */}
        <div className="flex items-center justify-between mb-4 border-b border-zinc-800/80 pb-3">
          <div className="flex items-center gap-2.5">
            <CalendarIcon className="h-4 w-4 text-blue-400" />
            <h2 className="text-base font-semibold text-zinc-100">
              {MONTH_NAMES[month]} {year}
            </h2>
          </div>
          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentDate(new Date(year, month - 1, 1))}
              className="h-8 border-zinc-800 bg-zinc-950/70 text-zinc-300 hover:bg-zinc-800 cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentDate(new Date())}
              className="h-8 border-zinc-800 bg-zinc-950/70 text-xs text-zinc-300 hover:bg-zinc-800 cursor-pointer"
            >
              Hoy
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentDate(new Date(year, month + 1, 1))}
              className="h-8 border-zinc-800 bg-zinc-950/70 text-zinc-300 hover:bg-zinc-800 cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Scrollable on small screens */}
        <div className="overflow-x-auto pb-1">
          <div className="min-w-[680px]">
            <div className="grid grid-cols-7 text-center text-xs font-medium text-zinc-400 mb-2">
              <div>Lun</div>
              <div>Mar</div>
              <div>Mié</div>
              <div>Jue</div>
              <div>Vie</div>
              <div className="text-blue-400">Sáb</div>
              <div className="text-blue-400">Dom</div>
            </div>

            <div className="grid grid-cols-7 gap-1.5">{renderCells()}</div>
          </div>
        </div>
      </div>

      {/* Unscheduled Orders */}
      {sinFecha.length > 0 && (
        <div className="rounded-xl border border-amber-500/25 bg-amber-950/15 p-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-amber-300 flex items-center gap-2 mb-3">
            <Clock className="h-4 w-4" />
            Pendientes de programar ({sinFecha.length})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {sinFecha.map((ot) => (
              <div
                key={ot.id}
                className="p-3 rounded-lg bg-zinc-900/90 border border-zinc-800 hover:border-amber-500/40 transition-colors flex items-center justify-between gap-2"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-semibold text-amber-300 text-xs">{ot.folio}</span>
                    <OrdenEstadoBadge estado={ot.estado} />
                    <PrioridadBadge prioridad={ot.prioridad} />
                  </div>
                  <div className="text-xs text-zinc-100 font-medium truncate">{ot.cliente?.nombre}</div>
                  <div className="text-[11px] text-zinc-500 truncate">
                    {ot.direccion || 'Sin dirección asignada'}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => onView(ot)}
                    className="h-8 w-8 text-zinc-300 hover:text-white cursor-pointer"
                    title="Ver ficha"
                  >
                    <Eye className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => onChangeEstado(ot)}
                    className="h-8 w-8 text-amber-400 hover:text-amber-300 cursor-pointer"
                    title="Cambiar estado"
                  >
                    <RefreshCw className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
