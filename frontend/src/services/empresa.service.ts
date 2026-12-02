import { fetchApi } from '@/lib/api';

export type CotizacionTipoDocumento = 'COTIZACION' | 'PROFORMA' | 'CUENTA_COBRO';
export type CotizacionIvaModo = 'EXENTO' | 'INCLUIDO' | 'DISCRIMINADO';

export interface EmpresaConfig {
  id: string;
  nombreComercial: string;
  razonSocial?: string | null;
  identificacionFiscal?: string | null;
  slogan?: string | null;
  telefono?: string | null;
  whatsapp?: string | null;
  email?: string | null;
  direccion?: string | null;
  ciudad?: string | null;
  logoUrl?: string | null;
  moneda: string;
  locale: string;

  banco?: string | null;
  tipoCuenta?: string | null;
  numeroCuenta?: string | null;
  titularCuenta?: string | null;
  documentoTitular?: string | null;

  porcentajeIvaDefault: number | string;
  ivaModoDefault: CotizacionIvaModo;
  validezDiasDefault: number;
  formaPagoDefault?: string | null;
  tiempoEjecucionDefault?: string | null;
  garantiaDefault?: string | null;
  nombreAsesorDefault?: string | null;
  cargoAsesorDefault?: string | null;
}

export type UpdateEmpresaConfigPayload = Partial<Omit<EmpresaConfig, 'id'>>;

export const empresaService = {
  get: (): Promise<EmpresaConfig> => {
    return fetchApi<EmpresaConfig>('/empresa');
  },

  update: (payload: UpdateEmpresaConfigPayload): Promise<EmpresaConfig> => {
    return fetchApi<EmpresaConfig>('/empresa', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },
};
