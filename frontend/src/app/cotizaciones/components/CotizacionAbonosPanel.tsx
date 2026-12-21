'use client';

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Plus,
  Trash2,
  Wallet,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  Cotizacion,
  cotizacionesService,
  MetodoPago,
} from '@/services/cotizaciones.service';
import { formatCurrency, formatDate, getErrorMessage } from '@/lib/utils';
import { Modal } from '@/components/shared';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface CotizacionAbonosPanelProps {
  cotizacion: Cotizacion;
  onUpdated: () => Promise<void> | void;
}

const METODO_LABELS: Record<MetodoPago, string> = {
  TRANSFERENCIA: 'Transferencia',
  NEQUI: 'Nequi',
  DAVIPLATA: 'Daviplata',
  EFECTIVO: 'Efectivo',
  TARJETA: 'Tarjeta',
  OTRO: 'Otro',
};

export function CotizacionAbonosPanel({
  cotizacion,
  onUpdated,
}: CotizacionAbonosPanelProps) {
  const getTodayLocal = () => {
    const now = new Date();
    return new Date(now.getTime() - now.getTimezoneOffset() * 60000)
      .toISOString()
      .split('T')[0];
  };

  const [modalOpen, setModalOpen] = useState(false);
  const [monto, setMonto] = useState<string>('');
  const [metodoPago, setMetodoPago] = useState<MetodoPago>('TRANSFERENCIA');
  const [fecha, setFecha] = useState<string>(getTodayLocal);
  const [referencia, setReferencia] = useState('');
  const [notas, setNotas] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const total = Number(cotizacion.total) || 0;
  const abonos = useMemo(() => cotizacion.abonos || [], [cotizacion.abonos]);

  const totalAbonado = useMemo(
    () => abonos.reduce((sum, a) => sum + (Number(a.monto) || 0), 0),
    [abonos],
  );
  const saldoPendiente = Math.max(0, total - totalAbonado);
  const porcentajePagado =
    total > 0 ? Math.min(100, Math.round((totalAbonado / total) * 100)) : 0;

  const openModal = () => {
    const defaultMonto = saldoPendiente > 0 ? Math.round(saldoPendiente / 2) : 0;
    setMonto(defaultMonto > 0 ? String(defaultMonto) : '');
    setMetodoPago('TRANSFERENCIA');
    setFecha(getTodayLocal());
    setReferencia('');
    setNotas('');
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericMonto = Number(monto);
    if (!Number.isFinite(numericMonto) || numericMonto <= 0) {
      toast.error('Ingresa un monto válido mayor a 0');
      return;
    }

    setSubmitting(true);
    try {
      await cotizacionesService.addAbono(cotizacion.id, {
        monto: numericMonto,
        metodoPago,
        fecha: fecha ? `${fecha}T12:00:00` : undefined,
        referencia: referencia.trim() || undefined,
        notas: notas.trim() || undefined,
      });
      toast.success('Abono registrado correctamente');
      setModalOpen(false);
      await onUpdated();
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'No se pudo registrar el abono'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (abonoId: string) => {
    setDeletingId(abonoId);
    try {
      await cotizacionesService.removeAbono(cotizacion.id, abonoId);
      toast.success('Abono eliminado');
      await onUpdated();
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'No se pudo eliminar el abono'));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section className="rounded-xl border border-zinc-800/80 bg-zinc-900/50 p-4 sm:p-5 space-y-4 print:hidden">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
            <Wallet className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-zinc-100">
              Control de Abonos y Anticipos
            </h2>
            <p className="text-xs text-zinc-400">
              {porcentajePagado}% pagado · {abonos.length}{' '}
              {abonos.length === 1 ? 'abono registrado' : 'abonos registrados'}
            </p>
          </div>
        </div>

        {!cotizacion.deletedAt && saldoPendiente > 0 && (
          <Button
            type="button"
            size="sm"
            onClick={openModal}
            className="h-9 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold gap-1.5 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Registrar Abono
          </Button>
        )}
        {saldoPendiente <= 0 && total > 0 && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Pagado 100%
          </span>
        )}
      </div>

      {/* KPIs + barra de progreso */}
      <div className="space-y-2.5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/60 p-3">
            <span className="text-[11px] text-zinc-500 block">Total Cotización</span>
            <span className="font-mono text-base font-semibold text-zinc-100 tabular-nums">
              {formatCurrency(total)}
            </span>
          </div>
          <div className="rounded-xl border border-emerald-500/20 bg-emerald-950/15 p-3">
            <span className="text-[11px] text-emerald-300/80 block">Total Abonado</span>
            <span className="font-mono text-base font-bold text-emerald-400 tabular-nums">
              {formatCurrency(totalAbonado)}
            </span>
          </div>
          <div className="rounded-xl border border-amber-500/20 bg-amber-950/15 p-3">
            <span className="text-[11px] text-amber-300/80 block">Saldo Pendiente</span>
            <span className="font-mono text-base font-bold text-amber-400 tabular-nums">
              {formatCurrency(saldoPendiente)}
            </span>
          </div>
        </div>

        <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-800">
          <div
            className="h-full rounded-full bg-emerald-500 transition-all duration-300"
            style={{ width: `${porcentajePagado}%` }}
          />
        </div>
      </div>

      {/* Historial de abonos */}
      {abonos.length > 0 && (
        <div className="divide-y divide-zinc-800/70 rounded-xl border border-zinc-800/80 bg-zinc-950/50">
          {abonos.map((abono) => (
            <div
              key={abono.id}
              className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
            >
              <div className="min-w-0 space-y-0.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded bg-zinc-800 px-2 py-0.5 text-[10px] font-medium text-zinc-200">
                    <CreditCard className="h-3 w-3 text-blue-400" />
                    {METODO_LABELS[abono.metodoPago] || abono.metodoPago}
                  </span>
                  <span className="text-[11px] text-zinc-500 tabular-nums">
                    {formatDate(abono.fecha)}
                  </span>
                  {abono.referencia && (
                    <span className="font-mono text-[10px] text-blue-400">
                      Ref: {abono.referencia}
                    </span>
                  )}
                </div>
                {abono.notas && (
                  <p className="text-[11px] text-zinc-400 truncate">{abono.notas}</p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="font-mono text-sm font-semibold text-emerald-400 tabular-nums">
                  +{formatCurrency(abono.monto)}
                </span>
                {!cotizacion.deletedAt && (
                  <button
                    type="button"
                    disabled={deletingId === abono.id}
                    onClick={() => handleDelete(abono.id)}
                    title="Eliminar abono"
                    className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-zinc-500 hover:bg-red-500/10 hover:text-red-400 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal para registrar abono */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Registrar Abono / Anticipo"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-3 flex items-center justify-between text-xs">
            <span className="text-zinc-400">Saldo pendiente actual:</span>
            <span className="font-mono font-bold text-amber-400 tabular-nums">
              {formatCurrency(saldoPendiente)}
            </span>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-zinc-300">
                Monto del abono ($)
              </label>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setMonto(String(Math.round(saldoPendiente / 2)))}
                  className="rounded-full border border-zinc-800 bg-zinc-950 px-2.5 py-0.5 text-[11px] text-zinc-300 hover:border-blue-500/40 cursor-pointer"
                >
                  50%
                </button>
                <button
                  type="button"
                  onClick={() => setMonto(String(Math.round(saldoPendiente)))}
                  className="rounded-full border border-zinc-800 bg-zinc-950 px-2.5 py-0.5 text-[11px] text-emerald-300 hover:border-emerald-500/40 cursor-pointer"
                >
                  Saldar 100%
                </button>
              </div>
            </div>
            <Input
              type="number"
              min={1}
              step="1"
              value={monto}
              onChange={(e) => setMonto(e.target.value)}
              placeholder="Ej: 500000"
              className="h-10 bg-zinc-950/80 border-zinc-800 font-mono text-zinc-100"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-300">
                Fecha del abono
              </label>
              <Input
                type="date"
                value={fecha}
                onChange={(e) => setFecha(e.target.value)}
                className="h-10 bg-zinc-950/80 border-zinc-800 text-zinc-100"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-300">
                Método de pago
              </label>
              <select
                value={metodoPago}
                onChange={(e) => setMetodoPago(e.target.value as MetodoPago)}
                className="h-10 w-full rounded-lg border border-zinc-800 bg-zinc-950/80 px-3 text-sm text-zinc-100 focus:border-blue-500 focus:outline-none"
              >
                <option value="TRANSFERENCIA">Transferencia</option>
                <option value="NEQUI">Nequi</option>
                <option value="DAVIPLATA">Daviplata</option>
                <option value="EFECTIVO">Efectivo</option>
                <option value="TARJETA">Tarjeta</option>
                <option value="OTRO">Otro</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-300">
                Comprobante / Ref.
              </label>
              <Input
                value={referencia}
                onChange={(e) => setReferencia(e.target.value)}
                placeholder="Ej: COMP-88412"
                className="h-10 bg-zinc-950/80 border-zinc-800 text-zinc-100"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-300">
              Notas (opcional)
            </label>
            <Input
              value={notas}
              onChange={(e) => setNotas(e.target.value)}
              placeholder="Ej: Anticipo 50% para inicio de instalación"
              className="h-10 bg-zinc-950/80 border-zinc-800 text-zinc-100"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-zinc-800">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setModalOpen(false)}
              className="border border-zinc-800 text-zinc-400"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={submitting}
              className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold"
            >
              {submitting ? 'Guardando...' : 'Registrar Abono'}
            </Button>
          </div>
        </form>
      </Modal>
    </section>
  );
}
