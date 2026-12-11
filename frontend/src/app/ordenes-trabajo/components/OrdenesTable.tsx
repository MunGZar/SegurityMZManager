import React from 'react';
import Link from 'next/link';
import { Eye, Edit2, Trash2, RotateCcw, Wrench, Calendar, Camera, RefreshCw } from 'lucide-react';
import { OrdenTrabajo } from '@/services/ordenes-trabajo.service';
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
  OrdenEstadoBadge,
  PrioridadBadge,
  TablePagination,
  TableSortHeader,
  TableLoadingState,
  TableEmptyState,
} from '@/components/shared';
import { formatDate } from '@/lib/utils';

interface OrdenesTableProps {
  ordenes: OrdenTrabajo[];
  total: number;
  page: number;
  limit: number;
  sortBy: string;
  sortOrder: 'asc' | 'desc';
  loading: boolean;
  onPageChange: (page: number) => void;
  onLimitChange: (limit: number) => void;
  onSort: (field: string) => void;
  onView: (orden: OrdenTrabajo) => void;
  onEdit: (orden: OrdenTrabajo) => void;
  onChangeEstado: (orden: OrdenTrabajo) => void;
  onEvidencias: (orden: OrdenTrabajo) => void;
  onDelete: (orden: OrdenTrabajo) => void;
  onRestore: (orden: OrdenTrabajo) => void;
}

export function OrdenesTable({
  ordenes,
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
  onEdit,
  onChangeEstado,
  onEvidencias,
  onDelete,
  onRestore,
}: OrdenesTableProps) {
  if (loading) {
    return <TableLoadingState message="Cargando órdenes de trabajo..." />;
  }

  if (ordenes.length === 0) {
    return (
      <TableEmptyState
        icon={Wrench}
        title="No se encontraron órdenes de trabajo"
        description="Genera una orden a partir de cualquier cotización aprobada."
      />
    );
  }

  const renderActions = (orden: OrdenTrabajo) => {
    const isDeleted = Boolean(orden.deletedAt);
    return (
      <div className="flex items-center justify-end gap-1">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => onView(orden)}
          className="h-8 w-8 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 cursor-pointer"
          title="Ver ficha operativa"
        >
          <Eye className="h-4 w-4" />
        </Button>

        {!isDeleted ? (
          <>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onChangeEstado(orden)}
              className="h-8 w-8 text-sky-400 hover:text-sky-300 hover:bg-sky-500/10 cursor-pointer"
              title="Cambiar estado"
            >
              <RefreshCw className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onEdit(orden)}
              className="h-8 w-8 text-blue-400 hover:text-blue-300 hover:bg-blue-500/10 cursor-pointer"
              title="Editar ficha técnica y programación"
            >
              <Edit2 className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onDelete(orden)}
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
            onClick={() => onRestore(orden)}
            className="h-8 w-8 text-amber-400 hover:text-amber-300 hover:bg-amber-500/10 cursor-pointer"
            title="Restaurar orden"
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
        {ordenes.map((orden) => {
          const isDeleted = Boolean(orden.deletedAt);
          return (
            <div
              key={orden.id}
              className={`rounded-xl border border-zinc-800/80 bg-zinc-900/50 p-4 space-y-3 ${
                isDeleted ? 'opacity-65' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-sm font-semibold text-blue-400">
                    {orden.folio}
                  </span>
                  <p className="font-medium text-zinc-100 mt-0.5">{orden.cliente?.nombre}</p>
                  {orden.direccion && (
                    <p className="text-xs text-zinc-500 truncate max-w-[260px]">{orden.direccion}</p>
                  )}
                </div>
                <OrdenEstadoBadge estado={orden.estado} isDeleted={isDeleted} />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400 border-t border-zinc-800/70 pt-2.5">
                <div className="flex items-center gap-2">
                  <PrioridadBadge prioridad={orden.prioridad} />
                  <span className="tabular-nums">
                    {orden.fechaProgramada ? formatDate(orden.fechaProgramada) : 'Sin fecha'}
                  </span>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onEvidencias(orden)}
                  className="h-7 px-2 text-xs text-zinc-300 border border-zinc-800 gap-1"
                >
                  <Camera className="h-3.5 w-3.5" />
                  <span>{orden.evidencias?.length || 0}</span>
                </Button>
              </div>

              <div className="flex justify-end border-t border-zinc-800/70 pt-2">
                {renderActions(orden)}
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
                  Folio OT
                </TableSortHeader>
                <TableHead className="text-zinc-400 font-semibold h-10 px-4">Cliente & Sitio</TableHead>
                <TableHead className="text-zinc-400 font-semibold h-10 px-4">Cotización</TableHead>
                <TableSortHeader
                  field="fechaProgramada"
                  sortBy={sortBy}
                  sortOrder={sortOrder}
                  onSort={onSort}
                >
                  Programación
                </TableSortHeader>
                <TableHead className="text-zinc-400 font-semibold h-10 px-4 text-center">Prioridad</TableHead>
                <TableHead className="text-zinc-400 font-semibold h-10 px-4 text-center">Evidencias</TableHead>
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
              {ordenes.map((orden) => {
                const isDeleted = Boolean(orden.deletedAt);
                return (
                  <TableRow
                    key={orden.id}
                    className={`border-b border-zinc-800/60 hover:bg-zinc-800/20 transition-colors ${
                      isDeleted ? 'bg-red-950/10 opacity-65' : ''
                    }`}
                  >
                    <TableCell className="px-4 py-3.5 font-mono text-xs font-semibold text-blue-400">
                      {orden.folio}
                    </TableCell>
                    <TableCell className="px-4 py-3.5">
                      <p className="font-medium text-zinc-100">{orden.cliente?.nombre || 'N/A'}</p>
                      {orden.direccion && (
                        <p className="text-xs text-zinc-500 truncate max-w-[220px]">{orden.direccion}</p>
                      )}
                    </TableCell>
                    <TableCell className="px-4 py-3.5 font-mono text-xs">
                      {orden.cotizacion?.id ? (
                        <Link
                          href={`/cotizaciones/${orden.cotizacion.id}`}
                          className="text-zinc-300 hover:text-blue-400 hover:underline"
                        >
                          #{orden.cotizacion.folio}
                        </Link>
                      ) : (
                        <span className="text-zinc-500">N/A</span>
                      )}
                    </TableCell>
                    <TableCell className="px-4 py-3.5 text-xs text-zinc-300 tabular-nums">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-zinc-500 shrink-0" />
                        <span>{orden.fechaProgramada ? formatDate(orden.fechaProgramada) : 'Sin fecha'}</span>
                      </div>
                      {orden.horaProgramada && (
                        <span className="text-[11px] text-zinc-500 font-mono block mt-0.5">
                          {orden.horaProgramada}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="px-4 py-3.5 text-center">
                      <PrioridadBadge prioridad={orden.prioridad} />
                    </TableCell>
                    <TableCell className="px-4 py-3.5 text-center">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onEvidencias(orden)}
                        className="h-7 px-2.5 text-xs text-zinc-300 hover:text-white border border-zinc-800 bg-zinc-950/60 hover:bg-zinc-800 gap-1.5 cursor-pointer"
                      >
                        <Camera className="h-3.5 w-3.5 text-blue-400" />
                        <span className="font-mono tabular-nums">{orden.evidencias?.length || 0}</span>
                      </Button>
                    </TableCell>
                    <TableCell className="px-4 py-3.5 text-center">
                      <OrdenEstadoBadge estado={orden.estado} isDeleted={isDeleted} />
                    </TableCell>
                    <TableCell className="px-4 py-3.5 text-right">{renderActions(orden)}</TableCell>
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
