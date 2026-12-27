import React, { useState } from 'react';
import {
  Check,
  Copy,
  Edit2,
  Eye,
  Package,
  Pencil,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { Producto, UpdateProductoInput } from '@/services/productos.service';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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
  onDuplicate?: (producto: Producto) => void;
  onQuickUpdate?: (id: string, data: UpdateProductoInput) => Promise<boolean>;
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
  onDuplicate,
  onQuickUpdate,
  onDelete,
  onRestore,
}: ProductoTableProps) {
  const [editingPriceId, setEditingPriceId] = useState<string | null>(null);
  const [draftCosto, setDraftCosto] = useState<number>(0);
  const [draftMargen, setDraftMargen] = useState<number>(0);
  const [savingQuick, setSavingQuick] = useState(false);

  const openQuickPrice = (producto: Producto) => {
    setEditingPriceId(producto.id);
    setDraftCosto(Number(producto.precioCompra) || 0);
    setDraftMargen(Number(producto.margenPorcentaje) || 0);
  };

  const saveQuickPrice = async (productoId: string) => {
    if (!onQuickUpdate) return;
    setSavingQuick(true);
    const ok = await onQuickUpdate(productoId, {
      precioCompra: Math.max(0, draftCosto),
      margenPorcentaje: Math.max(0, draftMargen),
    });
    setSavingQuick(false);
    if (ok) {
      setEditingPriceId(null);
    }
  };

  const handleToggleActivo = async (producto: Producto) => {
    if (!onQuickUpdate || producto.deletedAt) return;
    await onQuickUpdate(producto.id, { activo: !producto.activo });
  };

  const copySku = async (sku: string) => {
    try {
      await navigator.clipboard.writeText(sku);
      toast.success(`SKU ${sku} copiado`);
    } catch {
      // ignore clipboard errors
    }
  };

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
              title="Editar completo"
            >
              <Edit2 className="h-4 w-4" />
            </Button>
            {onDuplicate && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => onDuplicate(producto)}
                className="h-8 w-8 text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/10 cursor-pointer"
                title="Duplicar producto"
              >
                <Copy className="h-4 w-4" />
              </Button>
            )}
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
    <div className="space-y-4 min-w-0 w-full">
      {/* Mobile Cards */}
      <div className="grid grid-cols-1 gap-3 md:hidden min-w-0">
        {productos.map((producto) => {
          const isDeleted = Boolean(producto.deletedAt);
          const isQuickEditing = editingPriceId === producto.id;
          const previewVenta = Number(
            (draftCosto + draftCosto * (draftMargen / 100)).toFixed(2)
          );

          return (
            <div
              key={producto.id}
              className={`min-w-0 w-full overflow-hidden rounded-xl border border-zinc-800/80 bg-zinc-900/50 p-4 space-y-3 ${
                isDeleted ? 'opacity-65' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-2.5 min-w-0">
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  {producto.imagenUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={producto.imagenUrl}
                      alt={producto.nombre}
                      className="h-12 w-12 rounded-xl object-cover border border-zinc-800 bg-zinc-950 shrink-0"
                    />
                  ) : (
                    <div className="h-12 w-12 rounded-xl bg-zinc-950 border border-zinc-800 flex items-center justify-center text-zinc-600 shrink-0">
                      <Package className="h-5 w-5" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <button
                      type="button"
                      onClick={() => copySku(producto.codigoInterno)}
                      className="block max-w-full truncate font-mono text-[11px] font-medium text-blue-400 hover:underline cursor-pointer"
                      title="Copiar SKU"
                    >
                      {producto.codigoInterno}
                    </button>
                    <button
                      type="button"
                      onClick={() => onView(producto)}
                      className="block w-full text-left font-semibold text-zinc-100 truncate hover:text-blue-300"
                    >
                      {producto.nombre}
                    </button>
                    <p className="text-xs text-zinc-500 truncate">
                      {producto.marca?.nombre || 'Sin marca'} · {producto.categoria?.nombre || 'Sin categoría'} · Stock: {producto.stock ?? 1}
                    </p>
                  </div>
                </div>

                {isDeleted ? (
                  <StatusBadge variant="deleted" dot />
                ) : (
                  <button
                    type="button"
                    onClick={() => handleToggleActivo(producto)}
                    title="Tocar para activar/desactivar"
                    className="shrink-0 cursor-pointer active:scale-95 transition-transform"
                  >
                    {producto.activo ? (
                      <StatusBadge variant="active" dot />
                    ) : (
                      <StatusBadge variant="inactive" dot />
                    )}
                  </button>
                )}
              </div>

              {isQuickEditing ? (
                <div className="rounded-xl border border-blue-500/30 bg-zinc-950/80 p-3 space-y-2.5">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="text-[10px] text-zinc-500 block mb-1">Costo</span>
                      <Input
                        type="number"
                        min={0}
                        step="0.01"
                        value={draftCosto}
                        onChange={(e) => setDraftCosto(Math.max(0, Number(e.target.value) || 0))}
                        className="h-9 bg-zinc-900 border-zinc-800 font-mono text-sm text-zinc-100"
                      />
                    </div>
                    <div>
                      <span className="text-[10px] text-zinc-500 block mb-1">Margen (%)</span>
                      <Input
                        type="number"
                        min={0}
                        step="0.5"
                        value={draftMargen}
                        onChange={(e) => setDraftMargen(Math.max(0, Number(e.target.value) || 0))}
                        className="h-9 bg-zinc-900 border-zinc-800 font-mono text-sm text-zinc-100"
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <span className="font-mono text-sm font-bold text-emerald-400">
                      Venta: {formatCurrency(previewVenta)}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => setEditingPriceId(null)}
                        className="h-8 px-2.5 text-zinc-400"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        disabled={savingQuick}
                        onClick={() => saveQuickPrice(producto.id)}
                        className="h-8 px-3 bg-emerald-600 hover:bg-emerald-500 text-white text-xs"
                      >
                        <Check className="h-3.5 w-3.5 mr-1" />
                        Guardar
                      </Button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800/70 pt-2.5 text-xs">
                  <span className="text-zinc-500 min-w-0 truncate">
                    Costo: {formatCurrency(producto.precioCompra)} (+{producto.margenPorcentaje}%)
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="font-mono text-sm font-semibold text-emerald-400 tabular-nums">
                      {formatCurrency(producto.precioVenta)}
                    </span>
                    {!isDeleted && onQuickUpdate && (
                      <button
                        type="button"
                        onClick={() => openQuickPrice(producto)}
                        className="h-7 w-7 inline-flex items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950/70 text-zinc-400 hover:text-blue-400"
                        title="Edición rápida de precio"
                      >
                        <Pencil className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap justify-end border-t border-zinc-800/70 pt-2">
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
                const isQuickEditing = editingPriceId === producto.id;
                const previewVenta = Number(
                  (draftCosto + draftCosto * (draftMargen / 100)).toFixed(2)
                );

                return (
                  <TableRow
                    key={producto.id}
                    className={`border-b border-zinc-800/60 hover:bg-zinc-800/20 transition-colors ${
                      isDeleted ? 'bg-red-950/10 opacity-65' : ''
                    }`}
                  >
                    <TableCell className="px-4 py-3.5 font-mono text-xs font-medium text-blue-400">
                      <button
                        type="button"
                        onClick={() => copySku(producto.codigoInterno)}
                        className="hover:underline cursor-pointer"
                        title="Clic para copiar SKU"
                      >
                        {producto.codigoInterno}
                      </button>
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
                          <button
                            type="button"
                            onClick={() => onView(producto)}
                            className="font-medium text-zinc-100 truncate max-w-[260px] hover:text-blue-400 text-left cursor-pointer"
                          >
                            {producto.nombre}
                          </button>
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
                      <p>{producto.proveedor?.nombre || 'N/A'}</p>
                      <span className="inline-block mt-0.5 rounded bg-zinc-800/80 px-1.5 py-0.5 font-mono text-[10px] text-zinc-300">
                        Stock: {producto.stock ?? 1}
                      </span>
                    </TableCell>
                    <TableCell className="px-4 py-3.5 text-right tabular-nums">
                      {isQuickEditing ? (
                        <div className="inline-flex items-center gap-1.5 bg-zinc-950 border border-blue-500/40 rounded-lg p-1.5">
                          <Input
                            type="number"
                            min={0}
                            step="0.01"
                            value={draftCosto}
                            onChange={(e) => setDraftCosto(Math.max(0, Number(e.target.value) || 0))}
                            className="h-7 w-24 bg-zinc-900 border-zinc-800 text-right font-mono text-xs text-zinc-100"
                            title="Costo de compra"
                          />
                          <Input
                            type="number"
                            min={0}
                            step="0.5"
                            value={draftMargen}
                            onChange={(e) => setDraftMargen(Math.max(0, Number(e.target.value) || 0))}
                            className="h-7 w-16 bg-zinc-900 border-zinc-800 text-right font-mono text-xs text-zinc-100"
                            title="Margen %"
                          />
                          <span className="text-[11px] font-mono text-emerald-400 px-1">
                            {formatCurrency(previewVenta)}
                          </span>
                          <button
                            type="button"
                            disabled={savingQuick}
                            onClick={() => saveQuickPrice(producto.id)}
                            className="h-7 w-7 inline-flex items-center justify-center rounded bg-emerald-600 text-white hover:bg-emerald-500 cursor-pointer"
                            title="Guardar precio"
                          >
                            <Check className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingPriceId(null)}
                            className="h-7 w-7 inline-flex items-center justify-center rounded text-zinc-400 hover:bg-zinc-800 cursor-pointer"
                            title="Cancelar"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-2">
                          <div>
                            <p className="font-mono font-semibold text-emerald-400 text-sm">
                              {formatCurrency(producto.precioVenta)}
                            </p>
                            <p className="text-[11px] text-zinc-500">
                              Costo: {formatCurrency(producto.precioCompra)} (+{producto.margenPorcentaje}%)
                            </p>
                          </div>
                          {!isDeleted && onQuickUpdate && (
                            <button
                              type="button"
                              onClick={() => openQuickPrice(producto)}
                              className="h-7 w-7 inline-flex items-center justify-center rounded-md text-zinc-500 hover:text-blue-400 hover:bg-zinc-800 cursor-pointer"
                              title="Editar costo y margen rápido"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="px-4 py-3.5 text-center">
                      {isDeleted ? (
                        <StatusBadge variant="deleted" dot />
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleToggleActivo(producto)}
                          title="Clic para activar/desactivar"
                          className="cursor-pointer hover:opacity-80 transition-opacity"
                        >
                          {producto.activo ? (
                            <StatusBadge variant="active" dot />
                          ) : (
                            <StatusBadge variant="inactive" dot />
                          )}
                        </button>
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
