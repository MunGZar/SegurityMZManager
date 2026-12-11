import { PrismaService } from '../../../../prisma/prisma.service';
import { UpdateEmpresaConfigDto } from '../dtos/update-empresa-config.dto';
export declare class UpdateEmpresaConfigUseCase {
    private readonly prisma;
    constructor(prisma: PrismaService);
    execute(dto: UpdateEmpresaConfigDto): Promise<{
        id: string;
        email: string | null;
        createdAt: Date;
        updatedAt: Date;
        telefono: string | null;
        whatsapp: string | null;
        ciudad: string | null;
        direccion: string | null;
        nombreComercial: string;
        razonSocial: string | null;
        identificacionFiscal: string | null;
        slogan: string | null;
        logoUrl: string | null;
        moneda: string;
        locale: string;
        banco: string | null;
        tipoCuenta: string | null;
        numeroCuenta: string | null;
        titularCuenta: string | null;
        documentoTitular: string | null;
        porcentajeIvaDefault: import("@prisma/client-runtime-utils").Decimal;
        ivaModoDefault: import("@prisma/client").$Enums.CotizacionIvaModo;
        validezDiasDefault: number;
        formaPagoDefault: string | null;
        tiempoEjecucionDefault: string | null;
        garantiaDefault: string | null;
        nombreAsesorDefault: string | null;
        cargoAsesorDefault: string | null;
    }>;
}
