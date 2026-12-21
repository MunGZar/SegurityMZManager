import { Cotizacion, CotizacionAbono, CotizacionDetalle, Cliente, Producto, CotizacionEstado } from '@prisma/client';
import { CreateCotizacionDto } from '../application/dtos/create-cotizacion.dto';
import { UpdateCotizacionDto } from '../application/dtos/update-cotizacion.dto';
import { GetCotizacionesQueryDto } from '../application/dtos/get-cotizaciones-query.dto';
export type CotizacionConDetalles = Cotizacion & {
    cliente: Cliente;
    ordenTrabajo?: {
        id: string;
        folio: string;
        estado: string;
        deletedAt: Date | null;
    } | null;
    detalles: (CotizacionDetalle & {
        producto?: Producto | null;
    })[];
    abonos?: CotizacionAbono[];
};
export interface PaginatedCotizaciones {
    data: CotizacionConDetalles[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
}
export declare abstract class ICotizacionesRepository {
    abstract create(data: CreateCotizacionDto & {
        folio: string;
        subtotal: number;
        impuesto: number;
        total: number;
    }): Promise<CotizacionConDetalles>;
    abstract findAll(query: GetCotizacionesQueryDto): Promise<PaginatedCotizaciones>;
    abstract findById(id: string): Promise<CotizacionConDetalles | null>;
    abstract findByFolio(folio: string): Promise<CotizacionConDetalles | null>;
    abstract update(id: string, data: UpdateCotizacionDto & {
        subtotal?: number;
        impuesto?: number;
        total?: number;
    }): Promise<CotizacionConDetalles>;
    abstract changeEstado(id: string, estado: CotizacionEstado): Promise<CotizacionConDetalles>;
    abstract delete(id: string): Promise<CotizacionConDetalles>;
    abstract restore(id: string): Promise<CotizacionConDetalles>;
    abstract generateNextFolio(): Promise<string>;
}
