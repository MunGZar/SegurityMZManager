'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Package, Plus, SlidersHorizontal } from 'lucide-react';
import { useProductos } from './hooks/useProductos';
import { ProductoTable } from './components/ProductoTable';
import { ProductoFormModal } from './components/ProductoFormModal';
import { ProductoDetailsModal } from './components/ProductoDetailsModal';
import { DeleteConfirmModal } from '@/components/DeleteConfirmModal';
import { Button } from '@/components/ui/button';
import { Producto } from '@/services/productos.service';
import { ProductoFormValues } from './schemas';
import { FilterToolbar, PageHeader, SearchableSelect } from '@/components/shared';

export default function ProductosPage() {
  const {
    productos,
    total,
    loading,
    search,
    setSearch,
    selectedMarcaId,
    setSelectedMarcaId,
    selectedCategoriaId,
    setSelectedCategoriaId,
    selectedProveedorId,
    setSelectedProveedorId,
    marcas,
    categorias,
    proveedores,
    page,
    setPage,
    limit,
    setLimit,
    sortBy,
    setSortBy,
    sortOrder,
    setSortOrder,
    includeDeleted,
    setIncludeDeleted,
    toggleSort,
    handleCreate,
    handleUpdate,
    handleDelete,
    handleRestore,
    refresh,
  } = useProductos();

  const [formOpen, setFormOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [selectedProducto, setSelectedProducto] = useState<Producto | null>(null);
  const [duplicateSource, setDuplicateSource] = useState<Producto | null>(null);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [returnTo, setReturnTo] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const param = new URLSearchParams(window.location.search).get('returnTo');
    if (param && param.startsWith('/cotizaciones/')) {
      setReturnTo(param);
    }
  }, []);

  const activeAdvancedCount = [selectedMarcaId, selectedProveedorId].filter(Boolean).length;

  const sortValue = `${sortBy}:${sortOrder}`;
  const handleSortPresetChange = (value: string) => {
    const [field, order] = value.split(':') as [string, 'asc' | 'desc'];
    setSortBy(field);
    setSortOrder(order);
  };

  const marcaOptions = useMemo(
    () => marcas.map((m) => ({ value: m.id, label: m.nombre })),
    [marcas]
  );
  const categoriaOptions = useMemo(
    () => categorias.map((c) => ({ value: c.id, label: c.nombre })),
    [categorias]
  );
  const proveedorOptions = useMemo(
    () => proveedores.map((p) => ({ value: p.id, label: p.nombre })),
    [proveedores]
  );

  const handleFormSubmit = async (values: ProductoFormValues) => {
    if (selectedProducto) {
      return await handleUpdate(selectedProducto.id, values);
    }
    return await handleCreate(values);
  };

  const confirmDelete = async (): Promise<boolean> => {
    if (selectedProducto) {
      return await handleDelete(selectedProducto.id);
    }
    return false;
  };

  const hasActiveFilters = Boolean(
    search || selectedMarcaId || selectedCategoriaId || selectedProveedorId || includeDeleted
  );

  return (
    <div className="space-y-6 min-w-0 w-full">
      <PageHeader
        icon={Package}
        title="Catálogo de Productos"
        description="Equipos CCTV, DVR/NVR, insumos, márgenes comerciales y fichas técnicas."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {returnTo && (
              <Link
                href={returnTo}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20 transition-colors"
              >
                <ArrowLeft className="h-4 w-4" />
                Volver a la cotización
              </Link>
            )}
            <Button
              onClick={() => {
                setSelectedProducto(null);
                setDuplicateSource(null);
                setFormOpen(true);
              }}
              className="h-10 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold gap-1.5 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Nuevo Producto
            </Button>
          </div>
        }
      />

      {/* Chips rápidos por Categoría */}
      {categorias.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          <button
            type="button"
            onClick={() => setSelectedCategoriaId('')}
            className={`shrink-0 h-8 rounded-full px-3.5 text-xs font-medium transition-all cursor-pointer active:scale-95 ${
              !selectedCategoriaId
                ? 'bg-blue-600 text-white shadow-sm'
                : 'border border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800'
            }`}
          >
            Todas
          </button>
          {categorias.map((cat) => {
            const active = selectedCategoriaId === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategoriaId(active ? '' : cat.id)}
                className={`shrink-0 h-8 rounded-full px-3.5 text-xs font-medium transition-all cursor-pointer active:scale-95 ${
                  active
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'border border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800'
                }`}
              >
                {cat.nombre}
              </button>
            );
          })}
        </div>
      )}

      <FilterToolbar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Buscar por nombre, SKU, modelo o marca..."
        includeDeleted={includeDeleted}
        onIncludeDeletedChange={setIncludeDeleted}
        onRefresh={refresh}
        hasActiveFilters={hasActiveFilters}
        onClearFilters={() => {
          setSearch('');
          setSelectedMarcaId('');
          setSelectedCategoriaId('');
          setSelectedProveedorId('');
          setIncludeDeleted(false);
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <span className="rounded-lg border border-zinc-800 bg-zinc-950/70 px-2.5 py-1.5 font-mono text-zinc-200 tabular-nums">
              {total} {total === 1 ? 'producto' : 'productos'}
            </span>
            <button
              type="button"
              onClick={() => setShowAdvancedFilters((prev) => !prev)}
              className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors cursor-pointer ${
                showAdvancedFilters || activeAdvancedCount > 0
                  ? 'border-blue-500/40 bg-blue-500/10 text-blue-300'
                  : 'border-zinc-800 bg-zinc-950/70 text-zinc-300 hover:bg-zinc-800'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Marca / Proveedor
              {activeAdvancedCount > 0 && (
                <span className="rounded-full bg-blue-600 px-1.5 py-0.2 text-[10px] text-white">
                  {activeAdvancedCount}
                </span>
              )}
            </button>
          </div>

          <select
            value={sortValue}
            onChange={(e) => handleSortPresetChange(e.target.value)}
            aria-label="Ordenar productos"
            className="h-8 rounded-lg border border-zinc-800 bg-zinc-950/80 px-2.5 text-xs text-zinc-200 focus:border-blue-500 focus:outline-none"
          >
            <option value="nombre:asc">Orden: Nombre A-Z</option>
            <option value="nombre:desc">Orden: Nombre Z-A</option>
            <option value="precioVenta:asc">Precio: Menor a mayor</option>
            <option value="precioVenta:desc">Precio: Mayor a menor</option>
            <option value="codigoInterno:asc">SKU: A-Z</option>
          </select>
        </div>

        {showAdvancedFilters && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            <SearchableSelect
              options={marcaOptions}
              value={selectedMarcaId}
              onChange={setSelectedMarcaId}
              placeholder="Todas las marcas"
              searchPlaceholder="Filtrar marca..."
              allowClear
            />
            <SearchableSelect
              options={categoriaOptions}
              value={selectedCategoriaId}
              onChange={setSelectedCategoriaId}
              placeholder="Todas las categorías"
              searchPlaceholder="Filtrar categoría..."
              allowClear
            />
            <SearchableSelect
              options={proveedorOptions}
              value={selectedProveedorId}
              onChange={setSelectedProveedorId}
              placeholder="Todos los proveedores"
              searchPlaceholder="Filtrar proveedor..."
              allowClear
            />
          </div>
        )}
      </FilterToolbar>

      <ProductoTable
        productos={productos}
        total={total}
        page={page}
        limit={limit}
        sortBy={sortBy}
        sortOrder={sortOrder}
        loading={loading}
        onPageChange={setPage}
        onLimitChange={setLimit}
        onSort={toggleSort}
        onView={(p) => {
          setSelectedProducto(p);
          setDetailsOpen(true);
        }}
        onEdit={(p) => {
          setSelectedProducto(p);
          setDuplicateSource(null);
          setFormOpen(true);
        }}
        onDuplicate={(p) => {
          setSelectedProducto(null);
          setDuplicateSource(p);
          setFormOpen(true);
        }}
        onQuickUpdate={handleUpdate}
        onDelete={(p) => {
          setSelectedProducto(p);
          setDeleteModalOpen(true);
        }}
        onRestore={(producto) => handleRestore(producto.id)}
      />

      <ProductoFormModal
        open={formOpen}
        onOpenChange={setFormOpen}
        onSubmit={handleFormSubmit}
        initialData={selectedProducto}
        duplicateFrom={duplicateSource}
        marcas={marcas}
        categorias={categorias}
        proveedores={proveedores}
      />

      <ProductoDetailsModal
        open={detailsOpen}
        onOpenChange={setDetailsOpen}
        producto={selectedProducto}
      />

      <DeleteConfirmModal
        open={deleteModalOpen}
        onOpenChange={setDeleteModalOpen}
        onConfirm={confirmDelete}
        title="¿Desactivar Producto?"
        description="El producto se desactivará lógicamente y podrá restaurarse activando el filtro de eliminados."
        itemName={selectedProducto?.nombre}
        itemLabel="Producto a desactivar"
      />
    </div>
  );
}
