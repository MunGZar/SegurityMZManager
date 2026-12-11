import React from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { OrdenTrabajo } from '@/services/ordenes-trabajo.service';
import { Modal } from '@/components/shared/Modal';
import { Button } from '@/components/ui/button';
import {
  Printer,
  Calendar,
  Clock,
  MapPin,
  ShieldCheck,
  Server,
  User,
  Camera,
  CheckSquare,
  ExternalLink,
} from 'lucide-react';
import { formatLongDate } from '@/lib/utils';
import { useIsMounted } from '@/hooks/useIsMounted';

interface OrdenDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  orden: OrdenTrabajo | null;
}

function WorkOrderDocument({ orden }: { orden: OrdenTrabajo }) {
  return (
    <div
      id="work-order-pdf-document"
      className="bg-zinc-950 print:bg-white p-6 print:p-2 rounded-xl print:rounded-none border border-zinc-800 print:border-0 space-y-5 text-zinc-300 print:text-slate-900"
    >
      {/* Header & Logo */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-zinc-800 print:border-slate-300 pb-4 gap-4">
        <div>
          <h2 className="text-lg font-bold text-white print:text-slate-900 tracking-tight flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-blue-500 print:text-slate-900" />
            SegurityMZ Manager
          </h2>
          <p className="text-xs text-zinc-400 print:text-slate-600">
            Sistemas de Seguridad Electrónica & CCTV
          </p>
        </div>
        <div className="sm:text-right font-mono">
          <span className="inline-block px-3 py-1 bg-blue-950/60 print:bg-slate-900 text-blue-300 print:text-white rounded font-bold text-xs border border-blue-500/30 print:border-slate-900">
            ORDEN DE TRABAJO: {orden.folio}
          </span>
          <p className="text-[11px] text-zinc-400 print:text-slate-600 mt-1">
            Ref. Cotización: <strong className="text-white print:text-slate-900">#{orden.cotizacion?.folio}</strong>
          </p>
        </div>
      </div>

      {/* Información del Cliente & Programación */}
      <div className="grid grid-cols-1 md:grid-cols-2 print:grid-cols-2 gap-4 p-4 rounded-lg bg-zinc-900/70 print:bg-slate-50 border border-zinc-800 print:border-slate-200 text-xs">
        <div className="space-y-1">
          <h4 className="font-semibold text-white print:text-slate-900 text-sm flex items-center gap-1.5">
            <User className="h-4 w-4 text-blue-400 print:text-slate-700" /> Cliente / Titular
          </h4>
          <p className="font-semibold text-zinc-200 print:text-slate-900">{orden.cliente?.nombre}</p>
          {orden.cliente?.identificacion && (
            <p className="text-zinc-400 print:text-slate-600">ID: {orden.cliente.identificacion}</p>
          )}
          {orden.cliente?.telefono && (
            <p className="text-zinc-400 print:text-slate-600">Tel: {orden.cliente.telefono}</p>
          )}
          {orden.cliente?.email && (
            <p className="text-zinc-400 print:text-slate-600">Email: {orden.cliente.email}</p>
          )}
        </div>

        <div className="space-y-1 border-t md:border-t-0 md:border-l print:border-t-0 print:border-l border-zinc-800 print:border-slate-200 pt-2 md:pt-0 md:pl-4 print:pt-0 print:pl-4">
          <h4 className="font-semibold text-white print:text-slate-900 text-sm flex items-center gap-1.5">
            <MapPin className="h-4 w-4 text-emerald-400 print:text-slate-700" /> Programación y Ubicación
          </h4>
          <p className="text-zinc-200 print:text-slate-800">
            <strong>Dirección:</strong> {orden.direccion || orden.cliente?.direccion || 'No especificada'}
          </p>
          <p className="text-zinc-200 print:text-slate-800 flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 text-blue-400 print:text-slate-600" />
            <strong>Fecha:</strong> {formatLongDate(orden.fechaProgramada)}
          </p>
          {orden.horaProgramada && (
            <p className="text-zinc-300 print:text-slate-800 flex items-center gap-1.5 font-mono">
              <Clock className="h-3.5 w-3.5 text-amber-400 print:text-slate-600" />
              <strong>Hora:</strong> {orden.horaProgramada}
            </p>
          )}
          <p className="text-zinc-400 print:text-slate-700">
            <strong>Prioridad:</strong> {orden.prioridad} · <strong>Estado:</strong> {orden.estado}
          </p>
        </div>
      </div>

      {/* Equipos y Servicios */}
      <div className="space-y-2">
        <h4 className="text-xs font-semibold text-zinc-300 print:text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
          <CheckSquare className="h-4 w-4 text-blue-400 print:text-slate-700" />
          Ítems Aprobados a Instalar ({orden.cotizacion?.detalles?.length || 0})
        </h4>
        <div className="rounded-lg border border-zinc-800 print:border-slate-300 overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-900 print:bg-slate-100 text-zinc-400 print:text-slate-700 uppercase font-semibold">
              <tr>
                <th className="py-2 px-3">Tipo</th>
                <th className="py-2 px-3">Concepto / Producto</th>
                <th className="py-2 px-3">Marca / Modelo</th>
                <th className="py-2 px-3 text-center">Cant.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800 print:divide-slate-200">
              {orden.cotizacion?.detalles?.map((det) => (
                <tr key={det.id}>
                  <td className="py-2 px-3 font-mono text-[10px] font-semibold">
                    {det.tipo}
                  </td>
                  <td className="py-2 px-3">
                    <div className="font-semibold text-white print:text-slate-900">{det.nombre}</div>
                    {det.descripcion && (
                      <div className="text-[11px] text-zinc-400 print:text-slate-600">{det.descripcion}</div>
                    )}
                  </td>
                  <td className="py-2 px-3 font-mono text-zinc-400 print:text-slate-600">
                    {det.producto?.marca?.nombre || '-'} {det.producto?.modelo ? `(${det.producto.modelo})` : ''}
                  </td>
                  <td className="py-2 px-3 text-center font-mono font-bold text-blue-300 print:text-slate-900">
                    {det.cantidad}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Ficha Técnica Operativa */}
      <div className="p-4 rounded-xl bg-zinc-900/80 print:bg-slate-50 border border-zinc-800 print:border-slate-200 space-y-3">
        <h4 className="text-xs font-semibold text-emerald-400 print:text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
          <Server className="h-4 w-4" /> Configuración Técnica de Instalación
        </h4>

        <div className="grid grid-cols-1 sm:grid-cols-3 print:grid-cols-3 gap-3 text-xs font-mono">
          <div className="p-2.5 rounded bg-zinc-950 print:bg-white border border-zinc-800 print:border-slate-200">
            <span className="text-zinc-500 text-[10px] block">USUARIO DVR/NVR</span>
            <span className="text-white print:text-slate-900 font-semibold">{orden.usuarioDvr || 'No registrado'}</span>
          </div>
          <div className="p-2.5 rounded bg-zinc-950 print:bg-white border border-zinc-800 print:border-slate-200">
            <span className="text-zinc-500 text-[10px] block">CONTRASEÑA DVR/NVR</span>
            <span className="text-white print:text-slate-900 font-semibold">
              {orden.passwordDvrEncrypted ? '••••••••' : 'No registrada'}
            </span>
          </div>
          <div className="p-2.5 rounded bg-zinc-950 print:bg-white border border-zinc-800 print:border-slate-200">
            <span className="text-zinc-500 text-[10px] block">DIRECCIÓN IP</span>
            <span className="text-blue-300 print:text-slate-900 font-semibold">{orden.direccionIp || 'No asignada'}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-3 text-xs">
          <div className="p-2.5 rounded bg-zinc-950 print:bg-white border border-zinc-800 print:border-slate-200 space-y-1">
            <span className="text-zinc-500 font-mono text-[10px] block">SERIALES / INVENTARIO</span>
            <p className="text-zinc-300 print:text-slate-800 font-mono text-[11px] whitespace-pre-wrap">
              {orden.serialesEquipos || 'Sin seriales registrados'}
            </p>
          </div>
          <div className="p-2.5 rounded bg-zinc-950 print:bg-white border border-zinc-800 print:border-slate-200 space-y-1">
            <span className="text-zinc-500 font-mono text-[10px] block">OBSERVACIONES TÉCNICAS</span>
            <p className="text-zinc-300 print:text-slate-800 text-[11px] whitespace-pre-wrap">
              {orden.observacionesTecnicas || 'Sin observaciones técnicas'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono pt-1">
          <span className="text-zinc-400 print:text-slate-700 flex items-center gap-1">
            <ShieldCheck className="h-4 w-4 text-emerald-400 print:text-slate-700" />
            Garantía del Servicio: <strong className="text-zinc-200 print:text-slate-900">{orden.garantiaMeses} Meses</strong>
          </span>
          <span className="text-zinc-400 print:text-slate-700">
            Fecha Entrega: <strong className="text-zinc-200 print:text-slate-900">{formatLongDate(orden.fechaEntrega)}</strong>
          </span>
        </div>
      </div>

      {/* Evidencias */}
      {orden.evidencias && orden.evidencias.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-xs font-semibold text-zinc-300 print:text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
            <Camera className="h-4 w-4 text-blue-400 print:text-slate-700" />
            Evidencias Adjuntas ({orden.evidencias.length})
          </h4>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {orden.evidencias.map((ev) => (
              <div
                key={ev.id}
                className="p-2 rounded bg-zinc-900 print:bg-slate-50 border border-zinc-800 print:border-slate-200 text-[10px] text-zinc-400 print:text-slate-700"
              >
                <span className="font-bold text-blue-300 print:text-slate-900 block">{ev.tipo}</span>
                <span className="truncate block font-mono">{ev.descripcion || ev.url}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Firmas */}
      <div className="grid grid-cols-2 gap-8 pt-6 border-t border-zinc-800 print:border-slate-300 text-center font-mono text-xs">
        <div className="space-y-6">
          <div className="h-10 border-b border-zinc-700 print:border-slate-400 w-3/4 mx-auto" />
          <p className="text-zinc-400 print:text-slate-700 font-semibold">Técnico Responsable</p>
        </div>
        <div className="space-y-6">
          <div className="h-10 border-b border-zinc-700 print:border-slate-400 w-3/4 mx-auto" />
          <p className="text-zinc-400 print:text-slate-700 font-semibold">Conforme Cliente / Firma</p>
        </div>
      </div>
    </div>
  );
}

export function OrdenDetailsModal({ isOpen, onClose, orden }: OrdenDetailsModalProps) {
  const mounted = useIsMounted();

  if (!orden) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <>
      <style>{`
        @media print {
          body * { visibility: hidden; }
          #work-order-print-area, #work-order-print-area * { visibility: visible; }
          #work-order-print-area {
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            margin: 0;
            padding: 0;
          }
        }
      `}</style>

      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title={`Orden de Trabajo ${orden.folio}`}
        maxWidth="max-w-4xl"
      >
        <div className="space-y-5">
          <WorkOrderDocument orden={orden} />

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 print:hidden">
            {orden.cotizacion?.id ? (
              <Link
                href={`/cotizaciones/${orden.cotizacion.id}`}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-950/70 px-3 text-xs font-medium text-blue-400 hover:bg-zinc-800 hover:text-blue-300"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Ver Cotización #{orden.cotizacion.folio}
              </Link>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <Button variant="outline" onClick={onClose} className="border-zinc-800 cursor-pointer">
                Cerrar
              </Button>
              <Button
                onClick={handlePrint}
                className="bg-blue-600 hover:bg-blue-500 text-white font-medium gap-1.5 cursor-pointer"
              >
                <Printer className="h-4 w-4" />
                Imprimir Orden
              </Button>
            </div>
          </div>
        </div>
      </Modal>

      {mounted &&
        isOpen &&
        createPortal(
          <div id="work-order-print-area" className="hidden print:block bg-white">
            <WorkOrderDocument orden={orden} />
          </div>,
          document.body
        )}
    </>
  );
}
