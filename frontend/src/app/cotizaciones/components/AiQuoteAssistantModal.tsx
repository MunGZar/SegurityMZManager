'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  Bot,
  Check,
  CheckCircle2,
  Cpu,
  HardDrive,
  Info,
  Minus,
  Plus,
  Sparkles,
  Trash2,
  Wand2,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  aiAgentService,
  AiDraftQuoteItem,
  AiQualityTier,
  AiQuoteDraftResponse,
  AiQuoteOptionDraft,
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
  {
    label: '8 cámaras Dahua · Económica vs Mejor calidad',
    text: 'Necesito instalar 8 cámaras Dahua en un establecimiento comercial, con buena calidad de imagen, grabación de 30 días y visualización desde el celular. Dame una opción económica y otra de mejor calidad',
  },
  {
    label: '4 cámaras IP PoE + NVR',
    text: '4 cámaras IP 4MP PoE exterior con NVR de 4 canales e instalación completa',
  },
  {
    label: 'Mixto Interior/Exterior',
    text: '2 cámaras de interior y 2 cámaras de exterior Hikvision 5MP con DVR 4 canales y grabación de 15 días',
  },
  {
    label: 'Wi-Fi Hogar',
    text: '3 cámaras WiFi para vivienda con visualización en el celular',
  },
];

const TIER_BADGE: Record<AiQualityTier, string> = {
  ECONOMICA: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  RECOMENDADA: 'border-blue-500/30 bg-blue-500/10 text-blue-300',
  PREMIUM: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
};

export function AiQuoteAssistantModal({
  open,
  onClose,
  hasExistingItems,
  onApplyItems,
}: AiQuoteAssistantModalProps) {
  const [prompt, setPrompt] = useState('');
  const [preferredBrand, setPreferredBrand] = useState('');
  const [compareOptions, setCompareOptions] = useState(false);
  const [onlyEquipment, setOnlyEquipment] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AiQuoteDraftResponse | null>(null);
  const [selectedTier, setSelectedTier] = useState<AiQualityTier>('RECOMENDADA');
  const [editableItems, setEditableItems] = useState<AiDraftQuoteItem[]>([]);

  const activeOption: AiQuoteOptionDraft | null = useMemo(() => {
    if (!result?.options || result.options.length === 0) return null;
    return (
      result.options.find((o) => o.tier === selectedTier) || result.options[0]
    );
  }, [result, selectedTier]);

  const selectOption = (opt: AiQuoteOptionDraft) => {
    setSelectedTier(opt.tier);
    setEditableItems(opt.items.map((it) => ({ ...it })));
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) {
      toast.error('Describe qué necesita el cliente');
      return;
    }

    let finalPrompt = prompt.trim();
    if (
      compareOptions &&
      !/\b(?:econ[oó]mica|opciones|alternativas|comparar)\b/i.test(finalPrompt)
    ) {
      finalPrompt += '. Dame una opción económica y otra de mejor calidad';
    }
    if (onlyEquipment && !/\bsolo\s+(?:los\s+)?equipos\b/i.test(finalPrompt)) {
      finalPrompt += ' solo equipos';
    }

    setLoading(true);
    try {
      const res = await aiAgentService.generateQuoteDraft(
        finalPrompt,
        preferredBrand || undefined,
      );
      setResult(res);

      const firstOpt =
        res.options?.find((o) => o.tier === 'RECOMENDADA' && o.isValid) ||
        res.options?.find((o) => o.isValid) ||
        res.options?.[0];

      if (firstOpt) {
        setSelectedTier(firstOpt.tier);
        setEditableItems(firstOpt.items.map((it) => ({ ...it })));
      } else {
        setEditableItems((res.items || []).map((it) => ({ ...it })));
      }

      if ((firstOpt?.items || res.items).length === 0) {
        toast.warning('No se encontraron productos compatibles en el catálogo');
      }
    } catch (err: unknown) {
      toast.error(
        getErrorMessage(err, 'No se pudo generar la cotización con IA'),
      );
    } finally {
      setLoading(false);
    }
  };

  const updateItemQty = (index: number, delta: number) => {
    setEditableItems((prev) =>
      prev.map((item, idx) =>
        idx === index
          ? { ...item, cantidad: Math.max(1, item.cantidad + delta) }
          : item,
      ),
    );
  };

  const removeItem = (index: number) => {
    setEditableItems((prev) => prev.filter((_, idx) => idx !== index));
  };

  const editableTotal = useMemo(
    () =>
      editableItems.reduce((sum, it) => sum + it.cantidad * it.precioUnit, 0),
    [editableItems],
  );

  const apply = (mode: 'append' | 'replace') => {
    if (editableItems.length === 0) return;
    onApplyItems(editableItems, mode);
    onClose();
  };

  const currentErrors = activeOption?.errors ?? result?.validation?.errors ?? [];
  const currentWarnings =
    activeOption?.warnings ?? result?.validation?.warnings ?? result?.warnings ?? [];

  return (
    <Modal
      isOpen={open}
      onClose={onClose}
      title={
        <div className="flex items-center justify-between gap-2 w-full min-w-0">
          <span className="flex items-center gap-2 min-w-0">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-blue-600/20 border border-blue-500/30">
              <Bot className="h-4 w-4 text-blue-400" />
            </span>
            <span className="truncate">Asesor Técnico IA · CCTV</span>
          </span>
          {result && (
            <span className="hidden sm:inline-flex shrink-0 items-center gap-1 rounded-full border border-zinc-700 bg-zinc-950 px-2.5 py-0.5 text-[10px] font-medium text-zinc-300">
              <Cpu className="h-3 w-3 text-blue-400" />
              {result.engine === 'gemini' ? 'Gemini + Catálogo' : 'Motor CCTV'}
            </span>
          )}
        </div>
      }
      maxWidth="max-w-3xl"
    >
      <div className="space-y-4 min-w-0">
        {/* Formulario de requerimiento */}
        <form onSubmit={handleGenerate} className="space-y-3">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-300">
              Describe la instalación o necesidad del cliente
            </label>
            <Textarea
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Ej: Instalar 8 cámaras Dahua en local comercial, buena calidad, grabación de 30 días y ver desde el celular. Dame opción económica y mejor calidad..."
              className="bg-zinc-950/80 border-zinc-800 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-blue-500"
            />
          </div>

          {/* Ejemplos rápidos */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-zinc-500 flex items-center gap-1 mr-1">
              <Sparkles className="h-3 w-3 text-blue-400" />
              Plantillas:
            </span>
            {EXAMPLE_PROMPTS.map((ex, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setPrompt(ex.text)}
                className="rounded-full border border-zinc-800 bg-zinc-950/70 px-2.5 py-1 text-[11px] text-zinc-300 hover:border-blue-500/40 hover:text-blue-300 transition-colors cursor-pointer text-left"
              >
                {ex.label}
              </button>
            ))}
          </div>

          {/* Controles de diseño rápidos */}
          <div className="flex flex-col sm:flex-row flex-wrap gap-2 sm:items-center justify-between rounded-xl border border-zinc-800/80 bg-zinc-950/50 p-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={preferredBrand}
                onChange={(e) => setPreferredBrand(e.target.value)}
                aria-label="Marca preferida"
                className="h-8 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 text-xs text-zinc-200 focus:border-blue-500 focus:outline-none"
              >
                <option value="">Marca: Cualquiera</option>
                <option value="Dahua">Dahua</option>
                <option value="Hikvision">Hikvision</option>
                <option value="HiLook">HiLook</option>
                <option value="IMOU">IMOU</option>
                <option value="EZVIZ">EZVIZ</option>
              </select>

              <button
                type="button"
                onClick={() => setCompareOptions((v) => !v)}
                className={`h-8 rounded-lg border px-2.5 text-[11px] font-medium transition-colors cursor-pointer ${
                  compareOptions
                    ? 'border-blue-500/50 bg-blue-500/15 text-blue-300'
                    : 'border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Comparar opciones
              </button>

              <button
                type="button"
                onClick={() => setOnlyEquipment((v) => !v)}
                className={`h-8 rounded-lg border px-2.5 text-[11px] font-medium transition-colors cursor-pointer ${
                  onlyEquipment
                    ? 'border-amber-500/50 bg-amber-500/15 text-amber-300'
                    : 'border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Solo equipos
              </button>
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="h-9 w-full sm:w-auto rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold gap-1.5 cursor-pointer shadow-lg shadow-blue-600/20"
            >
              <Wand2 className="h-3.5 w-3.5" />
              {loading ? 'Diseñando solución...' : 'Diseñar Cotización'}
            </Button>
          </div>
        </form>

        {/* Resultados */}
        {result && (
          <div className="space-y-3 border-t border-zinc-800 pt-3 min-w-0">
            {/* Selector de alternativas cuando hay múltiples opciones */}
            {result.options && result.options.length > 1 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                {result.options.map((opt) => {
                  const isActive = opt.tier === activeOption?.tier;
                  return (
                    <button
                      key={opt.tier}
                      type="button"
                      onClick={() => selectOption(opt)}
                      className={`rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
                        isActive
                          ? 'border-blue-500 bg-blue-950/30 ring-1 ring-blue-500/30'
                          : 'border-zinc-800 bg-zinc-950/60 hover:border-zinc-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${TIER_BADGE[opt.tier]}`}
                        >
                          {opt.label}
                        </span>
                        {opt.isValid ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                        ) : (
                          <AlertOctagon className="h-3.5 w-3.5 text-red-400 shrink-0" />
                        )}
                      </div>
                      <div className="mt-1.5 flex items-baseline justify-between gap-2">
                        <span className="font-mono text-sm font-bold text-emerald-400 tabular-nums">
                          {formatCurrency(opt.estimatedTotal)}
                        </span>
                        <span className="text-[10px] text-zinc-500">
                          {opt.items.length} líneas
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Resumen técnico + ingeniería de almacenamiento */}
            <div className="rounded-xl border border-blue-500/25 bg-blue-950/20 p-3 space-y-2">
              <p className="text-xs text-blue-100 leading-relaxed">
                {activeOption?.summary || result.summary}
              </p>

              {result.design && (
                <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] text-zinc-300">
                  <span className="inline-flex items-center gap-1 rounded-md bg-zinc-900/90 border border-zinc-800 px-2 py-0.5">
                    <Cpu className="h-3 w-3 text-blue-400" />
                    {result.design.technology}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md bg-zinc-900/90 border border-zinc-800 px-2 py-0.5">
                    <HardDrive className="h-3 w-3 text-emerald-400" />
                    {result.design.storageCalculation.days} días ·{' '}
                    {result.design.storageCalculation.requiredTb}TB req. (
                    {result.design.storageCalculation.codec}) →{' '}
                    {result.design.storageCalculation.recommendedDiskTb}TB
                  </span>
                </div>
              )}
            </div>

            {/* Aclaraciones o supuestos */}
            {((result.clarifications && result.clarifications.length > 0) ||
              (result.assumptions && result.assumptions.length > 0)) && (
              <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-2.5 space-y-1">
                {result.clarifications?.map((c, idx) => (
                  <p
                    key={`clar-${idx}`}
                    className="flex items-start gap-1.5 text-[11px] text-blue-300"
                  >
                    <Info className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                    {c}
                  </p>
                ))}
                {result.assumptions?.slice(0, 3).map((a, idx) => (
                  <p
                    key={`assump-${idx}`}
                    className="text-[11px] text-zinc-400 pl-5"
                  >
                    • {a}
                  </p>
                ))}
              </div>
            )}

            {/* Errores técnicos críticos */}
            {currentErrors.length > 0 && (
              <div className="rounded-xl border border-red-500/40 bg-red-950/25 p-3 space-y-1">
                {currentErrors.map((err, idx) => (
                  <p
                    key={idx}
                    className="flex items-start gap-1.5 text-[11px] text-red-300"
                  >
                    <AlertOctagon className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                    {err}
                  </p>
                ))}
              </div>
            )}

            {/* Advertencias comerciales */}
            {currentWarnings.length > 0 && (
              <div className="rounded-xl border border-amber-500/30 bg-amber-950/20 p-3 space-y-1">
                {currentWarnings.map((w, idx) => (
                  <p
                    key={idx}
                    className="flex items-start gap-1.5 text-[11px] text-amber-300"
                  >
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                    {w}
                  </p>
                ))}
              </div>
            )}

            {/* Lista editable de ítems propuestos */}
            {editableItems.length > 0 && (
              <div className="max-h-64 overflow-y-auto divide-y divide-zinc-800/70 rounded-xl border border-zinc-800 bg-zinc-950/60">
                {editableItems.map((item, idx) => (
                  <div
                    key={`${item.productoId || item.role}-${idx}`}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-3 py-2.5 text-xs min-w-0"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] font-medium text-zinc-300">
                          {item.role}
                        </span>
                        {item.tipo === 'SERVICIO' && (
                          <span className="rounded bg-blue-500/15 border border-blue-500/30 px-1.5 py-0.5 text-[10px] text-blue-300">
                            Servicio
                          </span>
                        )}
                      </div>
                      <p className="font-medium text-zinc-100 truncate mt-0.5">
                        {item.nombre}
                      </p>
                      {item.justification && (
                        <p className="text-[11px] text-zinc-500 truncate">
                          {item.justification}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0">
                      <div className="inline-flex items-center rounded-lg border border-zinc-800 bg-zinc-900">
                        <button
                          type="button"
                          onClick={() => updateItemQty(idx, -1)}
                          className="h-7 w-7 flex items-center justify-center text-zinc-400 hover:text-zinc-100 cursor-pointer"
                          title="Reducir cantidad"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="px-2 font-mono text-[11px] text-zinc-200 tabular-nums">
                          {item.cantidad}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateItemQty(idx, 1)}
                          className="h-7 w-7 flex items-center justify-center text-zinc-400 hover:text-zinc-100 cursor-pointer"
                          title="Aumentar cantidad"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>

                      <span className="font-mono font-semibold text-emerald-400 tabular-nums min-w-[82px] text-right">
                        {formatCurrency(item.cantidad * item.precioUnit)}
                      </span>

                      <button
                        type="button"
                        onClick={() => removeItem(idx)}
                        className="h-7 w-7 flex items-center justify-center rounded-lg text-zinc-500 hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                        title="Quitar línea"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Pie con total y acciones */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <div>
                <span className="text-[11px] text-zinc-500 block">
                  Total estimado ({editableItems.length} líneas)
                </span>
                <span className="font-mono text-lg font-bold text-emerald-400 tabular-nums">
                  {formatCurrency(editableTotal)}
                </span>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                {hasExistingItems && (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={editableItems.length === 0}
                    onClick={() => apply('replace')}
                    className="h-9 w-full sm:w-auto rounded-xl border-zinc-700 text-xs text-zinc-200 cursor-pointer"
                  >
                    Reemplazar líneas
                  </Button>
                )}
                <Button
                  type="button"
                  disabled={editableItems.length === 0}
                  onClick={() => apply(hasExistingItems ? 'append' : 'replace')}
                  className="h-9 w-full sm:w-auto rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold gap-1.5 cursor-pointer"
                >
                  <Check className="h-3.5 w-3.5" />
                  {hasExistingItems
                    ? 'Agregar líneas'
                    : 'Aplicar a la cotización'}
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
