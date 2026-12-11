import { Injectable, BadRequestException } from '@nestjs/common';
import { CotizacionIvaModo } from '@prisma/client';
import {
  ICotizacionesRepository,
  CotizacionConDetalles,
} from '../../domain/cotizaciones.repository.interface';
import { CreateCotizacionDto } from '../dtos/create-cotizacion.dto';

@Injectable()
export class CreateCotizacionUseCase {
  constructor(
    private readonly cotizacionesRepository: ICotizacionesRepository,
  ) {}

  async execute(dto: CreateCotizacionDto): Promise<CotizacionConDetalles> {
    if (!dto.detalles || dto.detalles.length === 0) {
      throw new BadRequestException(
        'La cotización debe incluir al menos un ítem o servicio',
      );
    }

    // 1. Generar Folio automático (ej: COT-2026-0001)
    const folio = await this.cotizacionesRepository.generateNextFolio();

    // 2. Calcular Subtotal, Impuesto (IVA) y Total en backend
    let subtotal = 0;
    const detallesCalculados = dto.detalles.map((item) => {
      const itemSubtotal = item.cantidad * item.precioUnit;
      subtotal += itemSubtotal;
      return {
        ...item,
        subtotal: itemSubtotal,
      };
    });

    const descuento = dto.descuento || 0;
    const base = Math.max(0, subtotal - descuento);
    const ivaModo = dto.ivaModo || CotizacionIvaModo.INCLUIDO;
    const porcentajeIva =
      ivaModo === CotizacionIvaModo.DISCRIMINADO
        ? Math.max(0, dto.porcentajeIva ?? 19)
        : 0;
    const impuesto =
      ivaModo === CotizacionIvaModo.DISCRIMINADO
        ? Math.round(base * (porcentajeIva / 100) * 100) / 100
        : 0;
    const total = base + impuesto;

    return this.cotizacionesRepository.create({
      ...dto,
      ivaModo,
      porcentajeIva,
      folio,
      subtotal,
      impuesto,
      total,
      detalles: detallesCalculados,
    });
  }
}
