import React from 'react';
import { Eye, Edit2, Trash2, RotateCcw, Package } from 'lucide-react';
import { Producto } from '@/services/productos.service';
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
  StatusBadge,
  TablePagination,
  TableSortHeader,
  TableLoadingState,
  TableEmptyState,
} from '@/components/shared';
import { formatCurrency } from '@/lib/utils';

interface ProductoTableProps {
  productos: Producto[];
  total: number;
  page: number;
  limit: number;
  sortBy: string;
  sortOrder: 'asc' | 'desc';
  loading: boolean;
  onPageChange: (page: number) => void;
  onLimitChange: (limit: number) => void;
  onSort: (field: string) => void;
  onView: (producto: Producto) => void;
  onEdit: (producto: Producto) => void;
  onDelete: (producto: Producto) => void;
  onRestore: (producto: Producto) => void;
}

export function ProductoTable({
  productos,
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
  onDelete,
  onRestore,
}: ProductoTableProps) {
  if (loading) {
    return <TableLoadingState message="Cargando catálogo de productos..." />;
  }

  if (productos.length === 0) {
    return (
      <TableEmptyState
        icon={Package}
        title="No se encontraron productos"
        description="No hay equipos o insumos que coincidan con la búsqueda o filtros activos."
      />
    );
  }

  const renderActions = (producto: Producto) => {
    const isDeleted = Boolean(producto.deletedAt);
    return (
      <div className="flex items-center justify-end gap-1">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => onView(producto)}
          className="h-8 w-8 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 cursor-pointer"
          title="Ver ficha técnica"
        >
          <Eye className="h-4 w-4" />
        </Button>

        {!isDeleted ? (
          <>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onEdit(producto)}
              className="h-8 w-8 text-blue-400 hover:text-blue-300 hover:bg-blue-500/10 cursor-pointer"
              title="Editar"
            >
              <Edit2 className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onDelete(producto)}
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
            onClick={() => onRestore(producto)}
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
        {productos.map((producto) => {
          const isDeleted = Boolean(producto.deletedAt);
          return (
            <div
              key={producto.id}
              className={`rounded-xl border border-zinc-800/80 bg-zinc-900/50 p-4 space-y-2.5 ${
                isDeleted ? 'opacity-65' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <span className="font-mono text-[11px] font-medium text-blue-400">
                    {producto.codigoInterno}
                  </span>
                  <p className="font-semibold text-zinc-100 truncate">{producto.nombre}</p>
                  <p className="text-xs text-zinc-500">
                    {producto.marca?.nombre || 'Sin marca'} · {producto.categoria?.nombre || 'Sin categoría'}
                  </p>
                </div>
                {isDeleted ? (
                  <StatusBadge variant="deleted" dot />
                ) : producto.activo ? (
                  <StatusBadge variant="active" dot />
                ) : (
                  <StatusBadge variant="inactive" dot />
                )}
              </div>

              <div className="flex items-center justify-between border-t border-zinc-800/70 pt-2.5 text-xs">
                <span className="text-zinc-500">
                  Costo: {formatCurrency(producto.precioCompra)} (+{producto.margenPorcentaje}%)
                </span>
                <span className="font-mono text-sm font-semibold text-emerald-400 tabular-nums">
                  {formatCurrency(producto.precioVenta)}
                </span>
              </div>

              <div className="flex justify-end border-t border-zinc-800/70 pt-2">
                {renderActions(producto)}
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
                <TableSortHeader field="codigoInterno" sortBy={sortBy} sortOrder={sortOrder} onSort={onSort}>
                  SKU
                </TableSortHeader>
                <TableSortHeader field="nombre" sortBy={sortBy} sortOrder={sortOrder} onSort={onSort}>
                  Producto
                </TableSortHeader>
                <TableHead className="text-zinc-400 font-semibold h-10 px-4">Marca y Categoría</TableHead>
                <TableHead className="text-zinc-400 font-semibold h-10 px-4">Proveedor</TableHead>
                <TableSortHeader
                  field="precioVenta"
                  sortBy={sortBy}
                  sortOrder={sortOrder}
                  onSort={onSort}
                  className="text-right"
                >
                  Precio Venta
                </TableSortHeader>
                <TableSortHeader
                  field="activo"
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
              {productos.map((producto) => {
                const isDeleted = Boolean(producto.deletedAt);
                return (
                  <TableRow
                    key={producto.id}
                    className={`border-b border-zinc-800/60 hover:bg-zinc-800/20 transition-colors ${
                      isDeleted ? 'bg-red-950/10 opacity-65' : ''
                    }`}
                  >
                    <TableCell className="px-4 py-3.5 font-mono text-xs font-medium text-blue-400">
                      {producto.codigoInterno}
                    </TableCell>
                    <TableCell className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        {producto.imagenUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={producto.imagenUrl}
                            alt={producto.nombre}
                            className="h-9 w-9 rounded-lg object-cover border border-zinc-800 bg-zinc-950 shrink-0"
                          />
                        ) : (
                          <div className="h-9 w-9 rounded-lg bg-zinc-950 border border-zinc-800 flex items-center justify-center text-zinc-600 shrink-0">
                            <Package className="h-4 w-4" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="font-medium text-zinc-100 truncate max-w-[260px]">
                            {producto.nombre}
                          </p>
                          {producto.modelo && (
                            <p className="text-xs text-zinc-500 font-mono truncate">
                              {producto.modelo}
                            </p>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="px-4 py-3.5">
                      <span className="inline-block px-2 py-0.5 text-xs rounded bg-zinc-800/90 text-zinc-200 font-medium">
                        {producto.marca?.nombre || 'Sin Marca'}
                      </span>
                      <p className="text-xs text-zinc-500 mt-0.5">
                        {producto.categoria?.nombre || 'Sin Categoría'}
                      </p>
                    </TableCell>
                    <TableCell className="px-4 py-3.5 text-xs text-zinc-300">
                      {producto.proveedor?.nombre || 'N/A'}
                    </TableCell>
                    <TableCell className="px-4 py-3.5 text-right tabular-nums">
                      <p className="font-mono font-semibold text-emerald-400 text-sm">
                        {formatCurrency(producto.precioVenta)}
                      </p>
                      <p className="text-[11px] text-zinc-500">
                        Costo: {formatCurrency(producto.precioCompra)} (+{producto.margenPorcentaje}%)
                      </p>
                    </TableCell>
                    <TableCell className="px-4 py-3.5 text-center">
                      {isDeleted ? (
                        <StatusBadge variant="deleted" dot />
                      ) : producto.activo ? (
                        <StatusBadge variant="active" dot />
                      ) : (
                        <StatusBadge variant="inactive" dot />
                      )}
                    </TableCell>
                    <TableCell className="px-4 py-3.5 text-right">{renderActions(producto)}</TableCell>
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
