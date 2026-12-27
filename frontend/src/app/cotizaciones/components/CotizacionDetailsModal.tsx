import React, { useRef, useEffect, useState, forwardRef } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import {
  Printer,
  FileText,
  Mail,
  Phone,
  MapPin,
  Wrench,
  Edit2,
  MessageCircle,
  CreditCard,
  Share2,
} from 'lucide-react';
import { Cotizacion } from '@/services/cotizaciones.service';
import { EmpresaConfig } from '@/services/empresa.service';
import { useEmpresa } from '@/context/EmpresaContext';
import { formatCurrency as sharedFormatCurrency } from '@/lib/utils';
import { useIsMounted } from '@/hooks/useIsMounted';
import { exportElementToPdf } from '@/lib/pdf-export';

interface CotizacionDetailsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  cotizacion: Cotizacion | null;
}

export const PAGE_MARGIN_MM = 10;
const LETTER_HEIGHT_MM = 279.4;
const MM_TO_PX = 3.7795275591;
const PRINTABLE_HEIGHT_MM = LETTER_HEIGHT_MM - PAGE_MARGIN_MM * 2;
const MAX_ITEMS_SINGLE_PAGE = 15;

export function fitDocumentToOnePage(
  wrapperEl: HTMLElement | null,
  contentEl: HTMLElement | null,
  itemCount: number
) {
  if (!wrapperEl || !contentEl) return;

  contentEl.style.transform = 'none';
  contentEl.style.width = '100%';
  contentEl.style.minHeight = '0';
  wrapperEl.style.height = 'auto';
  wrapperEl.style.overflow = 'visible';

  if (itemCount > MAX_ITEMS_SINGLE_PAGE) {
    contentEl.style.minHeight = '';
    return;
  }

  const availableHeightPx = PRINTABLE_HEIGHT_MM * MM_TO_PX;
  const safeHeightPx = availableHeightPx * 0.92;
  const naturalHeight = contentEl.scrollHeight;

  if (naturalHeight <= 0) {
    contentEl.style.minHeight = '';
    return;
  }

  const rawScale = safeHeightPx / naturalHeight;
  const scale = Math.min(Math.max(rawScale, 0.3), 1);

  const applyScale = (s: number) => {
    if (s < 1) {
      contentEl.style.transform = `scale(${s})`;
      contentEl.style.transformOrigin = 'top left';
      contentEl.style.width = `${100 / s}%`;
      wrapperEl.style.height = `${naturalHeight * s}px`;
      wrapperEl.style.overflow = 'hidden';
      contentEl.style.minHeight = '0';
    } else {
      contentEl.style.transform = 'none';
      contentEl.style.width = '100%';
      wrapperEl.style.height = 'auto';
      wrapperEl.style.overflow = 'visible';
      contentEl.style.minHeight = '';
    }
  };

  applyScale(scale);

  if (scale < 1) {
    const renderedHeight = contentEl.getBoundingClientRect().height;
    if (renderedHeight > safeHeightPx) {
      const correction = safeHeightPx / renderedHeight;
      const finalScale = Math.max(Math.min(scale * correction, 1), 0.25);
      applyScale(finalScale);
    }
  }
}

export function buildWhatsAppQuoteUrl(cotizacion: Cotizacion, empresa?: EmpresaConfig): string {
  const rawPhone = (cotizacion.cliente?.telefono || '').replace(/\D/g, '');
  const totalNum = Number(cotizacion.total) || 0;
  const abonadoNum = (cotizacion.abonos || []).reduce((s, a) => s + (Number(a.monto) || 0), 0);
  const saldoNum = Math.max(0, totalNum - abonadoNum);
  const totalFormatted = sharedFormatCurrency(totalNum);
  const companyName = empresa?.nombreComercial || 'SegurityMZ';
  const abonoText =
    abonadoNum > 0
      ? ` (Abonado: ${sharedFormatCurrency(abonadoNum)}, Saldo pendiente: ${sharedFormatCurrency(saldoNum)})`
      : '';
  const text = encodeURIComponent(
    `Hola ${cotizacion.cliente?.nombre || ''}, te compartimos la propuesta ${cotizacion.folio} de ${companyName} por un total de ${totalFormatted}${abonoText}. Quedamos atentos a cualquier inquietud.`
  );
  return rawPhone ? `https://wa.me/${rawPhone}?text=${text}` : `https://wa.me/?text=${text}`;
}

interface InvoiceDocumentProps {
  cotizacion: Cotizacion;
  empresa: EmpresaConfig;
  formatCurrency: (amount: number | string) => string;
  formatDate: (dateString: string) => string;
  getExpirationDate: (dateString: string, validityDays: number) => string;
}

const DOC_TYPE_TITLE: Record<string, string> = {
  COTIZACION: 'COTIZACIÓN COMERCIAL',
  PROFORMA: 'FACTURA PROFORMA',
  CUENTA_COBRO: 'CUENTA DE COBRO',
};

const ESTADO_LABELS: Record<string, string> = {
  BORRADOR: 'Borrador',
  ENVIADA: 'Enviada al Cliente',
  APROBADA: 'Aprobada',
  RECHAZADA: 'Rechazada',
  VENCIDA: 'Vencida',
};

export const InvoiceDocument = forwardRef<HTMLDivElement, InvoiceDocumentProps>(
  function InvoiceDocument(
    { cotizacion, empresa, formatCurrency, formatDate, getExpirationDate },
    ref
  ) {
    const validityDays = cotizacion.validezDias ?? empresa.validezDiasDefault ?? 15;
    const formaPago =
      cotizacion.formaPago || empresa.formaPagoDefault || '50% anticipo / 50% contra entrega.';
    const tiempoEjecucion =
      cotizacion.tiempoEjecucion || empresa.tiempoEjecucionDefault || '2 a 3 días hábiles.';
    const garantiaTexto =
      cotizacion.garantiaTexto ||
      empresa.garantiaDefault ||
      '12 meses de garantía directa por defectos de fábrica e instalación.';

    const ivaModo = cotizacion.ivaModo || empresa.ivaModoDefault || 'INCLUIDO';
    const porcentajeIva = Number(cotizacion.porcentajeIva ?? 0);
    const impuesto = Number(cotizacion.impuesto ?? 0);

    let equiposSubtotal = 0;
    let serviciosSubtotal = 0;
    for (const det of cotizacion.detalles) {
      const val = Number(det.subtotal);
      if (det.tipo === 'PRODUCTO') equiposSubtotal += val;
      else serviciosSubtotal += val;
    }

    const hasBankInfo = Boolean(empresa.banco && empresa.numeroCuenta);
    const docTitle = DOC_TYPE_TITLE[cotizacion.tipoDocumento || 'COTIZACION'] || 'COTIZACIÓN COMERCIAL';
    const abonos = cotizacion.abonos || [];
    const totalNum = Number(cotizacion.total) || 0;
    const totalAbonado = abonos.reduce((sum, a) => sum + (Number(a.monto) || 0), 0);
    const saldoPendiente = Math.max(0, totalNum - totalAbonado);

    return (
      <div
        ref={ref}
        id="quotation-pdf-document"
        className="mx-auto w-[780px] min-w-[780px] print:w-full print:min-w-0 max-w-[215.9mm] bg-white text-slate-900 shadow-2xl print:shadow-none border border-slate-200 print:border-0 overflow-hidden print:flex print:flex-col print:min-h-[259.4mm]"
      >
        {/* Franja superior corporativa */}
        <div className="h-1.5 w-full bg-gradient-to-r from-slate-900 via-blue-700 to-slate-900" />

        <div className="p-7 print:p-5 space-y-5 print:space-y-4 leading-snug flex-1 flex flex-col">
          {/* CABECERA CORPORATIVA PRINT-FRIENDLY (Siempre 2 columnas como PC) */}
          <div className="flex flex-row justify-between items-start gap-4 border-b border-slate-200 pb-4">
            <div className="flex items-start gap-3.5 min-w-0">
              {empresa.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={empresa.logoUrl}
                  alt={empresa.nombreComercial}
                  className="h-12 w-12 rounded-lg object-contain border border-slate-200 bg-white p-1 shrink-0"
                />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src="/images/logo1.svg"
                  alt={empresa.nombreComercial || 'SegurityMZ'}
                  className="h-12 w-12 object-contain shrink-0"
                />
              )}

              <div className="min-w-0 space-y-0.5">
                {!empresa.logoUrl && (!empresa.nombreComercial || empresa.nombreComercial === 'SegurityMZ') ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src="/images/logo2.svg"
                    alt="SegurityMZ Quotes & Systems"
                    className="h-9 w-auto object-contain object-left -ml-1"
                  />
                ) : (
                  <h1 className="text-xl font-bold tracking-tight text-slate-900 leading-tight">
                    {empresa.nombreComercial || 'SegurityMZ'}
                  </h1>
                )}
                {empresa.razonSocial && (
                  <p className="text-[11px] font-medium text-slate-600">{empresa.razonSocial}</p>
                )}
                {empresa.slogan && (
                  <p className="text-[11px] text-slate-500">{empresa.slogan}</p>
                )}
                <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[10px] text-slate-600 pt-1 font-mono">
                  {empresa.identificacionFiscal && (
                    <span>NIT/RUT: {empresa.identificacionFiscal}</span>
                  )}
                  {empresa.telefono && (
                    <span className="inline-flex items-center gap-1">
                      <Phone className="h-2.5 w-2.5 text-slate-400" />
                      {empresa.telefono}
                    </span>
                  )}
                  {empresa.email && (
                    <span className="inline-flex items-center gap-1">
                      <Mail className="h-2.5 w-2.5 text-slate-400" />
                      {empresa.email}
                    </span>
                  )}
                  {(empresa.ciudad || empresa.direccion) && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-2.5 w-2.5 text-slate-400" />
                      {[empresa.direccion, empresa.ciudad].filter(Boolean).join(', ')}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Caja de Folio */}
            <div className="rounded-lg border border-slate-300 bg-slate-50 px-4 py-2.5 text-right min-w-[190px] shrink-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-blue-700">
                {docTitle}
              </p>
              <p className="text-lg font-mono font-bold text-slate-900 tracking-tight">
                #{cotizacion.folio}
              </p>
              <div className="mt-1 space-y-0.5 text-[10px] text-slate-600">
                <p>
                  Emisión: <strong className="text-slate-900">{formatDate(cotizacion.fecha)}</strong>
                </p>
                <p>
                  Vigencia: <strong className="text-slate-900">{getExpirationDate(cotizacion.fecha, validityDays)}</strong>
                </p>
              </div>
            </div>
          </div>

          {/* CLIENTE Y SITIO DEL PROYECTO (Siempre 2 columnas como PC) */}
          <div className="grid grid-cols-2 gap-3.5">
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 space-y-1">
              <p className="text-[9px] font-bold uppercase tracking-wider text-slate-500">
                Cliente / Titular
              </p>
              <p className="text-sm font-bold text-slate-900">
                {cotizacion.cliente?.nombre || 'Cliente General'}
              </p>
              <div className="space-y-0.5 text-[11px] text-slate-700 font-mono">
                {cotizacion.cliente?.identificacion && (
                  <p>
                    <span className="font-sans text-slate-500">Doc/NIT:</span>{' '}
                    {cotizacion.cliente.identificacion}
                  </p>
                )}
                {cotizacion.cliente?.telefono && (
                  <p>
                    <span className="font-sans text-slate-500">Tel:</span>{' '}
                    {cotizacion.cliente.telefono}
                  </p>
                )}
                {cotizacion.cliente?.email && (
                  <p>
                    <span className="font-sans text-slate-500">Email:</span>{' '}
                    {cotizacion.cliente.email}
                  </p>
                )}
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 space-y-1">
              <p className="text-[9px] font-bold uppercase tracking-wider text-slate-500">
                Lugar de Ejecución y Estado
              </p>
              <p className="text-xs font-semibold text-slate-900">
                {cotizacion.cliente?.direccion || 'Dirección por confirmar'}
              </p>
              <div className="pt-1 space-y-1 text-[11px] text-slate-600">
                <p>
                  Estado:{' '}
                  <span className="inline-block rounded border border-slate-300 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-800">
                    {ESTADO_LABELS[cotizacion.estado] || cotizacion.estado}
                  </span>
                </p>
                <p>
                  Ejecución estimada: <strong className="text-slate-800">{tiempoEjecucion}</strong>
                </p>
              </div>
            </div>
          </div>

          <div className="print:flex-1" />

          {/* TABLA DE ÍTEMS (SIN TRUNCAR DESCRIPCIONES) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              <span>Detalle de Equipos y Servicios</span>
              <span className="font-mono">{cotizacion.detalles.length} ítem(s)</span>
            </div>

            <div className="rounded-lg border border-slate-300 overflow-hidden">
              <table className="w-full table-fixed text-left text-[11px]">
                <colgroup>
                  <col className="w-[6%]" />
                  <col className="w-[10%]" />
                  <col className="w-[44%]" />
                  <col className="w-[9%]" />
                  <col className="w-[15%]" />
                  <col className="w-[16%]" />
                </colgroup>
                <thead className="bg-slate-100 text-slate-700 border-b border-slate-300 text-[10px] font-bold uppercase tracking-wider">
                  <tr>
                    <th className="py-2.5 px-2 text-center">#</th>
                    <th className="py-2.5 px-2">Tipo</th>
                    <th className="py-2.5 px-2.5">Concepto y Especificación Técnica</th>
                    <th className="py-2.5 px-2 text-center">Cant.</th>
                    <th className="py-2.5 px-2.5 text-right">V. Unitario</th>
                    <th className="py-2.5 px-2.5 text-right">Subtotal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {cotizacion.detalles.map((item, index) => {
                    const techParts = [
                      item.producto?.codigoInterno ? `SKU: ${item.producto.codigoInterno}` : null,
                      item.producto?.marca?.nombre || null,
                      item.producto?.modelo || null,
                      item.producto?.garantiaMeses
                        ? `Garantía ${item.producto.garantiaMeses}m`
                        : null,
                    ].filter(Boolean);

                    return (
                      <tr
                        key={index}
                        className={`${index % 2 === 1 ? 'bg-slate-50/60' : 'bg-white'} print:break-inside-avoid`}
                      >
                        <td className="py-2 px-2 text-center font-mono text-[10px] text-slate-500 align-top">
                          {index + 1}
                        </td>
                        <td className="py-2 px-2 align-top">
                          <span
                            className={`inline-block rounded px-1.5 py-0.5 text-[8px] font-bold uppercase border ${
                              item.tipo === 'PRODUCTO'
                                ? 'bg-blue-50 text-blue-800 border-blue-200'
                                : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            }`}
                          >
                            {item.tipo === 'PRODUCTO' ? 'EQUIPO' : 'SERV'}
                          </span>
                        </td>
                        <td className="py-2 px-2.5 align-top space-y-0.5">
                          <div className="font-semibold text-slate-900 break-words">
                            {item.nombre}
                          </div>
                          {techParts.length > 0 && (
                            <div className="text-[9.5px] font-mono text-slate-500">
                              {techParts.join(' · ')}
                            </div>
                          )}
                          {item.descripcion && (
                            <p className="text-[10px] text-slate-600 leading-snug whitespace-pre-wrap break-words">
                              {item.descripcion}
                            </p>
                          )}
                        </td>
                        <td className="py-2 px-2 text-center font-mono font-semibold text-slate-900 align-top tabular-nums">
                          {item.cantidad}
                        </td>
                        <td className="py-2 px-2.5 text-right font-mono text-slate-700 align-top tabular-nums">
                          {formatCurrency(item.precioUnit)}
                        </td>
                        <td className="py-2 px-2.5 text-right font-mono font-bold text-slate-900 align-top tabular-nums">
                          {formatCurrency(item.subtotal)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* CONDICIONES + DATOS BANCARIOS + RESUMEN ECONÓMICO */}
          <div className="grid grid-cols-12 gap-4 items-start">
            <div className="col-span-7 space-y-2.5">
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-[10px] space-y-1.5">
                <p className="text-[9px] font-bold uppercase tracking-wider text-slate-700">
                  Condiciones Comerciales y Garantía
                </p>
                <ul className="space-y-1 text-slate-700">
                  <li>
                    <strong>Garantía:</strong> {garantiaTexto}
                  </li>
                  <li>
                    <strong>Validez de oferta:</strong> {validityDays} días calendario desde su emisión.
                  </li>
                  <li>
                    <strong>Forma de pago:</strong> {formaPago}
                  </li>
                </ul>

                {cotizacion.observaciones && (
                  <div className="pt-1.5 border-t border-slate-200">
                    <p className="text-[9px] font-bold uppercase text-slate-500 mb-0.5">
                      Observaciones y Alcance:
                    </p>
                    <p className="text-[10px] text-slate-800 whitespace-pre-wrap leading-snug">
                      {cotizacion.observaciones}
                    </p>
                  </div>
                )}
              </div>

              {hasBankInfo && (
                <div className="rounded-lg border border-slate-200 bg-white p-3 text-[10px] space-y-1">
                  <p className="text-[9px] font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1">
                    <CreditCard className="h-3 w-3 text-blue-700" />
                    Datos para Transferencia / Pago
                  </p>
                  <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-slate-700 font-mono text-[10px]">
                    <span>
                      <strong className="font-sans">Banco:</strong> {empresa.banco}
                    </span>
                    {empresa.tipoCuenta && (
                      <span>
                        <strong className="font-sans">Tipo:</strong> {empresa.tipoCuenta}
                      </span>
                    )}
                    <span>
                      <strong className="font-sans">Cuenta:</strong> {empresa.numeroCuenta}
                    </span>
                    {empresa.titularCuenta && (
                      <span>
                        <strong className="font-sans">Titular:</strong> {empresa.titularCuenta}
                      </span>
                    )}
                    {empresa.documentoTitular && (
                      <span className="col-span-2">
                        <strong className="font-sans">NIT/CC:</strong> {empresa.documentoTitular}
                      </span>
                    )}
                  </div>
                </div>
              )}
              {abonos.length > 0 && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50/40 p-3 text-[10px] space-y-1.5 print:break-inside-avoid">
                  <div className="flex items-center justify-between border-b border-emerald-200/80 pb-1">
                    <p className="text-[9px] font-bold uppercase tracking-wider text-emerald-800">
                      Detalle de Abonos y Anticipos
                    </p>
                    <span className="font-mono text-[9.5px] font-bold text-emerald-800">
                      Total Abonado: {formatCurrency(totalAbonado)}
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {abonos.map((abono, idx) => (
                      <div
                        key={abono.id || idx}
                        className="flex items-start justify-between gap-2 text-slate-700"
                      >
                        <div className="min-w-0">
                          <div className="font-medium">
                            {formatDate(abono.fecha)} · {abono.metodoPago}
                            {abono.referencia ? ` (Ref: ${abono.referencia})` : ''}
                          </div>
                          {abono.notas && (
                            <p className="text-[9.5px] text-slate-600 leading-snug break-words">
                              {abono.notas}
                            </p>
                          )}
                        </div>
                        <span className="font-mono font-semibold text-emerald-700 tabular-nums shrink-0">
                          {formatCurrency(abono.monto)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="col-span-5 rounded-lg border border-slate-300 bg-slate-50 p-3.5 space-y-2">
              <p className="text-[9px] font-bold uppercase tracking-wider text-slate-600 border-b border-slate-200 pb-1">
                Resumen Económico
              </p>

              <div className="space-y-1 text-[11px]">
                {equiposSubtotal > 0 && serviciosSubtotal > 0 && (
                  <>
                    <div className="flex justify-between text-slate-500 text-[10px]">
                      <span>Equipos y hardware:</span>
                      <span className="font-mono tabular-nums">{formatCurrency(equiposSubtotal)}</span>
                    </div>
                    <div className="flex justify-between text-slate-500 text-[10px]">
                      <span>Instalación y servicios:</span>
                      <span className="font-mono tabular-nums">{formatCurrency(serviciosSubtotal)}</span>
                    </div>
                  </>
                )}

                <div className="flex justify-between text-slate-700 pt-1">
                  <span>Subtotal neto:</span>
                  <span className="font-mono font-semibold tabular-nums">
                    {formatCurrency(cotizacion.subtotal)}
                  </span>
                </div>

                {Number(cotizacion.descuento) > 0 && (
                  <div className="flex justify-between text-amber-700 font-medium">
                    <span>Descuento:</span>
                    <span className="font-mono tabular-nums">
                      - {formatCurrency(cotizacion.descuento)}
                    </span>
                  </div>
                )}

                {ivaModo === 'DISCRIMINADO' && (
                  <div className="flex justify-between text-slate-700">
                    <span>IVA ({porcentajeIva}%):</span>
                    <span className="font-mono font-semibold tabular-nums">
                      {formatCurrency(impuesto)}
                    </span>
                  </div>
                )}
              </div>

              <div className="pt-2 border-t border-slate-300">
                <div className="rounded-lg border-2 border-slate-900 bg-white px-3 py-2.5 flex items-center justify-between gap-2">
                  <div>
                    <span className="block text-[9px] font-bold uppercase tracking-wider text-slate-500">
                      Total a Pagar
                    </span>
                    <span className="block text-[9px] text-slate-500">
                      {ivaModo === 'DISCRIMINADO'
                        ? `Incluye IVA ${porcentajeIva}%`
                        : ivaModo === 'EXENTO'
                        ? 'No responsable de IVA'
                        : 'IVA Incluido'}
                    </span>
                  </div>
                  <span className="font-mono text-lg font-black text-slate-900 tabular-nums whitespace-nowrap">
                    {formatCurrency(cotizacion.total)}
                  </span>
                </div>

                {abonos.length > 0 && (
                  <div className="mt-2 rounded-lg border border-slate-200 bg-white px-3 py-2 space-y-1 text-[10.5px]">
                    <div className="flex justify-between text-emerald-700 font-semibold">
                      <span>Total Abonado ({abonos.length}):</span>
                      <span className="font-mono tabular-nums">- {formatCurrency(totalAbonado)}</span>
                    </div>
                    <div className="flex justify-between border-t border-slate-200 pt-1 font-bold text-slate-900">
                      <span>{saldoPendiente <= 0 ? 'Estado de Pago:' : 'Saldo Pendiente:'}</span>
                      <span
                        className={`font-mono tabular-nums ${
                          saldoPendiente <= 0 ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {saldoPendiente <= 0 ? 'PAGADO 100%' : formatCurrency(saldoPendiente)}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="print:flex-1" />

          {/* BLOQUE DE FIRMAS SIMÉTRICO */}
          <div className="grid grid-cols-2 gap-8 pt-4 border-t border-slate-200 print:break-inside-avoid">
            <div className="text-center">
              <div className="h-12 border-b border-slate-400 mx-4 mb-1.5" />
              <p className="text-[10px] font-bold uppercase text-slate-900">
                {empresa.nombreAsesorDefault || empresa.nombreComercial || 'Asesor Autorizado'}
              </p>
              <p className="text-[9px] text-slate-500">
                {empresa.cargoAsesorDefault || 'Representante Técnico y Comercial'}
              </p>
            </div>

            <div className="text-center">
              <div className="h-12 border-b border-slate-400 mx-4 mb-1.5" />
              <p className="text-[10px] font-bold uppercase text-slate-900">
                Aceptación del Cliente
              </p>
              <p className="text-[9px] text-slate-500">
                Nombre / CC o NIT / Fecha de aprobación
              </p>
            </div>
          </div>

          {/* PIE DE PÁGINA */}
          <div className="text-center pt-1">
            <p className="text-[9px] text-slate-400 font-mono">
              {empresa.nombreComercial || 'SegurityMZ'} · Propuesta #{cotizacion.folio}
              {empresa.whatsapp ? ` · WhatsApp: ${empresa.whatsapp}` : ''}
            </p>
          </div>
        </div>
      </div>
    );
  }
);

export function CotizacionDetailsModal({
  open,
  onOpenChange,
  cotizacion,
}: CotizacionDetailsModalProps) {
  const { empresa } = useEmpresa();
  const printRef = useRef<HTMLDivElement>(null);
  const printWrapperRef = useRef<HTMLDivElement>(null);
  const mounted = useIsMounted();
  const [exportingPdf, setExportingPdf] = useState(false);

  useEffect(() => {
    const itemCount = cotizacion?.detalles?.length ?? 0;
    const originalTitle = document.title;

    const handleBeforePrint = () => {
      if (cotizacion) {
        document.title = `${cotizacion.folio} - ${cotizacion.cliente?.nombre || 'Cliente'}`;
      }
      fitDocumentToOnePage(printWrapperRef.current, printRef.current, itemCount);
    };

    const handleAfterPrint = () => {
      document.title = originalTitle;
      if (printRef.current) {
        printRef.current.style.transform = 'none';
        printRef.current.style.width = '100%';
        printRef.current.style.minHeight = '';
      }
      if (printWrapperRef.current) {
        printWrapperRef.current.style.height = 'auto';
        printWrapperRef.current.style.overflow = 'visible';
      }
    };

    window.addEventListener('beforeprint', handleBeforePrint);
    window.addEventListener('afterprint', handleAfterPrint);

    const mediaQueryList = window.matchMedia ? window.matchMedia('print') : null;
    const handleMediaChange = (e: MediaQueryListEvent) => {
      if (e.matches) handleBeforePrint();
    };
    mediaQueryList?.addEventListener?.('change', handleMediaChange);

    return () => {
      document.title = originalTitle;
      window.removeEventListener('beforeprint', handleBeforePrint);
      window.removeEventListener('afterprint', handleAfterPrint);
      mediaQueryList?.removeEventListener?.('change', handleMediaChange);
    };
  }, [cotizacion, open]);

  if (!cotizacion) return null;

  const formatDate = (dateString: string) =>
    new Date(dateString).toLocaleDateString(empresa.locale || 'es-CO', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });

  const getExpirationDate = (dateString: string, validityDays: number) => {
    const d = new Date(dateString);
    d.setDate(d.getDate() + validityDays);
    return d.toLocaleDateString(empresa.locale || 'es-CO', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
  };

  const handlePrintPDF = () => {
    document.title = `${cotizacion.folio} - ${cotizacion.cliente?.nombre || 'Cliente'}`;
    fitDocumentToOnePage(printWrapperRef.current, printRef.current, cotizacion.detalles.length);
    window.print();
  };

  const handleExportPdf = async () => {
    if (!printRef.current) return;
    setExportingPdf(true);
    try {
      const outcome = await exportElementToPdf({
        element: printRef.current,
        filename: `${cotizacion.folio}-${(cotizacion.cliente?.nombre || 'Cliente').replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`,
        shareTitle: `Cotización ${cotizacion.folio}`,
        shareText: `Cotización ${cotizacion.folio} - ${empresa.nombreComercial || 'SegurityMZ'}`,
      });
      if (outcome === 'downloaded') {
        toast.success('PDF descargado correctamente');
      }
    } catch {
      toast.error('No se pudo generar el PDF');
    } finally {
      setExportingPdf(false);
    }
  };

  const invoiceProps: InvoiceDocumentProps = {
    cotizacion,
    empresa,
    formatCurrency: sharedFormatCurrency,
    formatDate,
    getExpirationDate,
  };

  return (
    <>
      <style>{`
        @media print {
          @page {
            size: letter;
            margin: ${PAGE_MARGIN_MM}mm;
          }
          html, body {
            background: #ffffff !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
            height: auto !important;
            overflow: visible !important;
          }
          body > *:not(#quotation-print-area) {
            display: none !important;
          }
          #quotation-print-area {
            display: block !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
          }
        }
      `}</style>

      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-[900px] border-zinc-800 bg-zinc-950 text-zinc-100 max-h-[90dvh] sm:max-h-[92vh] overflow-y-auto p-0 pt-2 sm:pt-0 pb-[env(safe-area-inset-bottom)] sm:pb-0 print:hidden">
          <DialogHeader className="p-3.5 bg-zinc-900 border-b border-zinc-800 flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-2.5">
            <DialogTitle className="text-white text-sm flex items-center gap-2 pr-10 sm:pr-0">
              <FileText className="h-4 w-4 text-blue-400 shrink-0" />
              <span className="truncate">Vista Previa · #{cotizacion.folio}</span>
            </DialogTitle>
            <div className="flex flex-wrap items-center gap-2 sm:pr-8">
              <a
                href={buildWhatsAppQuoteUrl(cotizacion, empresa)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-600/15 px-2.5 text-xs font-medium text-emerald-300 hover:bg-emerald-600/25 transition-colors"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                WhatsApp
              </a>
              {!cotizacion.deletedAt && (
                <Link
                  href={`/cotizaciones/${cotizacion.id}/editar`}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800/80 px-2.5 text-xs font-medium text-zinc-200 hover:bg-zinc-700 transition-colors"
                >
                  <Edit2 className="h-3.5 w-3.5" />
                  Editar
                </Link>
              )}
              {cotizacion.estado === 'APROBADA' &&
                !(cotizacion.ordenTrabajo && !cotizacion.ordenTrabajo.deletedAt) &&
                !cotizacion.deletedAt && (
                  <Link
                    href={`/ordenes-trabajo?cotizacionId=${cotizacion.id}`}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-blue-500/30 bg-blue-600/15 px-2.5 text-xs font-medium text-blue-300 hover:bg-blue-600/25 transition-colors"
                  >
                    <Wrench className="h-3.5 w-3.5" />
                    Generar OT
                  </Link>
                )}
              <Button
                variant="outline"
                size="sm"
                disabled={exportingPdf}
                onClick={handleExportPdf}
                className="border-zinc-700 bg-zinc-800/80 hover:bg-zinc-700 text-zinc-100 text-xs h-8 px-3 gap-1.5 font-medium cursor-pointer"
              >
                <Share2 className="h-3.5 w-3.5" />
                {exportingPdf ? 'Generando...' : 'Enviar / PDF'}
              </Button>
              <Button
                variant="default"
                size="sm"
                onClick={handlePrintPDF}
                className="bg-blue-600 hover:bg-blue-500 text-white shadow-sm text-xs h-8 px-3 gap-1.5 font-medium cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" />
                Imprimir
              </Button>
            </div>
          </DialogHeader>

          <div className="min-w-0 w-full p-3 sm:p-6 bg-zinc-950 overflow-x-auto">
            <InvoiceDocument {...invoiceProps} />
          </div>
        </DialogContent>
      </Dialog>

      {mounted &&
        open &&
        createPortal(
          <div id="quotation-print-area" className="hidden print:block bg-white">
            <div ref={printWrapperRef}>
              <InvoiceDocument ref={printRef} {...invoiceProps} />
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
