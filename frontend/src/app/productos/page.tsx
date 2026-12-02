'use client';

import React, { useMemo, useState } from 'react';
import { Package, Plus } from 'lucide-react';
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
    sortOrder,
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
    <div className="space-y-6">
      <PageHeader
        icon={Package}
        title="Catálogo de Productos"
        description="Equipos CCTV, DVR/NVR, insumos, márgenes comerciales y fichas técnicas."
        actions={
          <Button
            onClick={() => {
              setSelectedProducto(null);
              setFormOpen(true);
            }}
            className="h-9 bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium gap-1.5 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Nuevo Producto
          </Button>
        }
      />

      <FilterToolbar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Buscar por nombre, SKU o modelo..."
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
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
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
          setFormOpen(true);
        }}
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
