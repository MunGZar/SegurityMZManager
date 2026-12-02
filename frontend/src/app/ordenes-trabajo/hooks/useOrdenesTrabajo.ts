import { useState, useEffect, useCallback, useRef } from 'react';
import { toast } from 'sonner';
import {
  ordenesTrabajoService,
  OrdenTrabajo,
  OrdenTrabajoEstado,
  OrdenTrabajoPrioridad,
  CreateOrdenTrabajoPayload,
  UpdateOrdenTrabajoPayload,
  AddEvidenciaPayload,
} from '@/services/ordenes-trabajo.service';
import { cotizacionesService, Cotizacion } from '@/services/cotizaciones.service';
import { clientesService, Cliente } from '@/services/clientes.service';
import { getErrorMessage } from '@/lib/utils';

export function useOrdenesTrabajo(initialSearch = '', viewMode: 'table' | 'calendar' = 'table') {
  const [ordenes, setOrdenes] = useState<OrdenTrabajo[]>([]);
  const [calendarOrdenes, setCalendarOrdenes] = useState<OrdenTrabajo[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState(initialSearch);
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch);
  const [selectedClienteId, setSelectedClienteId] = useState('');
  const [selectedEstado, setSelectedEstado] = useState<OrdenTrabajoEstado | ''>('');
  const [selectedPrioridad, setSelectedPrioridad] = useState<OrdenTrabajoPrioridad | ''>('');
  const [selectedFecha, setSelectedFecha] = useState('');
  const [includeDeleted, setIncludeDeleted] = useState(false);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const [cotizacionesAprobadas, setCotizacionesAprobadas] = useState<Cotizacion[]>([]);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [catalogsLoading, setCatalogsLoading] = useState(false);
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

  const fetchOrdenes = useCallback(async () => {
    try {
      setLoading(true);
      const res = await ordenesTrabajoService.getAll({
        page,
        limit,
        search: debouncedSearch.trim() || undefined,
        clienteId: selectedClienteId || undefined,
        estado: selectedEstado || undefined,
        prioridad: selectedPrioridad || undefined,
        fechaProgramada: selectedFecha || undefined,
        includeDeleted,
        sortBy,
        sortOrder,
      });
      setOrdenes(res.data);
      setTotal(res.total);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'Error al cargar órdenes de trabajo'));
    } finally {
      setLoading(false);
    }
  }, [
    page,
    limit,
    debouncedSearch,
    selectedClienteId,
    selectedEstado,
    selectedPrioridad,
    selectedFecha,
    includeDeleted,
    sortBy,
    sortOrder,
  ]);

  const fetchCalendarOrdenes = useCallback(async () => {
    if (viewMode !== 'calendar') return;
    try {
      const res = await ordenesTrabajoService.getAll({
        page: 1,
        limit: 200,
        search: debouncedSearch.trim() || undefined,
        clienteId: selectedClienteId || undefined,
        estado: selectedEstado || undefined,
        prioridad: selectedPrioridad || undefined,
        includeDeleted,
        sortBy: 'fechaProgramada',
        sortOrder: 'asc',
      });
      setCalendarOrdenes(res.data);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'Error al cargar calendario de órdenes'));
    }
  }, [
    viewMode,
    debouncedSearch,
    selectedClienteId,
    selectedEstado,
    selectedPrioridad,
    includeDeleted,
  ]);

  const fetchCatalogs = useCallback(async () => {
    try {
      setCatalogsLoading(true);
      const [resCot, resCli] = await Promise.all([
        cotizacionesService.getAll({ estado: 'APROBADA', limit: 100 }),
        clientesService.getAll({ limit: 100, sortBy: 'nombre', sortOrder: 'asc' }),
      ]);

      let allClientes = [...resCli.data];
      if (resCli.total > allClientes.length) {
        const pages = Math.ceil(resCli.total / 100);
        const extra = await Promise.all(
          Array.from({ length: pages - 1 }, (_, i) =>
            clientesService.getAll({ page: i + 2, limit: 100, sortBy: 'nombre', sortOrder: 'asc' })
          )
        );
        for (const r of extra) allClientes = allClientes.concat(r.data);
      }

      // Solo cotizaciones aprobadas que aún no tienen OT activa
      const disponibles = resCot.data.filter(
        (c) => !c.ordenTrabajo || Boolean(c.ordenTrabajo.deletedAt)
      );
      setCotizacionesAprobadas(disponibles);
      setClientes(allClientes);
    } catch (err) {
      console.error('Error al cargar catálogos', err);
    } finally {
      setCatalogsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchOrdenes();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchOrdenes]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchCalendarOrdenes();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchCalendarOrdenes]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchCatalogs();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchCatalogs]);

  const refreshAll = useCallback(() => {
    void fetchOrdenes();
    void fetchCalendarOrdenes();
  }, [fetchOrdenes, fetchCalendarOrdenes]);

  const toggleSort = (field: string) => {
    if (sortBy === field) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
    setPage(1);
  };

  const handleCreate = async (payload: CreateOrdenTrabajoPayload): Promise<boolean> => {
    try {
      const nueva = await ordenesTrabajoService.create(payload);
      toast.success(`Orden de Trabajo ${nueva.folio} creada exitosamente`);
      refreshAll();
      void fetchCatalogs();
      return true;
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'Error al generar Orden de Trabajo'));
      return false;
    }
  };

  const handleUpdate = async (id: string, payload: UpdateOrdenTrabajoPayload): Promise<boolean> => {
    try {
      await ordenesTrabajoService.update(id, payload);
      toast.success('Orden de Trabajo actualizada');
      refreshAll();
      return true;
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'Error al actualizar Orden de Trabajo'));
      return false;
    }
  };

  const handleChangeEstado = async (id: string, estado: OrdenTrabajoEstado): Promise<boolean> => {
    try {
      await ordenesTrabajoService.changeEstado(id, estado);
      toast.success(`Estado actualizado a ${estado}`);
      refreshAll();
      return true;
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'Error al cambiar estado'));
      return false;
    }
  };

  const handleAddEvidencia = async (id: string, payload: AddEvidenciaPayload): Promise<boolean> => {
    try {
      await ordenesTrabajoService.addEvidencia(id, payload);
      toast.success('Evidencia técnica registrada');
      refreshAll();
      return true;
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'Error al registrar evidencia'));
      return false;
    }
  };

  const handleDeleteEvidencia = async (evidenciaId: string): Promise<boolean> => {
    try {
      await ordenesTrabajoService.deleteEvidencia(evidenciaId);
      toast.success('Evidencia eliminada');
      refreshAll();
      return true;
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'Error al eliminar evidencia'));
      return false;
    }
  };

  const handleDelete = async (id: string): Promise<boolean> => {
    try {
      await ordenesTrabajoService.delete(id);
      toast.success('Orden de trabajo desactivada');
      refreshAll();
      void fetchCatalogs();
      return true;
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'Error al eliminar orden de trabajo'));
      return false;
    }
  };

  const handleRestore = async (id: string): Promise<boolean> => {
    try {
      await ordenesTrabajoService.restore(id);
      toast.success('Orden de trabajo restaurada');
      refreshAll();
      void fetchCatalogs();
      return true;
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'Error al restaurar orden de trabajo'));
      return false;
    }
  };

  return {
    ordenes,
    calendarOrdenes,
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
    setSelectedEstado: (est: OrdenTrabajoEstado | '') => {
      setSelectedEstado(est);
      setPage(1);
    },
    selectedPrioridad,
    setSelectedPrioridad: (pri: OrdenTrabajoPrioridad | '') => {
      setSelectedPrioridad(pri);
      setPage(1);
    },
    selectedFecha,
    setSelectedFecha: (f: string) => {
      setSelectedFecha(f);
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
    cotizacionesAprobadas,
    clientes,
    catalogsLoading,
    handleCreate,
    handleUpdate,
    handleChangeEstado,
    handleAddEvidencia,
    handleDeleteEvidencia,
    handleDelete,
    handleRestore,
    refresh: refreshAll,
  };
}
