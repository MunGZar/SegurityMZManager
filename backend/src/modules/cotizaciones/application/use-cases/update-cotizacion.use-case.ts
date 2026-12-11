import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { CotizacionIvaModo } from '@prisma/client';
import {
  ICotizacionesRepository,
  CotizacionConDetalles,
} from '../../domain/cotizaciones.repository.interface';
import { UpdateCotizacionDto } from '../dtos/update-cotizacion.dto';

@Injectable()
export class UpdateCotizacionUseCase {
  constructor(
    private readonly cotizacionesRepository: ICotizacionesRepository,
  ) {}

  async execute(
    id: string,
    dto: UpdateCotizacionDto,
  ): Promise<CotizacionConDetalles> {
    const existing = await this.cotizacionesRepository.findById(id);
    if (!existing) {
      throw new NotFoundException(`Cotización con ID '${id}' no encontrada`);
    }

    let subtotal = Number(existing.subtotal);
    const descuento =
      dto.descuento !== undefined ? dto.descuento : Number(existing.descuento);

    if (dto.detalles) {
      if (dto.detalles.length === 0) {
        throw new BadRequestException(
          'La cotización debe incluir al menos un ítem o servicio',
        );
      }

      subtotal = 0;
      dto.detalles = dto.detalles.map((item) => {
        const itemSubtotal = item.cantidad * item.precioUnit;
        subtotal += itemSubtotal;
        return {
          ...item,
          subtotal: itemSubtotal,
        };
      });
    }

    const ivaModo = dto.ivaModo ?? existing.ivaModo;
    const rawPorcentaje =
      dto.porcentajeIva !== undefined
        ? dto.porcentajeIva
        : Number(existing.porcentajeIva);
    const porcentajeIva =
      ivaModo === CotizacionIvaModo.DISCRIMINADO
        ? Math.max(0, rawPorcentaje)
        : 0;
    const base = Math.max(0, subtotal - descuento);
    const impuesto =
      ivaModo === CotizacionIvaModo.DISCRIMINADO
        ? Math.round(base * (porcentajeIva / 100) * 100) / 100
        : 0;
    const total = base + impuesto;

    return this.cotizacionesRepository.update(id, {
      ...dto,
      ivaModo,
      porcentajeIva,
      subtotal,
      impuesto,
      total,
    });
  }
}
