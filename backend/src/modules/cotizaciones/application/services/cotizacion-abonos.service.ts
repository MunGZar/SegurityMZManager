import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../../../prisma/prisma.service';
import { CreateAbonoDto } from '../dtos/create-abono.dto';

@Injectable()
export class CotizacionAbonosService {
  constructor(private readonly prisma: PrismaService) {}

  async addAbono(cotizacionId: string, dto: CreateAbonoDto) {
    const cotizacion = await this.prisma.cotizacion.findUnique({
      where: { id: cotizacionId },
      include: { abonos: true },
    });

    if (!cotizacion || cotizacion.deletedAt) {
      throw new NotFoundException('Cotización no encontrada');
    }

    const total = Number(cotizacion.total) || 0;
    const abonadoActual = cotizacion.abonos.reduce(
      (sum, a) => sum + Number(a.monto),
      0,
    );
    const saldoPendiente = Math.max(0, total - abonadoActual);

    if (total > 0 && dto.monto > saldoPendiente + 0.01) {
      throw new BadRequestException(
        `El abono supera el saldo pendiente (${saldoPendiente.toLocaleString('es-CO')})`,
      );
    }

    return this.prisma.cotizacionAbono.create({
      data: {
        cotizacionId,
        monto: dto.monto,
        metodoPago: dto.metodoPago ?? 'TRANSFERENCIA',
        referencia: dto.referencia?.trim() || null,
        notas: dto.notas?.trim() || null,
        fecha: dto.fecha ? new Date(dto.fecha) : new Date(),
      },
    });
  }

  async removeAbono(cotizacionId: string, abonoId: string) {
    const existing = await this.prisma.cotizacionAbono.findFirst({
      where: { id: abonoId, cotizacionId },
    });
    if (!existing) {
      throw new NotFoundException('Abono no encontrado en esta cotización');
    }

    await this.prisma.cotizacionAbono.delete({
      where: { id: abonoId },
    });
  }
}
