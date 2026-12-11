'use client';

import React, { useState } from 'react';
import { Truck, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Proveedor, CreateProveedorInput } from '@/services/proveedores.service';
import { useProveedores } from './hooks/useProveedores';
import { ProveedorTable } from './components/ProveedorTable';
import { ProveedorFormModal } from './components/ProveedorFormModal';
import { ProveedorDetailsModal } from './components/ProveedorDetailsModal';
import { DeleteConfirmModal } from '@/components/DeleteConfirmModal';
import { FilterToolbar, PageHeader } from '@/components/shared';

export default function ProveedoresPage() {
  const {
    proveedores,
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
  } = useProveedores();

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [selectedProveedor, setSelectedProveedor] = useState<Proveedor | null>(null);
  const [formMode, setFormMode] = useState<'create' | 'edit'>('create');

  const handleOpenCreate = () => {
    setFormMode('create');
    setSelectedProveedor(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (proveedor: Proveedor) => {
    setFormMode('edit');
    setSelectedProveedor(proveedor);
    setIsFormOpen(true);
  };

  const handleFormSubmit = async (payload: CreateProveedorInput) => {
    if (formMode === 'create') {
      return handleCreate(payload);
    }
    return handleUpdate(selectedProveedor!.id, payload);
  };

  const handleDeleteConfirm = async () => {
    if (!selectedProveedor) return false;
    return handleDelete(selectedProveedor.id);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Truck}
        title="Proveedores"
        description="Directorio de distribuidores y socios comerciales de equipos de seguridad."
        actions={
          <Button
            onClick={handleOpenCreate}
            className="h-9 bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium gap-1.5 cursor-pointer"
          >
            <UserPlus className="h-4 w-4" />
            Nuevo Proveedor
          </Button>
        }
      />

      <FilterToolbar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Buscar por nombre, contacto, teléfono o correo..."
        includeDeleted={includeDeleted}
        onIncludeDeletedChange={setIncludeDeleted}
        onRefresh={refresh}
        hasActiveFilters={Boolean(search || includeDeleted)}
        onClearFilters={() => {
          setSearch('');
          setIncludeDeleted(false);
        }}
      />

      <ProveedorTable
        proveedores={proveedores}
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
          setSelectedProveedor(p);
          setIsDetailsOpen(true);
        }}
        onEdit={handleOpenEdit}
        onDelete={(p) => {
          setSelectedProveedor(p);
          setIsDeleteOpen(true);
        }}
        onRestore={(prov) => handleRestore(prov.id)}
      />

      <ProveedorFormModal
        open={isFormOpen}
        onOpenChange={setIsFormOpen}
        proveedor={selectedProveedor}
        mode={formMode}
        onSubmit={handleFormSubmit}
      />

      <ProveedorDetailsModal
        open={isDetailsOpen}
        onOpenChange={setIsDetailsOpen}
        proveedor={selectedProveedor}
      />

      <DeleteConfirmModal
        open={isDeleteOpen}
        onOpenChange={setIsDeleteOpen}
        title="¿Confirmas la desactivación?"
        description="El proveedor será desactivado lógicamente. Sus productos asociados permanecerán intactos."
        itemName={selectedProveedor?.nombre}
        itemLabel="Proveedor a desactivar"
        onConfirm={handleDeleteConfirm}
      />
    </div>
  );
}
