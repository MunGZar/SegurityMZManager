'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { EmpresaConfig, empresaService } from '@/services/empresa.service';
import { useAuth } from '@/context/AuthContext';
import { setCurrencyPreferences } from '@/lib/utils';

const DEFAULT_EMPRESA: EmpresaConfig = {
  id: 'default',
  nombreComercial: 'SegurityMZ',
  razonSocial: '',
  identificacionFiscal: '',
  slogan: 'Seguridad Electrónica, CCTV e Instalaciones Profesionales',
  telefono: '+57 323 231 0187',
  whatsapp: '+57 323 231 0187',
  email: 'giraldojose814@gmail.com',
  direccion: '',
  ciudad: '',
  logoUrl: '',
  moneda: 'COP',
  locale: 'es-CO',
  banco: '',
  tipoCuenta: '',
  numeroCuenta: '',
  titularCuenta: '',
  documentoTitular: '',
  porcentajeIvaDefault: 19,
  ivaModoDefault: 'INCLUIDO',
  validezDiasDefault: 15,
  formaPagoDefault: '50% al aprobar la cotización / 50% al entregar.',
  tiempoEjecucionDefault: '2 a 3 días hábiles tras aprobación.',
  garantiaDefault: '12 meses de garantía directa por defectos de fábrica e instalación.',
  nombreAsesorDefault: 'ING. JHARDIHER JOSE GIRALDO MUÑOZ',
  cargoAsesorDefault: 'Representante Técnico & Comercial',
};

interface EmpresaContextValue {
  empresa: EmpresaConfig;
  loading: boolean;
  refreshEmpresa: () => Promise<void>;
  setEmpresaLocal: (next: EmpresaConfig) => void;
}

const EmpresaContext = createContext<EmpresaContextValue>({
  empresa: DEFAULT_EMPRESA,
  loading: false,
  refreshEmpresa: async () => {},
  setEmpresaLocal: () => {},
});

export function EmpresaProvider({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();
  const [empresa, setEmpresa] = useState<EmpresaConfig>(DEFAULT_EMPRESA);
  const [loading, setLoading] = useState(false);

  const applyConfig = useCallback((cfg: EmpresaConfig) => {
    setEmpresa(cfg);
    setCurrencyPreferences(cfg.locale, cfg.moneda);
  }, []);

  const refreshEmpresa = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    try {
      const cfg = await empresaService.get();
      applyConfig(cfg);
    } catch {
      // mantener fallback seguro
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, applyConfig]);

  useEffect(() => {
    if (!isAuthenticated) return;
    const timer = setTimeout(() => {
      void refreshEmpresa();
    }, 0);
    return () => clearTimeout(timer);
  }, [isAuthenticated, refreshEmpresa]);

  return (
    <EmpresaContext.Provider
      value={{
        empresa,
        loading,
        refreshEmpresa,
        setEmpresaLocal: applyConfig,
      }}
    >
      {children}
    </EmpresaContext.Provider>
  );
}

export function useEmpresa() {
  return useContext(EmpresaContext);
}
