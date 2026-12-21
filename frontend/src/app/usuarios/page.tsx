'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Edit2,
  RotateCcw,
  Shield,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  UsuarioItem,
  UsuarioRol,
  usuariosService,
} from '@/services/usuarios.service';
import { useAuth } from '@/context/AuthContext';
import { formatDate, getErrorMessage } from '@/lib/utils';
import {
  FilterToolbar,
  Modal,
  PageHeader,
  StatusBadge,
  TableEmptyState,
  TableLoadingState,
  TablePagination,
} from '@/components/shared';
import { DeleteConfirmModal } from '@/components/DeleteConfirmModal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

export default function UsuariosPage() {
  const { user: currentUser } = useAuth();
  const isAdmin = currentUser?.rol !== 'OPERADOR';

  const [usuarios, setUsuarios] = useState<UsuarioItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [includeDeleted, setIncludeDeleted] = useState(false);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UsuarioItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<UsuarioItem | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rol, setRol] = useState<UsuarioRol>('OPERADOR');
  const [activo, setActivo] = useState(true);

  const loadUsuarios = useCallback(async () => {
    if (!isAdmin) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await usuariosService.getAll({
        search: search.trim() || undefined,
        page,
        limit,
        includeDeleted,
      });
      setUsuarios(res.data);
      setTotal(res.total);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'No se pudieron cargar los usuarios'));
    } finally {
      setLoading(false);
    }
  }, [isAdmin, search, page, limit, includeDeleted]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadUsuarios();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadUsuarios]);

  const openCreate = () => {
    setEditingUser(null);
    setNombre('');
    setEmail('');
    setPassword('');
    setRol('OPERADOR');
    setActivo(true);
    setModalOpen(true);
  };

  const openEdit = (u: UsuarioItem) => {
    setEditingUser(u);
    setNombre(u.nombre);
    setEmail(u.email);
    setPassword('');
    setRol(u.rol);
    setActivo(u.activo);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nombre.trim() || !email.trim()) {
      toast.error('Nombre y correo son obligatorios');
      return;
    }
    if (!editingUser && password.length < 6) {
      toast.error('La contraseña debe tener al menos 6 caracteres');
      return;
    }
    if (editingUser && password && password.length < 6) {
      toast.error('La nueva contraseña debe tener al menos 6 caracteres');
      return;
    }

    setSubmitting(true);
    try {
      if (editingUser) {
        await usuariosService.update(editingUser.id, {
          nombre: nombre.trim(),
          email: email.trim(),
          rol,
          activo,
          ...(password ? { password } : {}),
        });
        toast.success('Usuario actualizado');
      } else {
        await usuariosService.create({
          nombre: nombre.trim(),
          email: email.trim(),
          password,
          rol,
          activo,
        });
        toast.success('Usuario creado correctamente');
      }
      setModalOpen(false);
      void loadUsuarios();
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'No se pudo guardar el usuario'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (): Promise<boolean> => {
    if (!deleteTarget) return false;
    try {
      await usuariosService.delete(deleteTarget.id);
      toast.success('Usuario desactivado');
      void loadUsuarios();
      return true;
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'No se pudo desactivar el usuario'));
      return false;
    }
  };

  const handleRestore = async (id: string) => {
    try {
      await usuariosService.restore(id);
      toast.success('Usuario restaurado');
      void loadUsuarios();
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'No se pudo restaurar el usuario'));
    }
  };

  if (!isAdmin) {
    return (
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-8 text-center text-sm text-zinc-400">
        No tienes permisos de administrador para gestionar usuarios.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Shield}
        title="Administración de Usuarios"
        description="Crea cuentas de acceso, asigna roles (Administrador u Operador) y controla permisos."
        actions={
          <Button
            onClick={openCreate}
            className="h-10 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold gap-1.5 cursor-pointer"
          >
            <UserPlus className="h-4 w-4" />
            Nuevo Usuario
          </Button>
        }
      />

      <FilterToolbar
        search={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        searchPlaceholder="Buscar por nombre o correo..."
        includeDeleted={includeDeleted}
        onIncludeDeletedChange={(val) => {
          setIncludeDeleted(val);
          setPage(1);
        }}
        deletedLabel="Mostrar eliminados"
        onRefresh={loadUsuarios}
        hasActiveFilters={Boolean(search || includeDeleted)}
        onClearFilters={() => {
          setSearch('');
          setIncludeDeleted(false);
          setPage(1);
        }}
      />

      {loading ? (
        <TableLoadingState message="Cargando usuarios..." />
      ) : usuarios.length === 0 ? (
        <TableEmptyState
          icon={Users}
          title="No se encontraron usuarios"
          description="Registra un nuevo usuario para darle acceso al sistema."
        />
      ) : (
        <div className="space-y-4">
          {/* Mobile Cards */}
          <div className="grid gap-3 md:hidden">
            {usuarios.map((u) => {
              const isDeleted = Boolean(u.deletedAt);
              const isSelf = u.id === currentUser?.id;
              return (
                <div
                  key={u.id}
                  className={`rounded-xl border border-zinc-800/80 bg-zinc-900/50 p-4 space-y-2.5 ${
                    isDeleted ? 'opacity-60' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-zinc-100 truncate">
                        {u.nombre} {isSelf && <span className="text-[10px] text-blue-400">(Tú)</span>}
                      </p>
                      <p className="text-xs text-zinc-400 truncate">{u.email}</p>
                    </div>
                    {isDeleted ? (
                      <StatusBadge variant="deleted" dot />
                    ) : u.activo ? (
                      <StatusBadge variant="active" dot />
                    ) : (
                      <StatusBadge variant="inactive" dot />
                    )}
                  </div>

                  <div className="flex items-center justify-between text-xs text-zinc-500 border-t border-zinc-800/70 pt-2">
                    <span className="inline-flex items-center gap-1 rounded bg-zinc-800 px-2 py-0.5 text-[11px] font-medium text-zinc-200">
                      <UserCheck className="h-3 w-3 text-blue-400" />
                      {u.rol}
                    </span>
                    <div className="flex items-center gap-1">
                      {!isDeleted ? (
                        <>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => openEdit(u)}
                            className="h-8 w-8 text-blue-400"
                          >
                            <Edit2 className="h-4 w-4" />
                          </Button>
                          {!isSelf && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setDeleteTarget(u)}
                              className="h-8 w-8 text-red-400"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </>
                      ) : (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleRestore(u.id)}
                          className="h-8 w-8 text-amber-400"
                        >
                          <RotateCcw className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block rounded-xl border border-zinc-800/80 bg-zinc-900/40 overflow-hidden">
            <Table>
              <TableHeader className="bg-zinc-950/60 border-b border-zinc-800">
                <TableRow className="border-b border-zinc-800 hover:bg-transparent">
                  <TableHead className="text-zinc-400 font-semibold h-10 px-4">Usuario</TableHead>
                  <TableHead className="text-zinc-400 font-semibold h-10 px-4">Correo</TableHead>
                  <TableHead className="text-zinc-400 font-semibold h-10 px-4">Rol</TableHead>
                  <TableHead className="text-zinc-400 font-semibold h-10 px-4">Última actividad</TableHead>
                  <TableHead className="text-zinc-400 font-semibold h-10 px-4 text-center">Estado</TableHead>
                  <TableHead className="text-zinc-400 font-semibold h-10 px-4 text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {usuarios.map((u) => {
                  const isDeleted = Boolean(u.deletedAt);
                  const isSelf = u.id === currentUser?.id;
                  return (
                    <TableRow
                      key={u.id}
                      className={`border-b border-zinc-800/60 hover:bg-zinc-800/20 ${
                        isDeleted ? 'opacity-60' : ''
                      }`}
                    >
                      <TableCell className="px-4 py-3.5 font-medium text-zinc-100">
                        {u.nombre}{' '}
                        {isSelf && (
                          <span className="ml-1 rounded bg-blue-500/15 px-1.5 py-0.5 text-[10px] text-blue-400">
                            Tú
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="px-4 py-3.5 text-zinc-300 text-xs font-mono">
                        {u.email}
                      </TableCell>
                      <TableCell className="px-4 py-3.5">
                        <span className="rounded bg-zinc-800 px-2 py-0.5 text-xs font-medium text-zinc-200">
                          {u.rol}
                        </span>
                      </TableCell>
                      <TableCell className="px-4 py-3.5 text-xs text-zinc-400 tabular-nums">
                        {formatDate(u.lastActivityAt)}
                      </TableCell>
                      <TableCell className="px-4 py-3.5 text-center">
                        {isDeleted ? (
                          <StatusBadge variant="deleted" dot />
                        ) : u.activo ? (
                          <StatusBadge variant="active" dot />
                        ) : (
                          <StatusBadge variant="inactive" dot />
                        )}
                      </TableCell>
                      <TableCell className="px-4 py-3.5 text-right">
                        <div className="flex justify-end gap-1">
                          {!isDeleted ? (
                            <>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => openEdit(u)}
                                className="h-8 w-8 text-blue-400 hover:bg-blue-500/10 cursor-pointer"
                                title="Editar"
                              >
                                <Edit2 className="h-4 w-4" />
                              </Button>
                              {!isSelf && (
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => setDeleteTarget(u)}
                                  className="h-8 w-8 text-red-400 hover:bg-red-500/10 cursor-pointer"
                                  title="Desactivar"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              )}
                            </>
                          ) : (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleRestore(u.id)}
                              className="h-8 w-8 text-amber-400 hover:bg-amber-500/10 cursor-pointer"
                              title="Restaurar"
                            >
                              <RotateCcw className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          <TablePagination
            page={page}
            limit={limit}
            total={total}
            onPageChange={setPage}
            onLimitChange={(val) => {
              setLimit(val);
              setPage(1);
            }}
          />
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingUser ? 'Editar Usuario' : 'Nuevo Usuario'}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-300">Nombre completo</label>
            <Input
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej: Carlos Pérez"
              className="h-10 bg-zinc-950/80 border-zinc-800 text-zinc-100"
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-300">Correo electrónico</label>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="carlos@seguritymz.com"
              className="h-10 bg-zinc-950/80 border-zinc-800 text-zinc-100"
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-300">
              {editingUser ? 'Nueva contraseña (dejar vacío para mantener)' : 'Contraseña'}
            </label>
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mínimo 6 caracteres"
              className="h-10 bg-zinc-950/80 border-zinc-800 text-zinc-100"
              required={!editingUser}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-300">Rol</label>
              <select
                value={rol}
                onChange={(e) => setRol(e.target.value as UsuarioRol)}
                className="h-10 w-full rounded-lg border border-zinc-800 bg-zinc-950/80 px-3 text-sm text-zinc-100 focus:border-blue-500 focus:outline-none"
              >
                <option value="OPERADOR">Operador</option>
                <option value="ADMIN">Administrador</option>
              </select>
            </div>

            <div className="flex items-end pb-2">
              <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={activo}
                  onChange={(e) => setActivo(e.target.checked)}
                  className="h-4 w-4 rounded border-zinc-700 bg-zinc-950 text-blue-600"
                />
                Usuario activo
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-zinc-800">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setModalOpen(false)}
              className="border border-zinc-800 text-zinc-400"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={submitting}
              className="bg-blue-600 hover:bg-blue-500 text-white"
            >
              {submitting ? 'Guardando...' : editingUser ? 'Guardar cambios' : 'Crear usuario'}
            </Button>
          </div>
        </form>
      </Modal>

      <DeleteConfirmModal
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        onConfirm={handleDelete}
        title="¿Desactivar Usuario?"
        description="El usuario perderá acceso inmediato al sistema pero podrá restaurarse luego."
        itemName={deleteTarget?.nombre}
        itemLabel="Usuario a desactivar"
      />
    </div>
  );
}
