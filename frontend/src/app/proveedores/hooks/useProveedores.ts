import { useState, useEffect, useCallback, useRef } from 'react';
import { toast } from 'sonner';
import { proveedoresService, Proveedor, CreateProveedorInput, UpdateProveedorInput } from '@/services/proveedores.service';
import { useTableState } from '@/hooks/useTableState';
import { getErrorMessage } from '@/lib/utils';

export function useProveedores() {
  const [proveedores, setProveedores] = useState<Proveedor[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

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

  const loadProveedores = useCallback(async () => {
    setLoading(true);
    try {
      const response = await proveedoresService.getAll({
        search: debouncedSearch.trim() || undefined,
        page,
        limit,
        sortBy,
        sortOrder,
        includeDeleted,
      });
      setProveedores(response.data);
      setTotal(response.total);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'Error al cargar proveedores'));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, page, limit, sortBy, sortOrder, includeDeleted]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadProveedores();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadProveedores]);

  const handleCreate = async (data: CreateProveedorInput) => {
    try {
      await proveedoresService.create(data);
      toast.success('Proveedor creado correctamente');
      void loadProveedores();
      return true;
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'Error al crear el proveedor'));
      return false;
    }
  };

  const handleUpdate = async (id: string, data: UpdateProveedorInput) => {
    try {
      await proveedoresService.update(id, data);
      toast.success('Proveedor actualizado correctamente');
      void loadProveedores();
      return true;
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'Error al actualizar el proveedor'));
      return false;
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await proveedoresService.delete(id);
      toast.success('Proveedor desactivado correctamente');
      void loadProveedores();
      return true;
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'Error al eliminar el proveedor'));
      return false;
    }
  };

  const handleRestore = async (id: string) => {
    try {
      await proveedoresService.restore(id);
      toast.success('Proveedor restaurado correctamente');
      void loadProveedores();
      return true;
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'Error al restaurar el proveedor'));
      return false;
    }
  };

  return {
    proveedores,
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
    refresh: loadProveedores,
  };
}
