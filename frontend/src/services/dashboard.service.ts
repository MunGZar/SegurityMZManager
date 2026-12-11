import { fetchApi } from '@/lib/api';
import { CotizacionEstado } from './cotizaciones.service';
import { OrdenTrabajoEstado, OrdenTrabajoPrioridad } from './ordenes-trabajo.service';

export interface DashboardSummary {
  clientes: {
    total: number;
    activos: number;
    prospectos: number;
  };
  proveedores: {
    activos: number;
  };
  productos: {
    activos: number;
  };
  cotizaciones: {
    total: number;
    borrador: number;
    enviadas: number;
    aprobadas: number;
    rechazadas: number;
    vencidas: number;
    montoAprobadoMes: number;
    montoPendiente: number;
  };
  ordenesTrabajo: {
    total: number;
    pendientes: number;
    programadas: number;
    enProceso: number;
    finalizadas: number;
    activas: number;
    urgentesActivas: number;
  };
  cotizacionesPendientesDeOrden: Array<{
    id: string;
    folio: string;
    fecha: string;
    total: number | string;
    cliente: {
      id: string;
      nombre: string;
      telefono?: string | null;
    };
    _count: { detalles: number };
  }>;
  proximasOrdenes: Array<{
    id: string;
    folio: string;
    fechaProgramada?: string | null;
    horaProgramada?: string | null;
    estado: OrdenTrabajoEstado;
    prioridad: OrdenTrabajoPrioridad;
    direccion?: string | null;
    cliente: {
      id: string;
      nombre: string;
      telefono?: string | null;
      direccion?: string | null;
    };
    cotizacion: {
      id: string;
      folio: string;
    };
  }>;
  cotizacionesRecientes: Array<{
    id: string;
    folio: string;
    fecha: string;
    estado: CotizacionEstado;
    total: number | string;
    cliente: {
      id: string;
      nombre: string;
    };
    ordenTrabajo?: {
      id: string;
      folio: string;
      estado: OrdenTrabajoEstado;
    } | null;
    _count: { detalles: number };
  }>;
}

export const dashboardService = {
  getSummary: (): Promise<DashboardSummary> => {
    return fetchApi<DashboardSummary>('/dashboard/summary');
  },
};
