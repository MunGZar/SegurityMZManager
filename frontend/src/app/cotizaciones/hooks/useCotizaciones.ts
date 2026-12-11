import { useState, useEffect, useCallback, useRef } from 'react';
import { toast } from 'sonner';
import {
  cotizacionesService,
  Cotizacion,
  CotizacionEstado,
} from '@/services/cotizaciones.service';
import { clientesService, Cliente } from '@/services/clientes.service';
import { getErrorMessage } from '@/lib/utils';

export function useCotizaciones(initialEstado: CotizacionEstado | '' = '') {
  const [cotizaciones, setCotizaciones] = useState<Cotizacion[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedClienteId, setSelectedClienteId] = useState('');
  const [selectedEstado, setSelectedEstado] = useState<CotizacionEstado | ''>(initialEstado);
  const [includeDeleted, setIncludeDeleted] = useState(false);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const [clientes, setClientes] = useState<Cliente[]>([]);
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
  }, [search]);

  const fetchCotizaciones = useCallback(async () => {
    try {
      setLoading(true);
      const res = await cotizacionesService.getAll({
        page,
        limit,
        search: debouncedSearch.trim() || undefined,
        clienteId: selectedClienteId || undefined,
        estado: selectedEstado || undefined,
        includeDeleted,
        sortBy,
        sortOrder,
      });
      setCotizaciones(res.data);
      setTotal(res.total);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'Error al cargar cotizaciones'));
    } finally {
      setLoading(false);
    }
  }, [
    page,
    limit,
    debouncedSearch,
    selectedClienteId,
    selectedEstado,
    includeDeleted,
    sortBy,
    sortOrder,
  ]);

  const fetchClientes = useCallback(async () => {
    try {
      const res = await clientesService.getAll({ limit: 100, sortBy: 'nombre', sortOrder: 'asc' });
      let list = [...res.data];
      if (res.total > list.length) {
        const pages = Math.ceil(res.total / 100);
        const extra = await Promise.all(
          Array.from({ length: pages - 1 }, (_, i) =>
            clientesService.getAll({ page: i + 2, limit: 100, sortBy: 'nombre', sortOrder: 'asc' })
          )
        );
        for (const r of extra) list = list.concat(r.data);
      }
      setClientes(list);
    } catch (err) {
      console.error('Error al cargar clientes', err);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchCotizaciones();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchCotizaciones]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchClientes();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchClientes]);

  const toggleSort = (field: string) => {
    if (sortBy === field) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
    setPage(1);
  };

  const handleChangeEstado = async (id: string, estado: CotizacionEstado): Promise<boolean> => {
    try {
      await cotizacionesService.changeEstado(id, estado);
      toast.success(`Estado actualizado a ${estado}`);
      void fetchCotizaciones();
      return true;
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'Error al cambiar estado'));
      return false;
    }
  };

  const handleDuplicate = async (id: string): Promise<boolean> => {
    try {
      const nueva = await cotizacionesService.duplicate(id);
      toast.success(`Cotización duplicada como ${nueva.folio}`);
      void fetchCotizaciones();
      return true;
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'Error al duplicar cotización'));
      return false;
    }
  };

  const handleDelete = async (id: string): Promise<boolean> => {
    try {
      await cotizacionesService.delete(id);
      toast.success('Cotización desactivada correctamente');
      void fetchCotizaciones();
      return true;
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'Error al eliminar cotización'));
      return false;
    }
  };

  const handleRestore = async (id: string): Promise<boolean> => {
    try {
      await cotizacionesService.restore(id);
      toast.success('Cotización restaurada exitosamente');
      void fetchCotizaciones();
      return true;
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'Error al restaurar cotización'));
      return false;
    }
  };

  return {
    cotizaciones,
    total,
    loading,
    search,
    setSearch,
    selectedClienteId,
    setSelectedClienteId: (id: string) => {
      setSelectedClienteId(id);
      setPage(1);
    },
    selectedEstado,
    setSelectedEstado: (est: CotizacionEstado | '') => {
      setSelectedEstado(est);
      setPage(1);
    },
    includeDeleted,
    setIncludeDeleted: (val: boolean) => {
      setIncludeDeleted(val);
      setPage(1);
    },
    page,
    setPage,
    limit,
    setLimit: (val: number) => {
      setLimit(val);
      setPage(1);
    },
    sortBy,
    sortOrder,
    toggleSort,
    clientes,
    handleChangeEstado,
    handleDuplicate,
    handleDelete,
    handleRestore,
    refresh: fetchCotizaciones,
  };
}
