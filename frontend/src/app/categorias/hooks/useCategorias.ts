import { useState, useEffect, useCallback, useRef } from 'react';
import { toast } from 'sonner';
import { categoriasService, Categoria, CreateCategoriaInput, UpdateCategoriaInput } from '@/services/categorias.service';
import { useTableState } from '@/hooks/useTableState';
import { getErrorMessage } from '@/lib/utils';

export function useCategorias() {
  const [categorias, setCategorias] = useState<Categoria[]>([]);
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

  const loadCategorias = useCallback(async () => {
    setLoading(true);
    try {
      const response = await categoriasService.getAll({
        search: debouncedSearch.trim() || undefined,
        page,
        limit,
        sortBy,
        sortOrder,
        includeDeleted,
      });
      setCategorias(response.data);
      setTotal(response.total);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'Error al cargar categorías'));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, page, limit, sortBy, sortOrder, includeDeleted]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadCategorias();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadCategorias]);

  const handleCreate = async (data: CreateCategoriaInput) => {
    try {
      await categoriasService.create(data);
      toast.success('Categoría creada correctamente');
      void loadCategorias();
      return true;
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'Error al crear la categoría'));
      return false;
    }
  };

  const handleUpdate = async (id: string, data: UpdateCategoriaInput) => {
    try {
      await categoriasService.update(id, data);
      toast.success('Categoría actualizada correctamente');
      void loadCategorias();
      return true;
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'Error al actualizar la categoría'));
      return false;
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await categoriasService.delete(id);
      toast.success('Categoría desactivada correctamente');
      void loadCategorias();
      return true;
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'Error al eliminar la categoría'));
      return false;
    }
  };

  const handleRestore = async (id: string) => {
    try {
      await categoriasService.restore(id);
      toast.success('Categoría restaurada correctamente');
      void loadCategorias();
      return true;
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'Error al restaurar la categoría'));
      return false;
    }
  };

  return {
    categorias,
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
    refresh: loadCategorias,
  };
}
