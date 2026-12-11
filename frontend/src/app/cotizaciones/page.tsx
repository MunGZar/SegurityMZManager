'use client';

import React, { Suspense, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { FileText, Plus } from 'lucide-react';
import { useCotizaciones } from './hooks/useCotizaciones';
import { CotizacionTable } from './components/CotizacionTable';
import { CotizacionDetailsModal } from './components/CotizacionDetailsModal';
import { ChangeEstadoModal } from './components/ChangeEstadoModal';
import { DeleteConfirmModal } from '@/components/DeleteConfirmModal';
import { Cotizacion, CotizacionEstado } from '@/services/cotizaciones.service';
import {
  FilterToolbar,
  PageHeader,
  SearchableSelect,
  TableLoadingState,
} from '@/components/shared';

function CotizacionesContent() {
  const searchParams = useSearchParams();
  const initialEstado = (searchParams.get('estado') as CotizacionEstado | null) || '';

  const {
    cotizaciones,
    total,
    loading,
    search,
    setSearch,
    selectedClienteId,
    setSelectedClienteId,
    selectedEstado,
    setSelectedEstado,
    includeDeleted,
    setIncludeDeleted,
    page,
    setPage,
    limit,
    setLimit,
    sortBy,
    sortOrder,
    toggleSort,
    clientes,
    handleChangeEstado,
    handleDuplicate,
    handleDelete,
    handleRestore,
    refresh,
  } = useCotizaciones(initialEstado);

  const [detailsOpen, setDetailsOpen] = useState(false);
  const [estadoModalOpen, setEstadoModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [selectedCotizacion, setSelectedCotizacion] = useState<Cotizacion | null>(null);

  const clienteOptions = useMemo(
    () =>
      clientes.map((c) => ({
        value: c.id,
        label: c.nombre,
        sublabel: c.identificacion || undefined,
      })),
    [clientes]
  );

  const hasActiveFilters = Boolean(search || selectedClienteId || selectedEstado || includeDeleted);

  const clearFilters = () => {
    setSearch('');
    setSelectedClienteId('');
    setSelectedEstado('');
    setIncludeDeleted(false);
  };

  const confirmDelete = async (): Promise<boolean> => {
    if (selectedCotizacion) {
      return await handleDelete(selectedCotizacion.id);
    }
    return false;
  };

  return (
    <div className="space-y-6">
      <PageHeader
        icon={FileText}
        title="Cotizaciones"
        description="Crea, filtra y comparte propuestas comerciales en segundos."
        actions={
          <Link
            href="/cotizaciones/nueva"
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 text-xs font-semibold text-white shadow-sm hover:bg-blue-500 active:scale-[0.98] transition-all"
          >
            <Plus className="h-4 w-4" />
            Nueva Cotización
          </Link>
        }
      />

      {/* Chips rápidos de estado (1 toque en móvil y desktop) */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        {[
          { value: '' as const, label: 'Todas' },
          { value: 'BORRADOR' as const, label: 'Borradores' },
          { value: 'ENVIADA' as const, label: 'Enviadas' },
          { value: 'APROBADA' as const, label: 'Aprobadas' },
          { value: 'RECHAZADA' as const, label: 'Rechazadas' },
          { value: 'VENCIDA' as const, label: 'Vencidas' },
        ].map((chip) => {
          const active = selectedEstado === chip.value;
          return (
            <button
              key={chip.label}
              type="button"
              onClick={() => setSelectedEstado(chip.value)}
              className={`shrink-0 h-8 rounded-full px-3.5 text-xs font-medium transition-all cursor-pointer active:scale-95 ${
                active
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'border border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800'
              }`}
            >
              {chip.label}
            </button>
          );
        })}
      </div>

      <FilterToolbar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Buscar por folio, cliente o RUT/ID..."
        includeDeleted={includeDeleted}
        onIncludeDeletedChange={setIncludeDeleted}
        deletedLabel="Mostrar eliminadas"
        onRefresh={refresh}
        hasActiveFilters={hasActiveFilters}
        onClearFilters={clearFilters}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
            onChange={(e) => setSelectedEstado(e.target.value as CotizacionEstado | '')}
            className="h-9 w-full rounded-lg border border-zinc-800 bg-zinc-950/80 px-3 text-sm text-zinc-200 focus:border-blue-500 focus:outline-none"
          >
            <option value="">Todos los estados</option>
            <option value="BORRADOR">Borrador</option>
            <option value="ENVIADA">Enviada</option>
            <option value="APROBADA">Aprobada</option>
            <option value="RECHAZADA">Rechazada</option>
            <option value="VENCIDA">Vencida</option>
          </select>
        </div>
      </FilterToolbar>

      <CotizacionTable
        cotizaciones={cotizaciones}
        total={total}
        page={page}
        limit={limit}
        sortBy={sortBy}
        sortOrder={sortOrder}
        loading={loading}
        onPageChange={setPage}
        onLimitChange={setLimit}
        onSort={toggleSort}
        onView={(cot) => {
          setSelectedCotizacion(cot);
          setDetailsOpen(true);
        }}
        onChangeEstado={(cot) => {
          setSelectedCotizacion(cot);
          setEstadoModalOpen(true);
        }}
        onDuplicate={(cot) => handleDuplicate(cot.id)}
        onDelete={(cot) => {
          setSelectedCotizacion(cot);
          setDeleteModalOpen(true);
        }}
        onRestore={(cot) => handleRestore(cot.id)}
      />

      <CotizacionDetailsModal
        open={detailsOpen}
        onOpenChange={setDetailsOpen}
        cotizacion={selectedCotizacion}
      />

      <ChangeEstadoModal
        open={estadoModalOpen}
        onOpenChange={setEstadoModalOpen}
        cotizacion={selectedCotizacion}
        onConfirm={handleChangeEstado}
      />

      <DeleteConfirmModal
        open={deleteModalOpen}
        onOpenChange={setDeleteModalOpen}
        onConfirm={confirmDelete}
        title="¿Desactivar Cotización?"
        description="La cotización se moverá a eliminadas (Soft Delete). Podrás restaurarla activando el filtro correspondiente."
        itemName={selectedCotizacion?.folio}
        itemLabel="Folio a desactivar"
      />
    </div>
  );
}

export default function CotizacionesPage() {
  return (
    <Suspense fallback={<TableLoadingState message="Cargando módulo de cotizaciones..." />}>
      <CotizacionesContent />
    </Suspense>
  );
}
