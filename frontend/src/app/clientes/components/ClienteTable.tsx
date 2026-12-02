import React from 'react';
import { Eye, Edit, Trash2, RotateCcw, Users } from 'lucide-react';
import { Cliente, ClienteStatus } from '@/services/clientes.service';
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
  TablePagination,
  TableSortHeader,
  TableLoadingState,
  TableEmptyState,
  StatusBadge,
} from '@/components/shared';

interface ClienteTableProps {
  clientes: Cliente[];
  total: number;
  page: number;
  limit: number;
  sortBy: string;
  sortOrder: 'asc' | 'desc';
  loading: boolean;
  onPageChange: (page: number) => void;
  onLimitChange: (limit: number) => void;
  onSort: (field: string) => void;
  onView: (cliente: Cliente) => void;
  onEdit: (cliente: Cliente) => void;
  onDelete: (cliente: Cliente) => void;
  onRestore?: (cliente: Cliente) => void;
}

export function ClienteTable({
  clientes,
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
}: ClienteTableProps) {
  const getStatusBadge = (status: ClienteStatus, deletedAt?: string | null) => {
    if (deletedAt) return <StatusBadge variant="deleted" dot />;
    switch (status) {
      case 'PROSPECTO':
        return <StatusBadge variant="prospect" label="Prospecto" dot />;
      case 'ACTIVO':
        return <StatusBadge variant="active" label="Activo" dot />;
      case 'INACTIVO':
        return <StatusBadge variant="inactive" label="Inactivo" dot />;
      default:
        return null;
    }
  };

  if (loading) return <TableLoadingState message="Cargando clientes..." />;

  if (clientes.length === 0) {
    return (
      <TableEmptyState
        icon={Users}
        title="No se encontraron clientes"
        description="Prueba con otra búsqueda o registra un nuevo cliente."
      />
    );
  }

  const renderActions = (cliente: Cliente) => (
    <div className="flex justify-end gap-1">
      <Button
        size="icon"
        variant="ghost"
        onClick={() => onView(cliente)}
        className="h-8 w-8 text-zinc-400 hover:text-blue-400 hover:bg-blue-500/10 cursor-pointer"
        title="Ver ficha"
      >
        <Eye className="h-4 w-4" />
      </Button>
      {!cliente.deletedAt ? (
        <>
          <Button
            size="icon"
            variant="ghost"
            onClick={() => onEdit(cliente)}
            className="h-8 w-8 text-zinc-400 hover:text-amber-400 hover:bg-amber-500/10 cursor-pointer"
            title="Editar"
          >
            <Edit className="h-4 w-4" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            onClick={() => onDelete(cliente)}
            className="h-8 w-8 text-zinc-400 hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
            title="Desactivar"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </>
      ) : (
        onRestore && (
          <Button
            size="icon"
            variant="ghost"
            onClick={() => onRestore(cliente)}
            className="h-8 w-8 text-zinc-400 hover:text-emerald-400 hover:bg-emerald-500/10 cursor-pointer"
            title="Restaurar cliente"
          >
            <RotateCcw className="h-4 w-4" />
          </Button>
        )
      )}
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Mobile Cards */}
      <div className="grid gap-3 md:hidden">
        {clientes.map((cliente) => (
          <div
            key={cliente.id}
            className={`rounded-xl border border-zinc-800/80 bg-zinc-900/50 p-4 space-y-2.5 ${
              cliente.deletedAt ? 'opacity-65' : ''
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-semibold text-zinc-100 truncate">{cliente.nombre}</p>
                <p className="text-xs font-mono text-zinc-500">
                  {cliente.identificacion || 'Sin ID'}
                </p>
              </div>
              {getStatusBadge(cliente.status, cliente.deletedAt)}
            </div>
            <div className="text-xs text-zinc-400 space-y-0.5">
              {cliente.telefono && <p>Tel: {cliente.telefono}</p>}
              {cliente.email && <p className="truncate">{cliente.email}</p>}
            </div>
            <div className="flex justify-end border-t border-zinc-800/70 pt-2">
              {renderActions(cliente)}
            </div>
          </div>
        ))}
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block overflow-x-auto rounded-xl border border-zinc-800/80 bg-zinc-900/40">
        <Table>
          <TableHeader className="bg-zinc-950/60 border-b border-zinc-800">
            <TableRow className="border-b border-zinc-800 hover:bg-transparent">
              <TableSortHeader field="nombre" sortBy={sortBy} sortOrder={sortOrder} onSort={onSort}>
                Nombre
              </TableSortHeader>
              <TableSortHeader field="identificacion" sortBy={sortBy} sortOrder={sortOrder} onSort={onSort}>
                Identificación
              </TableSortHeader>
              <TableHead className="text-zinc-400 font-semibold h-10 px-4">Teléfono</TableHead>
              <TableHead className="text-zinc-400 font-semibold h-10 px-4">Correo</TableHead>
              <TableSortHeader field="status" sortBy={sortBy} sortOrder={sortOrder} onSort={onSort}>
                Estado
              </TableSortHeader>
              <TableHead className="text-zinc-400 font-semibold h-10 px-4 text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {clientes.map((cliente) => (
              <TableRow
                key={cliente.id}
                className={`border-b border-zinc-800/60 hover:bg-zinc-800/20 transition-colors ${
                  cliente.deletedAt ? 'opacity-65' : ''
                }`}
              >
                <TableCell className="px-4 py-3.5 font-medium text-zinc-100">
                  {cliente.nombre}
                </TableCell>
                <TableCell className="px-4 py-3.5 text-xs font-mono text-zinc-300">
                  {cliente.identificacion || '—'}
                </TableCell>
                <TableCell className="px-4 py-3.5 text-zinc-300">{cliente.telefono || '—'}</TableCell>
                <TableCell className="px-4 py-3.5 text-zinc-300 truncate max-w-[200px]">
                  {cliente.email || '—'}
                </TableCell>
                <TableCell className="px-4 py-3.5">
                  {getStatusBadge(cliente.status, cliente.deletedAt)}
                </TableCell>
                <TableCell className="px-4 py-3.5 text-right">{renderActions(cliente)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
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
