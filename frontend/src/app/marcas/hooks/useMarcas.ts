import { useState, useEffect, useCallback, useRef } from 'react';
import { toast } from 'sonner';
import { marcasService, Marca, CreateMarcaInput, UpdateMarcaInput } from '@/services/marcas.service';
import { useTableState } from '@/hooks/useTableState';
import { getErrorMessage } from '@/lib/utils';

export function useMarcas() {
  const [marcas, setMarcas] = useState<Marca[]>([]);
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

  const loadMarcas = useCallback(async () => {
    setLoading(true);
    try {
      const response = await marcasService.getAll({
        search: debouncedSearch.trim() || undefined,
        page,
        limit,
        sortBy,
        sortOrder,
        includeDeleted,
      });
      setMarcas(response.data);
      setTotal(response.total);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'Error al cargar marcas'));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, page, limit, sortBy, sortOrder, includeDeleted]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadMarcas();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadMarcas]);

  const handleCreate = async (data: CreateMarcaInput) => {
    try {
      await marcasService.create(data);
      toast.success('Marca creada correctamente');
      void loadMarcas();
      return true;
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'Error al crear la marca'));
      return false;
    }
  };

  const handleUpdate = async (id: string, data: UpdateMarcaInput) => {
    try {
      await marcasService.update(id, data);
      toast.success('Marca actualizada correctamente');
      void loadMarcas();
      return true;
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'Error al actualizar la marca'));
      return false;
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await marcasService.delete(id);
      toast.success('Marca desactivada correctamente');
      void loadMarcas();
      return true;
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'Error al eliminar la marca'));
      return false;
    }
  };

  const handleRestore = async (id: string) => {
    try {
      await marcasService.restore(id);
      toast.success('Marca restaurada correctamente');
      void loadMarcas();
      return true;
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'Error al restaurar la marca'));
      return false;
    }
  };

  return {
    marcas,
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
    refresh: loadMarcas,
  };
}
