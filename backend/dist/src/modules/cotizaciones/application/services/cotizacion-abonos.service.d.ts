import { PrismaService } from '../../../../prisma/prisma.service';
import { CreateAbonoDto } from '../dtos/create-abono.dto';
export declare class CotizacionAbonosService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    addAbono(cotizacionId: string, dto: CreateAbonoDto): Promise<{
        id: string;
        createdAt: Date;
        referencia: string | null;
        notas: string | null;
        fecha: Date;
        cotizacionId: string;
        monto: import("@prisma/client-runtime-utils").Decimal;
        metodoPago: import("@prisma/client").$Enums.MetodoPago;
    }>;
    removeAbono(cotizacionId: string, abonoId: string): Promise<void>;
}
