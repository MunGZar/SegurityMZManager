import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../prisma/prisma.service';
import {
  CotizacionEstado,
  OrdenTrabajoEstado,
  OrdenTrabajoPrioridad,
} from '@prisma/client';

@Injectable()
export class GetDashboardSummaryUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute() {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const [
      clientesTotal,
      clientesActivos,
      clientesProspectos,
      proveedoresActivos,
      productosActivos,
      cotizacionesPorEstado,
      montoAprobadoMesAgg,
      montoPendienteAgg,
      ordenesPorEstado,
      ordenesUrgentesActivas,
      cotizacionesPendientesDeOrden,
      proximasOrdenes,
      cotizacionesRecientes,
    ] = await Promise.all([
      this.prisma.cliente.count({ where: { deletedAt: null } }),
      this.prisma.cliente.count({
        where: { deletedAt: null, status: 'ACTIVO' },
      }),
      this.prisma.cliente.count({
        where: { deletedAt: null, status: 'PROSPECTO' },
      }),
      this.prisma.proveedor.count({
        where: { deletedAt: null, activo: true },
      }),
      this.prisma.producto.count({
        where: { deletedAt: null, activo: true },
      }),
      this.prisma.cotizacion.groupBy({
        by: ['estado'],
        where: { deletedAt: null },
        _count: { _all: true },
      }),
      this.prisma.cotizacion.aggregate({
        where: {
          deletedAt: null,
          estado: CotizacionEstado.APROBADA,
          fecha: { gte: startOfMonth },
        },
        _sum: { total: true },
      }),
      this.prisma.cotizacion.aggregate({
        where: {
          deletedAt: null,
          estado: { in: [CotizacionEstado.BORRADOR, CotizacionEstado.ENVIADA] },
        },
        _sum: { total: true },
      }),
      this.prisma.ordenTrabajo.groupBy({
        by: ['estado'],
        where: { deletedAt: null },
        _count: { _all: true },
      }),
      this.prisma.ordenTrabajo.count({
        where: {
          deletedAt: null,
          prioridad: {
            in: [OrdenTrabajoPrioridad.ALTA, OrdenTrabajoPrioridad.URGENTE],
          },
          estado: {
            in: [
              OrdenTrabajoEstado.PENDIENTE,
              OrdenTrabajoEstado.PROGRAMADA,
              OrdenTrabajoEstado.EN_PROCESO,
            ],
          },
        },
      }),
      this.prisma.cotizacion.findMany({
        where: {
          deletedAt: null,
          estado: CotizacionEstado.APROBADA,
          ordenTrabajo: { is: null },
        },
        include: {
          cliente: {
            select: { id: true, nombre: true, telefono: true },
          },
          _count: { select: { detalles: true } },
        },
        orderBy: { updatedAt: 'desc' },
        take: 5,
      }),
      this.prisma.ordenTrabajo.findMany({
        where: {
          deletedAt: null,
          estado: {
            in: [
              OrdenTrabajoEstado.PENDIENTE,
              OrdenTrabajoEstado.PROGRAMADA,
              OrdenTrabajoEstado.EN_PROCESO,
            ],
          },
        },
        include: {
          cliente: {
            select: { id: true, nombre: true, telefono: true, direccion: true },
          },
          cotizacion: {
            select: { id: true, folio: true },
          },
        },
        orderBy: [{ fechaProgramada: 'asc' }, { createdAt: 'desc' }],
        take: 5,
      }),
      this.prisma.cotizacion.findMany({
        where: { deletedAt: null },
        include: {
          cliente: {
            select: { id: true, nombre: true },
          },
          ordenTrabajo: {
            select: { id: true, folio: true, estado: true },
          },
          _count: { select: { detalles: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
    ]);

    const cotEstadoMap = new Map<CotizacionEstado, number>();
    for (const row of cotizacionesPorEstado) {
      cotEstadoMap.set(row.estado, row._count._all);
    }

    const ordEstadoMap = new Map<OrdenTrabajoEstado, number>();
    for (const row of ordenesPorEstado) {
      ordEstadoMap.set(row.estado, row._count._all);
    }

    const borrador = cotEstadoMap.get(CotizacionEstado.BORRADOR) ?? 0;
    const enviadas = cotEstadoMap.get(CotizacionEstado.ENVIADA) ?? 0;
    const aprobadas = cotEstadoMap.get(CotizacionEstado.APROBADA) ?? 0;
    const rechazadas = cotEstadoMap.get(CotizacionEstado.RECHAZADA) ?? 0;
    const vencidas = cotEstadoMap.get(CotizacionEstado.VENCIDA) ?? 0;

    const pendientes = ordEstadoMap.get(OrdenTrabajoEstado.PENDIENTE) ?? 0;
    const programadas = ordEstadoMap.get(OrdenTrabajoEstado.PROGRAMADA) ?? 0;
    const enProceso = ordEstadoMap.get(OrdenTrabajoEstado.EN_PROCESO) ?? 0;
    const finalizadas = ordEstadoMap.get(OrdenTrabajoEstado.FINALIZADA) ?? 0;
    const canceladas = ordEstadoMap.get(OrdenTrabajoEstado.CANCELADA) ?? 0;

    return {
      clientes: {
        total: clientesTotal,
        activos: clientesActivos,
        prospectos: clientesProspectos,
      },
      proveedores: {
        activos: proveedoresActivos,
      },
      productos: {
        activos: productosActivos,
      },
      cotizaciones: {
        total: borrador + enviadas + aprobadas + rechazadas + vencidas,
        borrador,
        enviadas,
        aprobadas,
        rechazadas,
        vencidas,
        montoAprobadoMes: Number(montoAprobadoMesAgg._sum.total ?? 0),
        montoPendiente: Number(montoPendienteAgg._sum.total ?? 0),
      },
      ordenesTrabajo: {
        total: pendientes + programadas + enProceso + finalizadas + canceladas,
        pendientes,
        programadas,
        enProceso,
        finalizadas,
        activas: pendientes + programadas + enProceso,
        urgentesActivas: ordenesUrgentesActivas,
      },
      cotizacionesPendientesDeOrden,
      proximasOrdenes,
      cotizacionesRecientes,
    };
  }
}
