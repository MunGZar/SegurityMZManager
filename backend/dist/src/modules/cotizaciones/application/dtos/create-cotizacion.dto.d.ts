import { CotizacionDetalleTipo, CotizacionEstado, CotizacionIvaModo, CotizacionTipoDocumento } from '@prisma/client';
export declare class CreateCotizacionDetalleDto {
    productoId?: string;
    tipo: CotizacionDetalleTipo;
    nombre: string;
    descripcion?: string;
    cantidad: number;
    orden?: number;
    precioUnit: number;
}
export declare class CreateCotizacionDto {
    clienteId: string;
    observaciones?: string;
    descuento?: number;
    estado?: CotizacionEstado;
    tipoDocumento?: CotizacionTipoDocumento;
    validezDias?: number;
    formaPago?: string;
    tiempoEjecucion?: string;
    garantiaTexto?: string;
    ivaModo?: CotizacionIvaModo;
    porcentajeIva?: number;
    detalles: CreateCotizacionDetalleDto[];
}
