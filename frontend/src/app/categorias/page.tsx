'use client';

import React, { useState } from 'react';
import { Folder, Plus } from 'lucide-react';
import { useCategorias } from './hooks/useCategorias';
import { CategoriaTable } from './components/CategoriaTable';
import { CategoriaFormModal } from './components/CategoriaFormModal';
import { CategoriaDetailsModal } from './components/CategoriaDetailsModal';
import { DeleteConfirmModal } from '@/components/DeleteConfirmModal';
import { Button } from '@/components/ui/button';
import { Categoria } from '@/services/categorias.service';
import { CategoriaFormValues } from './schemas';
import { FilterToolbar, PageHeader } from '@/components/shared';

export default function CategoriasPage() {
  const {
    categorias,
    total,
    loading,
    search,
    setSearch,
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
  } = useCategorias();

  const [formOpen, setFormOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [selectedCategoria, setSelectedCategoria] = useState<Categoria | null>(null);

  const handleFormSubmit = async (values: CategoriaFormValues) => {
    if (selectedCategoria) {
      return await handleUpdate(selectedCategoria.id, values);
    }
    return await handleCreate(values);
  };

  const confirmDelete = async (): Promise<boolean> => {
    if (selectedCategoria) {
      return await handleDelete(selectedCategoria.id);
    }
    return false;
  };

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Folder}
        title="Categorías"
        description="Clasificación y familias de productos y equipos del catálogo."
        actions={
          <Button
            onClick={() => {
              setSelectedCategoria(null);
              setFormOpen(true);
            }}
            className="h-9 bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium gap-1.5 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Nueva Categoría
          </Button>
        }
      />

      <FilterToolbar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Buscar categorías por nombre o descripción..."
        includeDeleted={includeDeleted}
        onIncludeDeletedChange={setIncludeDeleted}
        onRefresh={refresh}
        hasActiveFilters={Boolean(search || includeDeleted)}
        onClearFilters={() => {
          setSearch('');
          setIncludeDeleted(false);
        }}
      />

      <CategoriaTable
        categorias={categorias}
        total={total}
        page={page}
        limit={limit}
        sortBy={sortBy}
        sortOrder={sortOrder}
        loading={loading}
        onPageChange={setPage}
        onLimitChange={setLimit}
        onSort={toggleSort}
        onView={(c) => {
          setSelectedCategoria(c);
          setDetailsOpen(true);
        }}
        onEdit={(c) => {
          setSelectedCategoria(c);
          setFormOpen(true);
        }}
        onDelete={(c) => {
          setSelectedCategoria(c);
          setDeleteModalOpen(true);
        }}
        onRestore={(categoria) => handleRestore(categoria.id)}
      />

      <CategoriaFormModal
        open={formOpen}
        onOpenChange={setFormOpen}
        onSubmit={handleFormSubmit}
        initialData={selectedCategoria}
      />

      <CategoriaDetailsModal
        open={detailsOpen}
        onOpenChange={setDetailsOpen}
        categoria={selectedCategoria}
      />

      <DeleteConfirmModal
        open={deleteModalOpen}
        onOpenChange={setDeleteModalOpen}
        onConfirm={confirmDelete}
        title="¿Desactivar Categoría?"
        description="La categoría se desactivará lógicamente y podrá restaurarse activando el filtro de eliminados."
        itemName={selectedCategoria?.nombre}
        itemLabel="Categoría a desactivar"
      />
    </div>
  );
}
