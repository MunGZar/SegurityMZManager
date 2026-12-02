import { CotizacionIvaModo } from '@prisma/client';
export declare class UpdateEmpresaConfigDto {
    nombreComercial?: string;
    razonSocial?: string;
    identificacionFiscal?: string;
    slogan?: string;
    telefono?: string;
    whatsapp?: string;
    email?: string;
    direccion?: string;
    ciudad?: string;
    logoUrl?: string;
    moneda?: string;
    locale?: string;
    banco?: string;
    tipoCuenta?: string;
    numeroCuenta?: string;
    titularCuenta?: string;
    documentoTitular?: string;
    porcentajeIvaDefault?: number;
    ivaModoDefault?: CotizacionIvaModo;
    validezDiasDefault?: number;
    formaPagoDefault?: string;
    tiempoEjecucionDefault?: string;
    garantiaDefault?: string;
    nombreAsesorDefault?: string;
    cargoAsesorDefault?: string;
}
