'use client';

import React, { useState } from 'react';
import { AlertTriangle, Bot, Check, Sparkles, Wand2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  aiAgentService,
  AiDraftQuoteItem,
  AiQuoteDraftResponse,
} from '@/services/ai-agent.service';
import { formatCurrency, getErrorMessage } from '@/lib/utils';
import { Modal } from '@/components/shared';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

interface AiQuoteAssistantModalProps {
  open: boolean;
  onClose: () => void;
  hasExistingItems: boolean;
  onApplyItems: (items: AiDraftQuoteItem[], mode: 'append' | 'replace') => void;
}

const EXAMPLE_PROMPTS = [
  'Créame una cotización con cámaras de 5 MPX y un DVR de 4 canales con todo lo necesario para la instalación',
  '8 cámaras Dahua 2MP exterior bala + DVR 8 canales + disco 1TB + accesorios e instalación',
  '4 cámaras IP 4MP + NVR 4 canales PoE con instalación completa',
];

export function AiQuoteAssistantModal({
  open,
  onClose,
  hasExistingItems,
  onApplyItems,
}: AiQuoteAssistantModalProps) {
  const [prompt, setPrompt] = useState('');
  const [preferredBrand, setPreferredBrand] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AiQuoteDraftResponse | null>(null);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) {
      toast.error('Describe qué necesita el cliente');
      return;
    }

    setLoading(true);
    try {
      const res = await aiAgentService.generateQuoteDraft(
        prompt.trim(),
        preferredBrand || undefined,
      );
      setResult(res);
      if (res.items.length === 0) {
        toast.warning('No se encontraron productos coincidentes en tu catálogo');
      }
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'No se pudo generar la cotización con IA'));
    } finally {
      setLoading(false);
    }
  };

  const apply = (mode: 'append' | 'replace') => {
    if (!result || result.items.length === 0) return;
    onApplyItems(result.items, mode);
    onClose();
  };

  return (
    <Modal
      isOpen={open}
      onClose={onClose}
      title={
        <span className="flex items-center gap-2">
          <Bot className="h-5 w-5 text-blue-400" />
          Asistente IA de Cotizaciones
        </span>
      }
      maxWidth="max-w-2xl"
    >
      <div className="space-y-4">
        <form onSubmit={handleGenerate} className="space-y-3">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-300">
              Describe la necesidad del cliente
            </label>
            <Textarea
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Ej: Cotización con 4 cámaras de 5 MPX y un DVR de 4 canales con todo lo necesario para la instalación..."
              className="bg-zinc-950/80 border-zinc-800 text-sm text-zinc-100 placeholder:text-zinc-600"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-zinc-500 flex items-center gap-1 mr-1">
              <Sparkles className="h-3 w-3 text-blue-400" />
              Ejemplos:
            </span>
            {EXAMPLE_PROMPTS.map((ex, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setPrompt(ex)}
                className="rounded-full border border-zinc-800 bg-zinc-950/70 px-2.5 py-1 text-[11px] text-zinc-300 hover:border-blue-500/40 hover:text-blue-300 transition-colors cursor-pointer text-left"
              >
                {ex.slice(0, 44)}...
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 sm:items-center justify-between pt-1">
            <select
              value={preferredBrand}
              onChange={(e) => setPreferredBrand(e.target.value)}
              className="h-9 rounded-lg border border-zinc-800 bg-zinc-950/80 px-3 text-xs text-zinc-200 focus:border-blue-500 focus:outline-none"
            >
              <option value="">Marca: Cualquiera disponible</option>
              <option value="Hikvision">Preferir Hikvision</option>
              <option value="Dahua">Preferir Dahua</option>
              <option value="HiLook">Preferir HiLook</option>
            </select>

            <Button
              type="submit"
              disabled={loading}
              className="h-9 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold gap-1.5 cursor-pointer"
            >
              <Wand2 className="h-3.5 w-3.5" />
              {loading ? 'Analizando catálogo...' : 'Armar Cotización con IA'}
            </Button>
          </div>
        </form>

        {result && (
          <div className="space-y-3 border-t border-zinc-800 pt-3">
            <div className="rounded-xl border border-blue-500/25 bg-blue-950/20 p-3 text-xs text-blue-200">
              {result.summary}
            </div>

            {result.warnings.length > 0 && (
              <div className="rounded-xl border border-amber-500/30 bg-amber-950/20 p-3 space-y-1">
                {result.warnings.map((w, idx) => (
                  <p key={idx} className="flex items-start gap-1.5 text-[11px] text-amber-300">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                    {w}
                  </p>
                ))}
              </div>
            )}

            {result.items.length > 0 && (
              <div className="max-h-64 overflow-y-auto divide-y divide-zinc-800/70 rounded-xl border border-zinc-800 bg-zinc-950/60">
                {result.items.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] font-medium text-zinc-300">
                          {item.role}
                        </span>
                        <span className="font-mono text-[10px] text-blue-400">
                          x{item.cantidad}
                        </span>
                      </div>
                      <p className="font-medium text-zinc-100 truncate mt-0.5">{item.nombre}</p>
                    </div>
                    <span className="font-mono font-semibold text-emerald-400 tabular-nums shrink-0">
                      {formatCurrency(item.cantidad * item.precioUnit)}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div>
                <span className="text-[11px] text-zinc-500 block">Total estimado</span>
                <span className="font-mono text-lg font-bold text-emerald-400 tabular-nums">
                  {formatCurrency(result.estimatedTotal)}
                </span>
              </div>

              <div className="flex items-center gap-2">
                {hasExistingItems && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => apply('replace')}
                    className="h-9 rounded-xl border-zinc-700 text-xs text-zinc-200 cursor-pointer"
                  >
                    Reemplazar líneas
                  </Button>
                )}
                <Button
                  type="button"
                  disabled={result.items.length === 0}
                  onClick={() => apply(hasExistingItems ? 'append' : 'replace')}
                  className="h-9 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold gap-1.5 cursor-pointer"
                >
                  <Check className="h-3.5 w-3.5" />
                  {hasExistingItems ? 'Agregar líneas' : 'Aplicar a la cotización'}
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
