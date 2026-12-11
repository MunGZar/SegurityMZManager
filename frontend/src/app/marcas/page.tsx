'use client';

import React, { useState } from 'react';
import { Bookmark, Plus } from 'lucide-react';
import { useMarcas } from './hooks/useMarcas';
import { MarcaTable } from './components/MarcaTable';
import { MarcaFormModal } from './components/MarcaFormModal';
import { MarcaDetailsModal } from './components/MarcaDetailsModal';
import { DeleteConfirmModal } from '@/components/DeleteConfirmModal';
import { Button } from '@/components/ui/button';
import { Marca } from '@/services/marcas.service';
import { MarcaFormValues } from './schemas';
import { FilterToolbar, PageHeader } from '@/components/shared';

export default function MarcasPage() {
  const {
    marcas,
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
  } = useMarcas();

  const [formOpen, setFormOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [selectedMarca, setSelectedMarca] = useState<Marca | null>(null);

  const handleFormSubmit = async (values: MarcaFormValues) => {
    if (selectedMarca) {
      return await handleUpdate(selectedMarca.id, values);
    }
    return await handleCreate(values);
  };

  const confirmDelete = async (): Promise<boolean> => {
    if (selectedMarca) {
      return await handleDelete(selectedMarca.id);
    }
    return false;
  };

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Bookmark}
        title="Marcas"
        description="Fabricantes y marcas oficiales del catálogo de seguridad."
        actions={
          <Button
            onClick={() => {
              setSelectedMarca(null);
              setFormOpen(true);
            }}
            className="h-9 bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium gap-1.5 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Nueva Marca
          </Button>
        }
      />

      <FilterToolbar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Buscar marcas por nombre o descripción..."
        includeDeleted={includeDeleted}
        onIncludeDeletedChange={setIncludeDeleted}
        onRefresh={refresh}
        hasActiveFilters={Boolean(search || includeDeleted)}
        onClearFilters={() => {
          setSearch('');
          setIncludeDeleted(false);
        }}
      />

      <MarcaTable
        marcas={marcas}
        total={total}
        page={page}
        limit={limit}
        sortBy={sortBy}
        sortOrder={sortOrder}
        loading={loading}
        onPageChange={setPage}
        onLimitChange={setLimit}
        onSort={toggleSort}
        onView={(m) => {
          setSelectedMarca(m);
          setDetailsOpen(true);
        }}
        onEdit={(m) => {
          setSelectedMarca(m);
          setFormOpen(true);
        }}
        onDelete={(m) => {
          setSelectedMarca(m);
          setDeleteModalOpen(true);
        }}
        onRestore={(marca) => handleRestore(marca.id)}
      />

      <MarcaFormModal
        open={formOpen}
        onOpenChange={setFormOpen}
        onSubmit={handleFormSubmit}
        initialData={selectedMarca}
      />

      <MarcaDetailsModal
        open={detailsOpen}
        onOpenChange={setDetailsOpen}
        marca={selectedMarca}
      />

      <DeleteConfirmModal
        open={deleteModalOpen}
        onOpenChange={setDeleteModalOpen}
        onConfirm={confirmDelete}
        title="¿Desactivar Marca?"
        description="La marca se desactivará lógicamente y podrá restaurarse activando el filtro de eliminados."
        itemName={selectedMarca?.nombre}
        itemLabel="Marca a desactivar"
      />
    </div>
  );
}
