"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.GetDashboardSummaryUseCase = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../../../prisma/prisma.service");
const client_1 = require("@prisma/client");
let GetDashboardSummaryUseCase = class GetDashboardSummaryUseCase {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async execute() {
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const [clientesTotal, clientesActivos, clientesProspectos, proveedoresActivos, productosActivos, cotizacionesPorEstado, montoAprobadoMesAgg, montoPendienteAgg, ordenesPorEstado, ordenesUrgentesActivas, cotizacionesPendientesDeOrden, proximasOrdenes, cotizacionesRecientes,] = await Promise.all([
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
                    estado: client_1.CotizacionEstado.APROBADA,
                    fecha: { gte: startOfMonth },
                },
                _sum: { total: true },
            }),
            this.prisma.cotizacion.aggregate({
                where: {
                    deletedAt: null,
                    estado: { in: [client_1.CotizacionEstado.BORRADOR, client_1.CotizacionEstado.ENVIADA] },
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
                        in: [client_1.OrdenTrabajoPrioridad.ALTA, client_1.OrdenTrabajoPrioridad.URGENTE],
                    },
                    estado: {
                        in: [
                            client_1.OrdenTrabajoEstado.PENDIENTE,
                            client_1.OrdenTrabajoEstado.PROGRAMADA,
                            client_1.OrdenTrabajoEstado.EN_PROCESO,
                        ],
                    },
                },
            }),
            this.prisma.cotizacion.findMany({
                where: {
                    deletedAt: null,
                    estado: client_1.CotizacionEstado.APROBADA,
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
                            client_1.OrdenTrabajoEstado.PENDIENTE,
                            client_1.OrdenTrabajoEstado.PROGRAMADA,
                            client_1.OrdenTrabajoEstado.EN_PROCESO,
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
        const cotEstadoMap = new Map();
        for (const row of cotizacionesPorEstado) {
            cotEstadoMap.set(row.estado, row._count._all);
        }
        const ordEstadoMap = new Map();
        for (const row of ordenesPorEstado) {
            ordEstadoMap.set(row.estado, row._count._all);
        }
        const borrador = cotEstadoMap.get(client_1.CotizacionEstado.BORRADOR) ?? 0;
        const enviadas = cotEstadoMap.get(client_1.CotizacionEstado.ENVIADA) ?? 0;
        const aprobadas = cotEstadoMap.get(client_1.CotizacionEstado.APROBADA) ?? 0;
        const rechazadas = cotEstadoMap.get(client_1.CotizacionEstado.RECHAZADA) ?? 0;
        const vencidas = cotEstadoMap.get(client_1.CotizacionEstado.VENCIDA) ?? 0;
        const pendientes = ordEstadoMap.get(client_1.OrdenTrabajoEstado.PENDIENTE) ?? 0;
        const programadas = ordEstadoMap.get(client_1.OrdenTrabajoEstado.PROGRAMADA) ?? 0;
        const enProceso = ordEstadoMap.get(client_1.OrdenTrabajoEstado.EN_PROCESO) ?? 0;
        const finalizadas = ordEstadoMap.get(client_1.OrdenTrabajoEstado.FINALIZADA) ?? 0;
        const canceladas = ordEstadoMap.get(client_1.OrdenTrabajoEstado.CANCELADA) ?? 0;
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
};
exports.GetDashboardSummaryUseCase = GetDashboardSummaryUseCase;
exports.GetDashboardSummaryUseCase = GetDashboardSummaryUseCase = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], GetDashboardSummaryUseCase);
//# sourceMappingURL=get-dashboard-summary.use-case.js.map