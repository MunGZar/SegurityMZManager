'use client';

import React, { Suspense, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Wrench, Plus, Calendar as CalendarIcon, Table as TableIcon } from 'lucide-react';
import { useOrdenesTrabajo } from './hooks/useOrdenesTrabajo';
import { OrdenesTable } from './components/OrdenesTable';
import { OrdenesCalendarView } from './components/OrdenesCalendarView';
import { CreateOrdenFromCotizacionModal } from './components/CreateOrdenFromCotizacionModal';
import { OrdenFormModal } from './components/OrdenFormModal';
import { OrdenDetailsModal } from './components/OrdenDetailsModal';
import { EvidenciasGalleryModal } from './components/EvidenciasGalleryModal';
import { ChangeEstadoOrdenModal } from './components/ChangeEstadoOrdenModal';
import { DeleteConfirmModal } from '@/components/DeleteConfirmModal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { OrdenTrabajoEstado, OrdenTrabajoPrioridad } from '@/services/ordenes-trabajo.service';
import {
  FilterToolbar,
  PageHeader,
  SearchableSelect,
  TableLoadingState,
} from '@/components/shared';

function OrdenesTrabajoContent() {
  const searchParams = useSearchParams();
  const cotizacionIdParam = searchParams.get('cotizacionId') || undefined;
  const searchParam = searchParams.get('search') || '';

  const [viewMode, setViewMode] = useState<'table' | 'calendar'>('table');

  const {
    ordenes,
    calendarOrdenes,
    total,
    loading,
    search,
    setSearch,
    selectedClienteId,
    setSelectedClienteId,
    selectedEstado,
    setSelectedEstado,
    selectedPrioridad,
    setSelectedPrioridad,
    selectedFecha,
    setSelectedFecha,
    includeDeleted,
    setIncludeDeleted,
    page,
    setPage,
    limit,
    setLimit,
    sortBy,
    sortOrder,
    toggleSort,
    cotizacionesAprobadas,
    clientes,
    handleCreate,
    handleUpdate,
    handleChangeEstado,
    handleAddEvidencia,
    handleDeleteEvidencia,
    handleDelete,
    handleRestore,
    refresh,
  } = useOrdenesTrabajo(searchParam, viewMode);

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(Boolean(cotizacionIdParam));
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [isEvidenciasModalOpen, setIsEvidenciasModalOpen] = useState(false);
  const [isChangeEstadoModalOpen, setIsChangeEstadoModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedOrdenId, setSelectedOrdenId] = useState<string | null>(null);

  const selectedOrden = useMemo(() => {
    if (!selectedOrdenId) return null;
    return (
      ordenes.find((o) => o.id === selectedOrdenId) ||
      calendarOrdenes.find((o) => o.id === selectedOrdenId) ||
      null
    );
  }, [selectedOrdenId, ordenes, calendarOrdenes]);

  const clienteOptions = useMemo(
    () =>
      clientes.map((c) => ({
        value: c.id,
        label: c.nombre,
        sublabel: c.identificacion || undefined,
      })),
    [clientes]
  );

  const hasActiveFilters = Boolean(
    search || selectedEstado || selectedPrioridad || selectedFecha || selectedClienteId || includeDeleted
  );

  const clearFilters = () => {
    setSearch('');
    setSelectedEstado('');
    setSelectedPrioridad('');
    setSelectedFecha('');
    setSelectedClienteId('');
    setIncludeDeleted(false);
  };

  const confirmDelete = async () => {
    if (selectedOrden) {
      const ok = await handleDelete(selectedOrden.id);
      if (ok) {
        setIsDeleteModalOpen(false);
        setSelectedOrdenId(null);
      }
      return ok;
    }
    return false;
  };

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Wrench}
        title="Órdenes de Trabajo"
        description="Programación operativa de instalaciones, fichas técnicas DVR/NVR y registro de evidencias."
        actions={
          <>
            <div className="flex items-center rounded-lg border border-zinc-800 bg-zinc-900 p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  viewMode === 'table'
                    ? 'bg-blue-600 text-white'
                    : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                <TableIcon className="h-3.5 w-3.5" />
                Tabla
              </button>
              <button
                type="button"
                onClick={() => setViewMode('calendar')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  viewMode === 'calendar'
                    ? 'bg-blue-600 text-white'
                    : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                <CalendarIcon className="h-3.5 w-3.5" />
                Calendario
              </button>
            </div>

            <Button
              onClick={() => setIsCreateModalOpen(true)}
              className="h-9 bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium gap-1.5 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Generar desde Cotización
            </Button>
          </>
        }
      />

      <FilterToolbar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Buscar por folio, cliente o dirección..."
        includeDeleted={includeDeleted}
        onIncludeDeletedChange={setIncludeDeleted}
        deletedLabel="Mostrar eliminadas"
        onRefresh={refresh}
        hasActiveFilters={hasActiveFilters}
        onClearFilters={clearFilters}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <SearchableSelect
            options={clienteOptions}
            value={selectedClienteId}
            onChange={setSelectedClienteId}
            placeholder="Todos los clientes"
            searchPlaceholder="Filtrar por cliente..."
            allowClear
          />

          <select
            value={selectedEstado}
            onChange={(e) => setSelectedEstado(e.target.value as OrdenTrabajoEstado | '')}
            className="h-9 w-full px-3 bg-zinc-950/80 border border-zinc-800 rounded-lg text-sm text-zinc-200 focus:outline-none focus:border-blue-500"
          >
            <option value="">Todos los estados</option>
            <option value="PENDIENTE">Pendiente</option>
            <option value="PROGRAMADA">Programada</option>
            <option value="EN_PROCESO">En Proceso</option>
            <option value="FINALIZADA">Finalizada</option>
            <option value="CANCELADA">Cancelada</option>
          </select>

          <select
            value={selectedPrioridad}
            onChange={(e) => setSelectedPrioridad(e.target.value as OrdenTrabajoPrioridad | '')}
            className="h-9 w-full px-3 bg-zinc-950/80 border border-zinc-800 rounded-lg text-sm text-zinc-200 focus:outline-none focus:border-blue-500"
          >
            <option value="">Toda prioridad</option>
            <option value="BAJA">Baja</option>
            <option value="MEDIA">Media</option>
            <option value="ALTA">Alta</option>
            <option value="URGENTE">Urgente</option>
          </select>

          <Input
            type="date"
            value={selectedFecha}
            onChange={(e) => setSelectedFecha(e.target.value)}
            className="h-9 bg-zinc-950/80 border-zinc-800 text-zinc-200 text-xs font-mono"
          />
        </div>
      </FilterToolbar>

      {viewMode === 'table' ? (
        <OrdenesTable
          ordenes={ordenes}
          total={total}
          page={page}
          limit={limit}
          sortBy={sortBy}
          sortOrder={sortOrder}
          loading={loading}
          onPageChange={setPage}
          onLimitChange={setLimit}
          onSort={toggleSort}
          onView={(ot) => {
            setSelectedOrdenId(ot.id);
            setIsDetailsModalOpen(true);
          }}
          onEdit={(ot) => {
            setSelectedOrdenId(ot.id);
            setIsEditModalOpen(true);
          }}
          onChangeEstado={(ot) => {
            setSelectedOrdenId(ot.id);
            setIsChangeEstadoModalOpen(true);
          }}
          onEvidencias={(ot) => {
            setSelectedOrdenId(ot.id);
            setIsEvidenciasModalOpen(true);
          }}
          onDelete={(ot) => {
            setSelectedOrdenId(ot.id);
            setIsDeleteModalOpen(true);
          }}
          onRestore={(ot) => handleRestore(ot.id)}
        />
      ) : (
        <OrdenesCalendarView
          ordenes={calendarOrdenes}
          onView={(ot) => {
            setSelectedOrdenId(ot.id);
            setIsDetailsModalOpen(true);
          }}
          onChangeEstado={(ot) => {
            setSelectedOrdenId(ot.id);
            setIsChangeEstadoModalOpen(true);
          }}
        />
      )}

      <CreateOrdenFromCotizacionModal
        key={cotizacionIdParam || 'manual'}
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        cotizacionesAprobadas={cotizacionesAprobadas}
        defaultCotizacionId={cotizacionIdParam}
        onSubmit={handleCreate}
      />

      <OrdenFormModal
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setSelectedOrdenId(null);
        }}
        orden={selectedOrden}
        onSubmit={handleUpdate}
      />

      <OrdenDetailsModal
        isOpen={isDetailsModalOpen}
        onClose={() => {
          setIsDetailsModalOpen(false);
          setSelectedOrdenId(null);
        }}
        orden={selectedOrden}
      />

      <EvidenciasGalleryModal
        isOpen={isEvidenciasModalOpen}
        onClose={() => {
          setIsEvidenciasModalOpen(false);
          setSelectedOrdenId(null);
        }}
        orden={selectedOrden}
        onAddEvidencia={handleAddEvidencia}
        onDeleteEvidencia={handleDeleteEvidencia}
      />

      <ChangeEstadoOrdenModal
        isOpen={isChangeEstadoModalOpen}
        onClose={() => {
          setIsChangeEstadoModalOpen(false);
          setSelectedOrdenId(null);
        }}
        orden={selectedOrden}
        onSubmit={handleChangeEstado}
      />

      <DeleteConfirmModal
        open={isDeleteModalOpen}
        onOpenChange={(open) => {
          setIsDeleteModalOpen(open);
          if (!open) setSelectedOrdenId(null);
        }}
        onConfirm={confirmDelete}
        title="Desactivar Orden de Trabajo"
        description={`¿Confirmas desactivar la orden de trabajo ${selectedOrden?.folio}? La cotización asociada permanecerá intacta.`}
      />
    </div>
  );
}

export default function OrdenesTrabajoPage() {
  return (
    <Suspense fallback={<TableLoadingState message="Cargando órdenes de trabajo..." />}>
      <OrdenesTrabajoContent />
    </Suspense>
  );
}
