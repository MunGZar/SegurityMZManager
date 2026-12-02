import React, { useMemo, useState } from 'react';
import { Cotizacion } from '@/services/cotizaciones.service';
import { CreateOrdenTrabajoPayload, OrdenTrabajoPrioridad } from '@/services/ordenes-trabajo.service';
import { Modal } from '@/components/shared/Modal';
import { SearchableSelect } from '@/components/shared/SearchableSelect';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { FileText, Calendar, Clock, Wrench, AlertCircle } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';

interface CreateOrdenFromCotizacionModalProps {
  isOpen: boolean;
  onClose: () => void;
  cotizacionesAprobadas: Cotizacion[];
  defaultCotizacionId?: string;
  onSubmit: (payload: CreateOrdenTrabajoPayload) => Promise<boolean>;
}

export function CreateOrdenFromCotizacionModal({
  isOpen,
  onClose,
  cotizacionesAprobadas,
  defaultCotizacionId,
  onSubmit,
}: CreateOrdenFromCotizacionModalProps) {
  const [selectedCotizacionId, setSelectedCotizacionId] = useState(defaultCotizacionId || '');
  const [fechaProgramada, setFechaProgramada] = useState('');
  const [horaProgramada, setHoraProgramada] = useState('');
  const [prioridad, setPrioridad] = useState<OrdenTrabajoPrioridad>('MEDIA');
  const [direccion, setDireccion] = useState(() => {
    if (!defaultCotizacionId) return '';
    return cotizacionesAprobadas.find((c) => c.id === defaultCotizacionId)?.cliente?.direccion || '';
  });
  const [observaciones, setObservaciones] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const effectiveCotizacionId = selectedCotizacionId || defaultCotizacionId || '';
  const selectedCotizacion = cotizacionesAprobadas.find((c) => c.id === effectiveCotizacionId);
  const effectiveDireccion =
    direccion || (effectiveCotizacionId ? selectedCotizacion?.cliente?.direccion || '' : '');

  const cotizacionOptions = useMemo(
    () =>
      cotizacionesAprobadas.map((cot) => ({
        value: cot.id,
        label: `#${cot.folio} · ${cot.cliente?.nombre || 'Cliente'}`,
        sublabel: `${formatCurrency(cot.total)} · ${cot.detalles?.length || 0} ítem(s)`,
        keywords: `${cot.cliente?.identificacion || ''} ${cot.cliente?.direccion || ''}`,
      })),
    [cotizacionesAprobadas]
  );

  const handleCotizacionSelect = (id: string) => {
    setSelectedCotizacionId(id);
    const cot = cotizacionesAprobadas.find((c) => c.id === id);
    if (cot?.cliente?.direccion) {
      setDireccion(cot.cliente.direccion);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveCotizacionId) return;

    setSubmitting(true);
    const ok = await onSubmit({
      cotizacionId: effectiveCotizacionId,
      fechaProgramada: fechaProgramada || undefined,
      horaProgramada: horaProgramada || undefined,
      prioridad,
      direccion: effectiveDireccion || undefined,
      observaciones: observaciones || undefined,
    });
    setSubmitting(false);

    if (ok) {
      setSelectedCotizacionId('');
      setFechaProgramada('');
      setHoraProgramada('');
      setPrioridad('MEDIA');
      setDireccion('');
      setObservaciones('');
      onClose();
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Generar Orden de Trabajo"
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="space-y-1.5">
          <Label className="text-xs font-medium text-zinc-300">
            Cotización Aprobada <span className="text-red-400">*</span>
          </Label>
          {cotizacionesAprobadas.length === 0 ? (
            <div className="p-4 rounded-lg bg-amber-950/25 border border-amber-500/30 text-amber-300 text-xs flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>
                No hay cotizaciones en estado &apos;APROBADA&apos; disponibles sin orden de trabajo asignada.
              </span>
            </div>
          ) : (
            <SearchableSelect
              options={cotizacionOptions}
              value={effectiveCotizacionId}
              onChange={handleCotizacionSelect}
              placeholder="Buscar cotización aprobada..."
              searchPlaceholder="Buscar por folio o cliente..."
            />
          )}
        </div>

        {selectedCotizacion && (
          <div className="p-4 rounded-xl bg-zinc-950/70 border border-blue-500/25 space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-blue-400 font-mono font-semibold flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5" /> #{selectedCotizacion.folio}
              </span>
              <span className="font-mono text-emerald-400 font-semibold tabular-nums">
                Total: {formatCurrency(selectedCotizacion.total)}
              </span>
            </div>
            <div className="text-xs text-zinc-200">
              <span className="text-zinc-400">Cliente:</span>{' '}
              <strong className="font-medium">{selectedCotizacion.cliente?.nombre}</strong>
            </div>
            <div className="text-xs text-zinc-400">
              {selectedCotizacion.detalles?.length || 0} productos/servicios listos para instalar
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label className="text-xs text-zinc-300 flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-blue-400" /> Fecha Programada
            </Label>
            <Input
              type="date"
              value={fechaProgramada}
              onChange={(e) => setFechaProgramada(e.target.value)}
              className="bg-zinc-950/80 border-zinc-800 text-zinc-100 font-mono text-xs"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs text-zinc-300 flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-blue-400" /> Hora Programada
            </Label>
            <Input
              type="text"
              placeholder="Ej: 09:30 AM"
              value={horaProgramada}
              onChange={(e) => setHoraProgramada(e.target.value)}
              className="bg-zinc-950/80 border-zinc-800 text-zinc-100 text-xs font-mono"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label className="text-xs text-zinc-300">Prioridad Operativa</Label>
            <select
              value={prioridad}
              onChange={(e) => setPrioridad(e.target.value as OrdenTrabajoPrioridad)}
              className="w-full h-9 px-3 bg-zinc-950/80 border border-zinc-800 rounded-lg text-sm text-zinc-100 focus:outline-none focus:border-blue-500"
            >
              <option value="BAJA">Baja</option>
              <option value="MEDIA">Media</option>
              <option value="ALTA">Alta</option>
              <option value="URGENTE">Urgente</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs text-zinc-300">Dirección de Instalación</Label>
            <Input
              type="text"
              placeholder="Dirección del proyecto"
              value={effectiveDireccion}
              onChange={(e) => setDireccion(e.target.value)}
              className="bg-zinc-950/80 border-zinc-800 text-zinc-100 text-xs"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs text-zinc-300">Observaciones Generales</Label>
          <Textarea
            rows={3}
            placeholder="Instrucciones previas, accesos, persona de contacto en sitio..."
            value={observaciones}
            onChange={(e) => setObservaciones(e.target.value)}
            className="bg-zinc-950/80 border-zinc-800 text-sm text-zinc-100"
          />
        </div>

        <div className="flex justify-end gap-2.5 pt-3 border-t border-zinc-800">
          <Button type="button" variant="ghost" onClick={onClose} disabled={submitting} className="cursor-pointer">
            Cancelar
          </Button>
          <Button
            type="submit"
            disabled={!effectiveCotizacionId || submitting}
            className="bg-blue-600 hover:bg-blue-500 text-white font-medium gap-1.5 cursor-pointer"
          >
            <Wrench className="h-4 w-4" />
            {submitting ? 'Creando Orden...' : 'Generar Orden de Trabajo'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
