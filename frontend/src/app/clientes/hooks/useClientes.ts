import { useState, useEffect, useCallback, useRef } from 'react';
import { toast } from 'sonner';
import { clientesService, Cliente, ClienteStatus, CreateClienteInput, UpdateClienteInput } from '@/services/clientes.service';
import { useTableState } from '@/hooks/useTableState';
import { getErrorMessage } from '@/lib/utils';

export function useClientes() {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilterState] = useState<ClienteStatus | undefined>(undefined);

  const {
    search,
    setSearch,
    page,
    setPage,
    limit,
    setLimit,
    sortBy,
    setSortBy,
    sortOrder,
    setSortOrder,
    includeDeleted,
    setIncludeDeleted,
    toggleSort,
  } = useTableState({ initialSortBy: 'nombre' });

  const [debouncedSearch, setDebouncedSearch] = useState('');
  const isFirstMount = useRef(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      if (!isFirstMount.current) {
        setPage(1);
      }
      isFirstMount.current = false;
    }, 350);
    return () => clearTimeout(timer);
  }, [search, setPage]);

  const loadClientes = useCallback(async () => {
    setLoading(true);
    try {
      const response = await clientesService.getAll({
        search: debouncedSearch.trim() || undefined,
        page,
        limit,
        sortBy,
        sortOrder,
        status: statusFilter,
        includeDeleted,
      });
      setClientes(response.data);
      setTotal(response.total);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'Error al cargar clientes'));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, page, limit, sortBy, sortOrder, statusFilter, includeDeleted]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadClientes();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadClientes]);

  const handleCreate = async (data: CreateClienteInput) => {
    try {
      await clientesService.create(data);
      toast.success('Cliente creado correctamente');
      void loadClientes();
      return true;
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'Error al crear el cliente'));
      return false;
    }
  };

  const handleUpdate = async (id: string, data: UpdateClienteInput) => {
    try {
      await clientesService.update(id, data);
      toast.success('Cliente actualizado correctamente');
      void loadClientes();
      return true;
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'Error al actualizar el cliente'));
      return false;
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await clientesService.delete(id);
      toast.success('Cliente desactivado correctamente');
      void loadClientes();
      return true;
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'Error al eliminar el cliente'));
      return false;
    }
  };

  const handleRestore = async (id: string) => {
    try {
      await clientesService.restore(id);
      toast.success('Cliente restaurado correctamente');
      void loadClientes();
      return true;
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'Error al restaurar el cliente'));
      return false;
    }
  };

  return {
    clientes,
    total,
    loading,
    search,
    setSearch,
    page,
    setPage,
    limit,
    setLimit: (val: number) => {
      setLimit(val);
      setPage(1);
    },
    sortBy,
    setSortBy,
    sortOrder,
    setSortOrder,
    statusFilter,
    setStatusFilter: (val: ClienteStatus | undefined) => {
      setStatusFilterState(val);
      setPage(1);
    },
    includeDeleted,
    setIncludeDeleted: (val: boolean) => {
      setIncludeDeleted(val);
      setPage(1);
    },
    toggleSort,
    handleCreate,
    handleUpdate,
    handleDelete,
    handleRestore,
    refresh: loadClientes,
  };
}
