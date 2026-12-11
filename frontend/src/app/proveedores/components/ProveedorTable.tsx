import React from 'react';
import { Eye, Edit, Trash2, RotateCcw, Truck } from 'lucide-react';
import { Proveedor } from '@/services/proveedores.service';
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

interface ProveedorTableProps {
  proveedores: Proveedor[];
  total: number;
  page: number;
  limit: number;
  sortBy: string;
  sortOrder: 'asc' | 'desc';
  loading: boolean;
  onPageChange: (page: number) => void;
  onLimitChange: (limit: number) => void;
  onSort: (field: string) => void;
  onView: (proveedor: Proveedor) => void;
  onEdit: (proveedor: Proveedor) => void;
  onDelete: (proveedor: Proveedor) => void;
  onRestore?: (proveedor: Proveedor) => void;
}

export function ProveedorTable({
  proveedores,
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
}: ProveedorTableProps) {
  const getStatusBadge = (activo: boolean, deletedAt?: string | null) => {
    if (deletedAt) return <StatusBadge variant="deleted" dot />;
    return activo ? <StatusBadge variant="active" label="Activo" dot /> : <StatusBadge variant="inactive" label="Inactivo" dot />;
  };

  if (loading) return <TableLoadingState message="Cargando proveedores..." />;

  if (proveedores.length === 0) {
    return (
      <TableEmptyState
        icon={Truck}
        title="No se encontraron proveedores"
        description="Prueba con otra búsqueda o agrega un nuevo proveedor."
      />
    );
  }

  const renderActions = (proveedor: Proveedor) => (
    <div className="flex justify-end gap-1">
      <Button
        size="icon"
        variant="ghost"
        onClick={() => onView(proveedor)}
        className="h-8 w-8 text-zinc-400 hover:text-blue-400 hover:bg-blue-500/10 cursor-pointer"
        title="Ver ficha"
      >
        <Eye className="h-4 w-4" />
      </Button>
      {!proveedor.deletedAt ? (
        <>
          <Button
            size="icon"
            variant="ghost"
            onClick={() => onEdit(proveedor)}
            className="h-8 w-8 text-zinc-400 hover:text-amber-400 hover:bg-amber-500/10 cursor-pointer"
            title="Editar"
          >
            <Edit className="h-4 w-4" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            onClick={() => onDelete(proveedor)}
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
            onClick={() => onRestore(proveedor)}
            className="h-8 w-8 text-zinc-400 hover:text-emerald-400 hover:bg-emerald-500/10 cursor-pointer"
            title="Restaurar proveedor"
          >
            <RotateCcw className="h-4 w-4" />
          </Button>
        )
      )}
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:hidden">
        {proveedores.map((proveedor) => (
          <div
            key={proveedor.id}
            className={`rounded-xl border border-zinc-800/80 bg-zinc-900/50 p-4 space-y-2.5 ${
              proveedor.deletedAt ? 'opacity-65' : ''
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-semibold text-zinc-100 truncate">{proveedor.nombre}</p>
                {proveedor.ciudad && <p className="text-xs text-zinc-500">{proveedor.ciudad}</p>}
              </div>
              {getStatusBadge(proveedor.activo, proveedor.deletedAt)}
            </div>
            <div className="text-xs text-zinc-400 space-y-0.5">
              {proveedor.contacto && <p>Contacto: {proveedor.contacto}</p>}
              {(proveedor.whatsapp || proveedor.telefono) && (
                <p>Tel/WA: {proveedor.whatsapp || proveedor.telefono}</p>
              )}
            </div>
            <div className="flex justify-end border-t border-zinc-800/70 pt-2">
              {renderActions(proveedor)}
            </div>
          </div>
        ))}
      </div>

      <div className="hidden md:block overflow-x-auto rounded-xl border border-zinc-800/80 bg-zinc-900/40">
        <Table>
          <TableHeader className="bg-zinc-950/60 border-b border-zinc-800">
            <TableRow className="border-b border-zinc-800 hover:bg-transparent">
              <TableSortHeader field="nombre" sortBy={sortBy} sortOrder={sortOrder} onSort={onSort}>
                Proveedor
              </TableSortHeader>
              <TableHead className="text-zinc-400 font-semibold h-10 px-4">Contacto</TableHead>
              <TableHead className="text-zinc-400 font-semibold h-10 px-4">Teléfono / WhatsApp</TableHead>
              <TableHead className="text-zinc-400 font-semibold h-10 px-4">Correo</TableHead>
              <TableSortHeader field="activo" sortBy={sortBy} sortOrder={sortOrder} onSort={onSort}>
                Estado
              </TableSortHeader>
              <TableHead className="text-zinc-400 font-semibold h-10 px-4 text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {proveedores.map((proveedor) => (
              <TableRow
                key={proveedor.id}
                className={`border-b border-zinc-800/60 hover:bg-zinc-800/20 transition-colors ${
                  proveedor.deletedAt ? 'opacity-65' : ''
                }`}
              >
                <TableCell className="px-4 py-3.5 font-medium text-zinc-100">
                  <p className="font-medium text-zinc-100">{proveedor.nombre}</p>
                  {proveedor.ciudad && <p className="text-xs text-zinc-500">{proveedor.ciudad}</p>}
                </TableCell>
                <TableCell className="px-4 py-3.5 text-zinc-300">{proveedor.contacto || '—'}</TableCell>
                <TableCell className="px-4 py-3.5 text-zinc-300">
                  <div className="space-y-0.5 text-xs">
                    {proveedor.telefono && <p>{proveedor.telefono}</p>}
                    {proveedor.whatsapp && (
                      <p className="text-emerald-400 font-mono">WA: {proveedor.whatsapp}</p>
                    )}
                    {!proveedor.telefono && !proveedor.whatsapp && <span className="text-zinc-500">—</span>}
                  </div>
                </TableCell>
                <TableCell className="px-4 py-3.5 text-zinc-300 truncate max-w-[180px]">
                  {proveedor.correo || '—'}
                </TableCell>
                <TableCell className="px-4 py-3.5">
                  {getStatusBadge(proveedor.activo, proveedor.deletedAt)}
                </TableCell>
                <TableCell className="px-4 py-3.5 text-right">{renderActions(proveedor)}</TableCell>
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
