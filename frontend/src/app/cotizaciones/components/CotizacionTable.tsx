import React from 'react';
import Link from 'next/link';
import { Eye, Edit2, Trash2, RotateCcw, FileText, Copy, RefreshCw, Wrench } from 'lucide-react';
import { Cotizacion } from '@/services/cotizaciones.service';
import { formatCurrency, formatDate } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  CotizacionEstadoBadge,
  TablePagination,
  TableSortHeader,
  TableLoadingState,
  TableEmptyState,
} from '@/components/shared';

interface CotizacionTableProps {
  cotizaciones: Cotizacion[];
  total: number;
  page: number;
  limit: number;
  sortBy: string;
  sortOrder: 'asc' | 'desc';
  loading: boolean;
  onPageChange: (page: number) => void;
  onLimitChange: (limit: number) => void;
  onSort: (field: string) => void;
  onView: (cotizacion: Cotizacion) => void;
  onChangeEstado: (cotizacion: Cotizacion) => void;
  onDuplicate: (cotizacion: Cotizacion) => void;
  onDelete: (cotizacion: Cotizacion) => void;
  onRestore: (cotizacion: Cotizacion) => void;
}

export function CotizacionTable({
  cotizaciones,
  total,
  page,
  limit,
  sortBy,
  sortOrder,
  loading,
  onPageChange,
  onLimitChange,
  onSort,
  onView,
  onChangeEstado,
  onDuplicate,
  onDelete,
  onRestore,
}: CotizacionTableProps) {
  if (loading) {
    return <TableLoadingState message="Cargando cotizaciones..." />;
  }

  if (cotizaciones.length === 0) {
    return (
      <TableEmptyState
        icon={FileText}
        title="No se encontraron cotizaciones"
        description="No hay propuestas que coincidan con la búsqueda o filtros activos."
        action={
          <Link
            href="/cotizaciones/nueva"
            className="inline-flex h-8 items-center rounded-lg bg-blue-600 px-3 text-xs font-medium text-white hover:bg-blue-500"
          >
            Crear primera cotización
          </Link>
        }
      />
    );
  }

  const renderActions = (cot: Cotizacion) => {
    const isDeleted = Boolean(cot.deletedAt);
    const hasActiveOT = Boolean(cot.ordenTrabajo && !cot.ordenTrabajo.deletedAt);

    return (
      <div className="flex items-center justify-end gap-1">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => onView(cot)}
          className="h-8 w-8 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 cursor-pointer"
          title="Vista previa y PDF"
        >
          <Eye className="h-4 w-4" />
        </Button>

        {!isDeleted ? (
          <>
            {cot.estado === 'APROBADA' && !hasActiveOT && (
              <Link
                href={`/ordenes-trabajo?cotizacionId=${cot.id}`}
                title="Generar Orden de Trabajo"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-emerald-400 hover:bg-emerald-500/10 hover:text-emerald-300 transition-colors"
              >
                <Wrench className="h-4 w-4" />
              </Link>
            )}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onChangeEstado(cot)}
              className="h-8 w-8 text-sky-400 hover:text-sky-300 hover:bg-sky-500/10 cursor-pointer"
              title="Cambiar estado"
            >
              <RefreshCw className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onDuplicate(cot)}
              className="h-8 w-8 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 cursor-pointer"
              title="Duplicar cotización"
            >
              <Copy className="h-4 w-4" />
            </Button>
            <Link
              href={`/cotizaciones/${cot.id}/editar`}
              title="Editar cotización"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-blue-400 hover:bg-blue-500/10 hover:text-blue-300 transition-colors"
            >
              <Edit2 className="h-4 w-4" />
            </Link>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onDelete(cot)}
              className="h-8 w-8 text-red-400 hover:text-red-300 hover:bg-red-500/10 cursor-pointer"
              title="Desactivar"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </>
        ) : (
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onRestore(cot)}
            className="h-8 w-8 text-amber-400 hover:text-amber-300 hover:bg-amber-500/10 cursor-pointer"
            title="Restaurar"
          >
            <RotateCcw className="h-4 w-4" />
          </Button>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Mobile Cards */}
      <div className="grid gap-3 md:hidden">
        {cotizaciones.map((cot) => {
          const isDeleted = Boolean(cot.deletedAt);
          const totalNum = Number(cot.total) || 0;
          const abonadoNum = (cot.abonos || []).reduce((s, a) => s + (Number(a.monto) || 0), 0);
          const saldoNum = Math.max(0, totalNum - abonadoNum);
          return (
            <div
              key={cot.id}
              className={`rounded-xl border border-zinc-800/80 bg-zinc-900/50 p-4 space-y-3 ${
                isDeleted ? 'opacity-65' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <Link
                    href={`/cotizaciones/${cot.id}`}
                    className="font-mono text-sm font-semibold text-blue-400 hover:underline"
                  >
                    {cot.folio}
                  </Link>
                  <p className="font-medium text-zinc-100 mt-0.5">{cot.cliente?.nombre}</p>
                </div>
                <CotizacionEstadoBadge estado={cot.estado} isDeleted={isDeleted} />
              </div>

              <div className="flex items-center justify-between text-xs text-zinc-400 border-t border-zinc-800/70 pt-2.5">
                <span className="tabular-nums">
                  {formatDate(cot.fecha)} · {cot.detalles?.length || 0} líneas
                </span>
                <div className="text-right">
                  <span className="font-mono text-sm font-semibold text-emerald-400 tabular-nums block">
                    {formatCurrency(cot.total)}
                  </span>
                  {abonadoNum > 0 && (
                    <span className="text-[10px] font-mono text-amber-400 tabular-nums">
                      {saldoNum <= 0 ? 'Pagado 100%' : `Saldo: ${formatCurrency(saldoNum)}`}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex justify-end border-t border-zinc-800/70 pt-2">
                {renderActions(cot)}
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block rounded-xl border border-zinc-800/80 bg-zinc-900/40 overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-zinc-950/60 border-b border-zinc-800">
              <TableRow className="border-b border-zinc-800 hover:bg-transparent">
                <TableSortHeader field="folio" sortBy={sortBy} sortOrder={sortOrder} onSort={onSort}>
                  Folio
                </TableSortHeader>
                <TableSortHeader field="fecha" sortBy={sortBy} sortOrder={sortOrder} onSort={onSort}>
                  Emisión
                </TableSortHeader>
                <TableHead className="text-zinc-400 font-semibold h-10 px-4">Cliente</TableHead>
                <TableHead className="text-zinc-400 font-semibold h-10 px-4 text-center">Ítems</TableHead>
                <TableSortHeader
                  field="total"
                  sortBy={sortBy}
                  sortOrder={sortOrder}
                  onSort={onSort}
                  className="text-right"
                >
                  Total
                </TableSortHeader>
                <TableSortHeader
                  field="estado"
                  sortBy={sortBy}
                  sortOrder={sortOrder}
                  onSort={onSort}
                  className="text-center"
                >
                  Estado
                </TableSortHeader>
                <TableHead className="text-zinc-400 font-semibold h-10 px-4 text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {cotizaciones.map((cot) => {
                const isDeleted = Boolean(cot.deletedAt);
                const hasActiveOT = Boolean(cot.ordenTrabajo && !cot.ordenTrabajo.deletedAt);
                const totalNum = Number(cot.total) || 0;
                const abonadoNum = (cot.abonos || []).reduce((s, a) => s + (Number(a.monto) || 0), 0);
                const saldoNum = Math.max(0, totalNum - abonadoNum);
                return (
                  <TableRow
                    key={cot.id}
                    className={`border-b border-zinc-800/60 hover:bg-zinc-800/20 transition-colors ${
                      isDeleted ? 'bg-red-950/10 opacity-65' : ''
                    }`}
                  >
                    <TableCell className="px-4 py-3.5 font-mono text-xs font-semibold text-blue-400">
                      <Link href={`/cotizaciones/${cot.id}`} className="hover:underline">
                        {cot.folio}
                      </Link>
                      {hasActiveOT && cot.ordenTrabajo && (
                        <Link
                          href={`/ordenes-trabajo?search=${encodeURIComponent(cot.ordenTrabajo.folio)}`}
                          className="mt-1 block text-[10px] font-normal text-zinc-400 hover:text-blue-300"
                        >
                          OT: {cot.ordenTrabajo.folio}
                        </Link>
                      )}
                    </TableCell>
                    <TableCell className="px-4 py-3.5 text-xs text-zinc-400 tabular-nums">
                      {formatDate(cot.fecha)}
                    </TableCell>
                    <TableCell className="px-4 py-3.5">
                      <p className="font-medium text-zinc-100">{cot.cliente?.nombre || 'N/A'}</p>
                      {cot.cliente?.identificacion && (
                        <p className="text-xs text-zinc-500 font-mono">{cot.cliente.identificacion}</p>
                      )}
                    </TableCell>
                    <TableCell className="px-4 py-3.5 text-center text-xs text-zinc-400 tabular-nums">
                      {cot.detalles?.length || 0}
                    </TableCell>
                    <TableCell className="px-4 py-3.5 text-right font-mono font-semibold text-emerald-400 tabular-nums">
                      <div>{formatCurrency(cot.total)}</div>
                      {abonadoNum > 0 && (
                        <div className="text-[10px] font-normal text-amber-400">
                          {saldoNum <= 0 ? 'Pagado 100%' : `Saldo: ${formatCurrency(saldoNum)}`}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="px-4 py-3.5 text-center">
                      <CotizacionEstadoBadge estado={cot.estado} isDeleted={isDeleted} />
                    </TableCell>
                    <TableCell className="px-4 py-3.5 text-right">{renderActions(cot)}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </div>

      <TablePagination
        page={page}
        limit={limit}
        total={total}
        onPageChange={onPageChange}
        onLimitChange={onLimitChange}
      />
    </div>
  );
}
