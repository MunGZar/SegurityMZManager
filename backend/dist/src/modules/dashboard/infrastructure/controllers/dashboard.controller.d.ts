import { GetDashboardSummaryUseCase } from '../../application/use-cases/get-dashboard-summary.use-case';
export declare class DashboardController {
    private readonly getDashboardSummaryUseCase;
    constructor(getDashboardSummaryUseCase: GetDashboardSummaryUseCase);
    getSummary(): Promise<{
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
        cotizacionesPendientesDeOrden: ({
            _count: {
                detalles: number;
            };
            cliente: {
                id: string;
                nombre: string;
                telefono: string | null;
            };
        } & {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            deletedAt: Date | null;
            observaciones: string | null;
            folio: string;
            clienteId: string;
            fecha: Date;
            estado: import("@prisma/client").$Enums.CotizacionEstado;
            tipoDocumento: import("@prisma/client").$Enums.CotizacionTipoDocumento;
            validezDias: number;
            formaPago: string | null;
            tiempoEjecucion: string | null;
            garantiaTexto: string | null;
            ivaModo: import("@prisma/client").$Enums.CotizacionIvaModo;
            porcentajeIva: import("@prisma/client-runtime-utils").Decimal;
            impuesto: import("@prisma/client-runtime-utils").Decimal;
            subtotal: import("@prisma/client-runtime-utils").Decimal;
            descuento: import("@prisma/client-runtime-utils").Decimal;
            total: import("@prisma/client-runtime-utils").Decimal;
        })[];
        proximasOrdenes: ({
            cliente: {
                id: string;
                nombre: string;
                telefono: string | null;
                direccion: string | null;
            };
            cotizacion: {
                id: string;
                folio: string;
            };
        } & {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            deletedAt: Date | null;
            direccion: string | null;
            observaciones: string | null;
            garantiaMeses: number;
            folio: string;
            clienteId: string;
            estado: import("@prisma/client").$Enums.OrdenTrabajoEstado;
            cotizacionId: string;
            fechaProgramada: Date | null;
            horaProgramada: string | null;
            prioridad: import("@prisma/client").$Enums.OrdenTrabajoPrioridad;
            observacionesTecnicas: string | null;
            serialesEquipos: string | null;
            usuarioDvr: string | null;
            passwordDvrEncrypted: string | null;
            direccionIp: string | null;
            fechaEntrega: Date | null;
        })[];
        cotizacionesRecientes: ({
            _count: {
                detalles: number;
            };
            cliente: {
                id: string;
                nombre: string;
            };
            ordenTrabajo: {
                id: string;
                folio: string;
                estado: import("@prisma/client").$Enums.OrdenTrabajoEstado;
            } | null;
        } & {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            deletedAt: Date | null;
            observaciones: string | null;
            folio: string;
            clienteId: string;
            fecha: Date;
            estado: import("@prisma/client").$Enums.CotizacionEstado;
            tipoDocumento: import("@prisma/client").$Enums.CotizacionTipoDocumento;
            validezDias: number;
            formaPago: string | null;
            tiempoEjecucion: string | null;
            garantiaTexto: string | null;
            ivaModo: import("@prisma/client").$Enums.CotizacionIvaModo;
            porcentajeIva: import("@prisma/client-runtime-utils").Decimal;
            impuesto: import("@prisma/client-runtime-utils").Decimal;
            subtotal: import("@prisma/client-runtime-utils").Decimal;
            descuento: import("@prisma/client-runtime-utils").Decimal;
            total: import("@prisma/client-runtime-utils").Decimal;
        })[];
    }>;
}
