'use client';

import React, { useState } from 'react';
import { Users, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Cliente, ClienteStatus, CreateClienteInput } from '@/services/clientes.service';
import { useClientes } from './hooks/useClientes';
import { ClienteTable } from './components/ClienteTable';
import { ClienteFormModal } from './components/ClienteFormModal';
import { ClienteDetailsModal } from './components/ClienteDetailsModal';
import { DeleteConfirmModal } from '@/components/DeleteConfirmModal';
import { FilterToolbar, PageHeader } from '@/components/shared';

export default function ClientesPage() {
  const {
    clientes,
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
    statusFilter,
    setStatusFilter,
    includeDeleted,
    setIncludeDeleted,
    toggleSort,
    handleCreate,
    handleUpdate,
    handleDelete,
    handleRestore,
    refresh,
  } = useClientes();

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [selectedCliente, setSelectedCliente] = useState<Cliente | null>(null);
  const [formMode, setFormMode] = useState<'create' | 'edit'>('create');

  const handleOpenCreate = () => {
    setFormMode('create');
    setSelectedCliente(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (cliente: Cliente) => {
    setFormMode('edit');
    setSelectedCliente(cliente);
    setIsFormOpen(true);
  };

  const handleFormSubmit = async (payload: CreateClienteInput) => {
    if (formMode === 'create') {
      return handleCreate(payload);
    }
    return handleUpdate(selectedCliente!.id, payload);
  };

  const handleDeleteConfirm = async () => {
    if (!selectedCliente) return false;
    return handleDelete(selectedCliente.id);
  };

  const hasActiveFilters = Boolean(search || statusFilter || includeDeleted);

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Users}
        title="Clientes"
        description="Cartera de prospectos y clientes activos para cotizaciones e instalaciones."
        actions={
          <Button
            onClick={handleOpenCreate}
            className="h-9 bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium gap-1.5 cursor-pointer"
          >
            <UserPlus className="h-4 w-4" />
            Nuevo Cliente
          </Button>
        }
      />

      <FilterToolbar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Buscar por nombre, identificación, teléfono o correo..."
        includeDeleted={includeDeleted}
        onIncludeDeletedChange={setIncludeDeleted}
        onRefresh={refresh}
        hasActiveFilters={hasActiveFilters}
        onClearFilters={() => {
          setSearch('');
          setStatusFilter(undefined);
          setIncludeDeleted(false);
        }}
      >
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={statusFilter || ''}
            onChange={(e) =>
              setStatusFilter(e.target.value ? (e.target.value as ClienteStatus) : undefined)
            }
            className="h-9 w-full sm:w-56 rounded-lg border border-zinc-800 bg-zinc-950/80 px-3 text-sm text-zinc-200 focus:border-blue-500 focus:outline-none"
          >
            <option value="">Todos los estados</option>
            <option value="PROSPECTO">Prospecto</option>
            <option value="ACTIVO">Cliente Activo</option>
            <option value="INACTIVO">Inactivo</option>
          </select>
        </div>
      </FilterToolbar>

      <ClienteTable
        clientes={clientes}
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
          setSelectedCliente(c);
          setIsDetailsOpen(true);
        }}
        onEdit={handleOpenEdit}
        onDelete={(c) => {
          setSelectedCliente(c);
          setIsDeleteOpen(true);
        }}
        onRestore={(cliente) => handleRestore(cliente.id)}
      />

      <ClienteFormModal
        open={isFormOpen}
        onOpenChange={setIsFormOpen}
        cliente={selectedCliente}
        mode={formMode}
        onSubmit={handleFormSubmit}
      />

      <ClienteDetailsModal
        open={isDetailsOpen}
        onOpenChange={setIsDetailsOpen}
        cliente={selectedCliente}
      />

      <DeleteConfirmModal
        open={isDeleteOpen}
        onOpenChange={setIsDeleteOpen}
        title="¿Confirmas la desactivación?"
        description="El cliente será desactivado lógicamente. Sus cotizaciones y órdenes de trabajo históricas permanecerán intactas."
        itemName={selectedCliente?.nombre}
        itemLabel="Cliente a desactivar"
        onConfirm={handleDeleteConfirm}
      />
    </div>
  );
}
