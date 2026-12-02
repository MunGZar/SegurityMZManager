'use client';

import React, { useEffect, useState } from 'react';
import { Building2, CreditCard, FileText, Save, Settings } from 'lucide-react';
import { toast } from 'sonner';
import { useEmpresa } from '@/context/EmpresaContext';
import {
  CotizacionIvaModo,
  empresaService,
  UpdateEmpresaConfigPayload,
} from '@/services/empresa.service';
import { FileUploadDropzone, PageHeader } from '@/components/shared';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { getErrorMessage } from '@/lib/utils';

const CURRENCY_PRESETS = [
  { label: 'Colombia — Peso Colombiano (COP)', moneda: 'COP', locale: 'es-CO' },
  { label: 'Chile — Peso Chileno (CLP)', moneda: 'CLP', locale: 'es-CL' },
  { label: 'Estados Unidos / Internacional — Dólar (USD)', moneda: 'USD', locale: 'en-US' },
  { label: 'México — Peso Mexicano (MXN)', moneda: 'MXN', locale: 'es-MX' },
  { label: 'Perú — Sol (PEN)', moneda: 'PEN', locale: 'es-PE' },
  { label: 'Europa — Euro (EUR)', moneda: 'EUR', locale: 'es-ES' },
];

export default function ConfiguracionPage() {
  const { empresa, setEmpresaLocal } = useEmpresa();
  const [activeTab, setActiveTab] = useState<'identidad' | 'banco' | 'comercial'>('identidad');
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState<UpdateEmpresaConfigPayload>({
    nombreComercial: empresa.nombreComercial,
    razonSocial: empresa.razonSocial || '',
    identificacionFiscal: empresa.identificacionFiscal || '',
    slogan: empresa.slogan || '',
    telefono: empresa.telefono || '',
    whatsapp: empresa.whatsapp || '',
    email: empresa.email || '',
    direccion: empresa.direccion || '',
    ciudad: empresa.ciudad || '',
    logoUrl: empresa.logoUrl || '',
    moneda: empresa.moneda,
    locale: empresa.locale,
    banco: empresa.banco || '',
    tipoCuenta: empresa.tipoCuenta || '',
    numeroCuenta: empresa.numeroCuenta || '',
    titularCuenta: empresa.titularCuenta || '',
    documentoTitular: empresa.documentoTitular || '',
    porcentajeIvaDefault: Number(empresa.porcentajeIvaDefault ?? 19),
    ivaModoDefault: empresa.ivaModoDefault || 'INCLUIDO',
    validezDiasDefault: empresa.validezDiasDefault || 15,
    formaPagoDefault: empresa.formaPagoDefault || '',
    tiempoEjecucionDefault: empresa.tiempoEjecucionDefault || '',
    garantiaDefault: empresa.garantiaDefault || '',
    nombreAsesorDefault: empresa.nombreAsesorDefault || '',
    cargoAsesorDefault: empresa.cargoAsesorDefault || '',
  });

  useEffect(() => {
    const timer = setTimeout(() => {
      setForm({
        nombreComercial: empresa.nombreComercial,
        razonSocial: empresa.razonSocial || '',
        identificacionFiscal: empresa.identificacionFiscal || '',
        slogan: empresa.slogan || '',
        telefono: empresa.telefono || '',
        whatsapp: empresa.whatsapp || '',
        email: empresa.email || '',
        direccion: empresa.direccion || '',
        ciudad: empresa.ciudad || '',
        logoUrl: empresa.logoUrl || '',
        moneda: empresa.moneda,
        locale: empresa.locale,
        banco: empresa.banco || '',
        tipoCuenta: empresa.tipoCuenta || '',
        numeroCuenta: empresa.numeroCuenta || '',
        titularCuenta: empresa.titularCuenta || '',
        documentoTitular: empresa.documentoTitular || '',
        porcentajeIvaDefault: Number(empresa.porcentajeIvaDefault ?? 19),
        ivaModoDefault: empresa.ivaModoDefault || 'INCLUIDO',
        validezDiasDefault: empresa.validezDiasDefault || 15,
        formaPagoDefault: empresa.formaPagoDefault || '',
        tiempoEjecucionDefault: empresa.tiempoEjecucionDefault || '',
        garantiaDefault: empresa.garantiaDefault || '',
        nombreAsesorDefault: empresa.nombreAsesorDefault || '',
        cargoAsesorDefault: empresa.cargoAsesorDefault || '',
      });
    }, 0);
    return () => clearTimeout(timer);
  }, [empresa]);

  const updateField = <K extends keyof UpdateEmpresaConfigPayload>(
    key: K,
    value: UpdateEmpresaConfigPayload[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await empresaService.update({
        ...form,
        porcentajeIvaDefault: Number(form.porcentajeIvaDefault) || 0,
        validezDiasDefault: Number(form.validezDiasDefault) || 15,
      });
      setEmpresaLocal(updated);
      toast.success('Configuración empresarial guardada');
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'No se pudo guardar la configuración'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Settings}
        title="Configuración de Empresa"
        description="Identidad comercial, moneda, cuentas bancarias y condiciones predeterminadas para cotizaciones y PDF."
      />

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="flex flex-wrap gap-2 border-b border-zinc-800/80 pb-3">
          {[
            { id: 'identidad', label: 'Identidad y Moneda', icon: Building2 },
            { id: 'banco', label: 'Datos Bancarios', icon: CreditCard },
            { id: 'comercial', label: 'Parámetros PDF e IVA', icon: FileText },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-blue-600/15 text-blue-300 border border-blue-500/30'
                    : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100 border border-transparent'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {activeTab === 'identidad' && (
          <section className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-5 sm:p-6 space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-300">Nombre Comercial</label>
                <Input
                  value={form.nombreComercial || ''}
                  onChange={(e) => updateField('nombreComercial', e.target.value)}
                  placeholder="SegurityMZ"
                  className="bg-zinc-950/80 border-zinc-800 text-zinc-100"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-300">Razón Social (Opcional)</label>
                <Input
                  value={form.razonSocial || ''}
                  onChange={(e) => updateField('razonSocial', e.target.value)}
                  placeholder="SegurityMZ Soluciones Tecnológicas S.A.S."
                  className="bg-zinc-950/80 border-zinc-800 text-zinc-100"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-300">NIT / RUT / Identificación Fiscal</label>
                <Input
                  value={form.identificacionFiscal || ''}
                  onChange={(e) => updateField('identificacionFiscal', e.target.value)}
                  placeholder="Ej: 901.234.567-8"
                  className="bg-zinc-950/80 border-zinc-800 text-zinc-100 font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-300">Moneda y Formato Regional</label>
                <select
                  value={`${form.moneda}|${form.locale}`}
                  onChange={(e) => {
                    const [moneda, locale] = e.target.value.split('|');
                    setForm((prev) => ({ ...prev, moneda, locale }));
                  }}
                  className="h-9 w-full rounded-lg border border-zinc-800 bg-zinc-950/80 px-3 text-sm text-zinc-100 focus:border-blue-500 focus:outline-none"
                >
                  {CURRENCY_PRESETS.map((p) => (
                    <option key={p.moneda} value={`${p.moneda}|${p.locale}`}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-300">Slogan / Especialidad</label>
              <Input
                value={form.slogan || ''}
                onChange={(e) => updateField('slogan', e.target.value)}
                placeholder="Seguridad Electrónica, CCTV e Instalaciones Profesionales"
                className="bg-zinc-950/80 border-zinc-800 text-zinc-100"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-300">Teléfono Comercial</label>
                <Input
                  value={form.telefono || ''}
                  onChange={(e) => updateField('telefono', e.target.value)}
                  className="bg-zinc-950/80 border-zinc-800 text-zinc-100 font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-300">WhatsApp</label>
                <Input
                  value={form.whatsapp || ''}
                  onChange={(e) => updateField('whatsapp', e.target.value)}
                  className="bg-zinc-950/80 border-zinc-800 text-zinc-100 font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-300">Correo Electrónico</label>
                <Input
                  type="email"
                  value={form.email || ''}
                  onChange={(e) => updateField('email', e.target.value)}
                  className="bg-zinc-950/80 border-zinc-800 text-zinc-100"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-300">Ciudad</label>
                <Input
                  value={form.ciudad || ''}
                  onChange={(e) => updateField('ciudad', e.target.value)}
                  placeholder="Ej: Medellín / Bogotá"
                  className="bg-zinc-950/80 border-zinc-800 text-zinc-100"
                />
              </div>

              <div className="md:col-span-2 space-y-1.5">
                <label className="text-xs font-medium text-zinc-300">Dirección Física</label>
                <Input
                  value={form.direccion || ''}
                  onChange={(e) => updateField('direccion', e.target.value)}
                  className="bg-zinc-950/80 border-zinc-800 text-zinc-100"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-medium text-zinc-300">Logo Empresarial (PDF y Documentos)</label>
              <FileUploadDropzone
                folder="empresa"
                value={form.logoUrl || ''}
                accept="image/jpeg,image/png,image/webp"
                helperText="PNG, JPG o WEBP recomendado sobre fondo transparente · Máx. 8 MB"
                compact
                onUploaded={(url) => updateField('logoUrl', url)}
                onClear={() => updateField('logoUrl', '')}
              />
              <Input
                value={form.logoUrl || ''}
                onChange={(e) => updateField('logoUrl', e.target.value)}
                placeholder="O pega una URL externa: https://..."
                className="bg-zinc-950/80 border-zinc-800 text-zinc-100 font-mono text-xs"
              />
            </div>
          </section>
        )}

        {activeTab === 'banco' && (
          <section className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-5 sm:p-6 space-y-4">
            <p className="text-xs text-zinc-400">
              Si completas estos campos, se mostrará automáticamente el bloque de medios de pago en el PDF de cotizaciones y cuentas de cobro.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-300">Banco / Entidad</label>
                <Input
                  value={form.banco || ''}
                  onChange={(e) => updateField('banco', e.target.value)}
                  placeholder="Ej: Bancolombia / Nequi / Banco de Chile"
                  className="bg-zinc-950/80 border-zinc-800 text-zinc-100"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-300">Tipo de Cuenta</label>
                <Input
                  value={form.tipoCuenta || ''}
                  onChange={(e) => updateField('tipoCuenta', e.target.value)}
                  placeholder="Ej: Ahorros / Corriente"
                  className="bg-zinc-950/80 border-zinc-800 text-zinc-100"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-300">Número de Cuenta</label>
                <Input
                  value={form.numeroCuenta || ''}
                  onChange={(e) => updateField('numeroCuenta', e.target.value)}
                  placeholder="Ej: 123-456789-00"
                  className="bg-zinc-950/80 border-zinc-800 text-zinc-100 font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-300">Titular de la Cuenta</label>
                <Input
                  value={form.titularCuenta || ''}
                  onChange={(e) => updateField('titularCuenta', e.target.value)}
                  className="bg-zinc-950/80 border-zinc-800 text-zinc-100"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-300">Documento / NIT del Titular</label>
                <Input
                  value={form.documentoTitular || ''}
                  onChange={(e) => updateField('documentoTitular', e.target.value)}
                  className="bg-zinc-950/80 border-zinc-800 text-zinc-100 font-mono"
                />
              </div>
            </div>
          </section>
        )}

        {activeTab === 'comercial' && (
          <section className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-5 sm:p-6 space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-300">Manejo de IVA por Defecto</label>
                <select
                  value={form.ivaModoDefault || 'INCLUIDO'}
                  onChange={(e) => updateField('ivaModoDefault', e.target.value as CotizacionIvaModo)}
                  className="h-9 w-full rounded-lg border border-zinc-800 bg-zinc-950/80 px-3 text-sm text-zinc-100 focus:border-blue-500 focus:outline-none"
                >
                  <option value="INCLUIDO">IVA Incluido en precios</option>
                  <option value="DISCRIMINADO">Discriminar (+ % IVA al subtotal)</option>
                  <option value="EXENTO">Exento / No responsable de IVA</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-300">% IVA por Defecto</label>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  step="0.5"
                  value={form.porcentajeIvaDefault ?? 19}
                  onChange={(e) => updateField('porcentajeIvaDefault', Number(e.target.value) || 0)}
                  className="bg-zinc-950/80 border-zinc-800 text-zinc-100 font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-300">Validez de Oferta (Días)</label>
                <Input
                  type="number"
                  min={1}
                  max={365}
                  value={form.validezDiasDefault ?? 15}
                  onChange={(e) => updateField('validezDiasDefault', Number(e.target.value) || 15)}
                  className="bg-zinc-950/80 border-zinc-800 text-zinc-100 font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-300">Forma de Pago Predeterminada</label>
                <Input
                  value={form.formaPagoDefault || ''}
                  onChange={(e) => updateField('formaPagoDefault', e.target.value)}
                  className="bg-zinc-950/80 border-zinc-800 text-zinc-100"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-300">Tiempo de Ejecución Estimado</label>
                <Input
                  value={form.tiempoEjecucionDefault || ''}
                  onChange={(e) => updateField('tiempoEjecucionDefault', e.target.value)}
                  className="bg-zinc-950/80 border-zinc-800 text-zinc-100"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-300">Texto de Garantía Predeterminado</label>
              <Textarea
                rows={2}
                value={form.garantiaDefault || ''}
                onChange={(e) => updateField('garantiaDefault', e.target.value)}
                className="bg-zinc-950/80 border-zinc-800 text-zinc-100 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-zinc-800/70">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-300">Nombre del Asesor / Firmante</label>
                <Input
                  value={form.nombreAsesorDefault || ''}
                  onChange={(e) => updateField('nombreAsesorDefault', e.target.value)}
                  className="bg-zinc-950/80 border-zinc-800 text-zinc-100"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-300">Cargo del Firmante</label>
                <Input
                  value={form.cargoAsesorDefault || ''}
                  onChange={(e) => updateField('cargoAsesorDefault', e.target.value)}
                  className="bg-zinc-950/80 border-zinc-800 text-zinc-100"
                />
              </div>
            </div>
          </section>
        )}

        <div className="flex justify-end">
          <Button
            type="submit"
            disabled={saving}
            className="h-10 bg-blue-600 hover:bg-blue-500 text-white px-5 font-medium gap-2 cursor-pointer"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Guardando...' : 'Guardar Configuración'}
          </Button>
        </div>
      </form>
    </div>
  );
}
