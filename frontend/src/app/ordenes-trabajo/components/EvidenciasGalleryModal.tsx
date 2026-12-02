import React, { useState } from 'react';
import { OrdenTrabajo, TipoEvidencia, AddEvidenciaPayload } from '@/services/ordenes-trabajo.service';
import { Modal } from '@/components/shared/Modal';
import { FileUploadDropzone } from '@/components/shared/FileUploadDropzone';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Camera, Plus, Trash2, Image as ImageIcon, Maximize2, X } from 'lucide-react';
import { formatDate } from '@/lib/utils';

interface EvidenciasGalleryModalProps {
  isOpen: boolean;
  onClose: () => void;
  orden: OrdenTrabajo | null;
  onAddEvidencia: (ordenId: string, payload: AddEvidenciaPayload) => Promise<boolean>;
  onDeleteEvidencia: (evidenciaId: string) => Promise<boolean>;
}

export function EvidenciasGalleryModal({
  isOpen,
  onClose,
  orden,
  onAddEvidencia,
  onDeleteEvidencia,
}: EvidenciasGalleryModalProps) {
  const [tipo, setTipo] = useState<TipoEvidencia>('ANTES');
  const [url, setUrl] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  if (!orden) return null;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;

    setSubmitting(true);
    const ok = await onAddEvidencia(orden.id, {
      tipo,
      url: url.trim(),
      descripcion: descripcion.trim() || undefined,
    });
    setSubmitting(false);

    if (ok) {
      setUrl('');
      setDescripcion('');
    }
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    await onDeleteEvidencia(id);
    setDeletingId(null);
  };

  const getTipoBadge = (t: TipoEvidencia) => {
    switch (t) {
      case 'ANTES':
        return (
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-amber-950/60 text-amber-300 border border-amber-500/30">
            Antes del Trabajo
          </span>
        );
      case 'DESPUES':
        return (
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-950/60 text-emerald-300 border border-emerald-500/30">
            Después del Trabajo
          </span>
        );
      case 'ACTA_ENTREGA':
        return (
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-sky-950/60 text-sky-300 border border-sky-500/30">
            Acta de Entrega
          </span>
        );
      default:
        return (
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-zinc-800 text-zinc-300 border border-zinc-700">
            Otro
          </span>
        );
    }
  };

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title={`Evidencias Fotográficas · ${orden.folio}`}
        maxWidth="max-w-3xl"
      >
        <div className="space-y-6">
          <form onSubmit={handleAdd} className="p-4 rounded-xl bg-zinc-950/60 border border-zinc-800 space-y-4">
            <h4 className="text-xs font-semibold text-blue-400 uppercase tracking-wider flex items-center gap-1.5">
              <Camera className="h-4 w-4" /> Registrar Nueva Evidencia
            </h4>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label className="text-xs text-zinc-300">Tipo</Label>
                <select
                  value={tipo}
                  onChange={(e) => setTipo(e.target.value as TipoEvidencia)}
                  className="w-full h-9 px-3 bg-zinc-900 border border-zinc-800 rounded-lg text-xs text-zinc-100 focus:outline-none focus:border-blue-500"
                >
                  <option value="ANTES">Antes del Trabajo</option>
                  <option value="DESPUES">Después del Trabajo</option>
                  <option value="ACTA_ENTREGA">Acta de Entrega / Firma</option>
                  <option value="OTRO">Otro Documento</option>
                </select>
              </div>

              <div className="space-y-1 md:col-span-2">
                <Label className="text-xs text-zinc-300">
                  Subir Foto / PDF o Pegar URL <span className="text-red-400">*</span>
                </Label>
                <Input
                  type="text"
                  placeholder="https://... o sube un archivo abajo"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  required
                  className="bg-zinc-900 border-zinc-800 text-zinc-100 text-xs font-mono"
                />
              </div>
            </div>

            <FileUploadDropzone
              folder="evidencias"
              value={url}
              onUploaded={(uploadedUrl) => setUrl(uploadedUrl)}
              onClear={() => setUrl('')}
              allowCamera
              compact
              label="Arrastra la foto aquí, elige archivo o usa la cámara"
            />

            <div className="flex flex-col sm:flex-row sm:items-end gap-3">
              <div className="flex-1 space-y-1">
                <Label className="text-xs text-zinc-300">Descripción / Nota</Label>
                <Input
                  type="text"
                  placeholder="Ej: Ubicación del DVR en rack principal"
                  value={descripcion}
                  onChange={(e) => setDescripcion(e.target.value)}
                  className="bg-zinc-900 border-zinc-800 text-zinc-100 text-xs"
                />
              </div>
              <Button
                type="submit"
                disabled={!url.trim() || submitting}
                className="bg-blue-600 hover:bg-blue-500 text-white text-xs gap-1.5 h-9 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                {submitting ? 'Guardando...' : 'Agregar'}
              </Button>
            </div>
          </form>

          <div className="space-y-3">
            <h4 className="text-xs font-semibold text-zinc-300 uppercase tracking-wider">
              Evidencias Registradas ({orden.evidencias?.length || 0})
            </h4>

            {!orden.evidencias || orden.evidencias.length === 0 ? (
              <div className="text-center py-10 px-4 rounded-xl border border-dashed border-zinc-800 text-zinc-500 text-xs">
                <ImageIcon className="h-8 w-8 mx-auto mb-2 opacity-40 text-zinc-400" />
                <p>No se han registrado evidencias para esta orden.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-h-[360px] overflow-y-auto custom-scrollbar pr-1">
                {orden.evidencias.map((ev) => {
                  const isPdf = ev.url.toLowerCase().endsWith('.pdf');
                  const isImage =
                    !isPdf &&
                    (ev.url.startsWith('http') ||
                      ev.url.endsWith('.jpg') ||
                      ev.url.endsWith('.jpeg') ||
                      ev.url.endsWith('.png') ||
                      ev.url.endsWith('.webp'));
                  return (
                    <div
                      key={ev.id}
                      className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-3 flex flex-col justify-between space-y-2.5 group hover:border-zinc-700 transition-colors"
                    >
                      <div className="flex items-start justify-between">
                        {getTipoBadge(ev.tipo)}
                        <div className="flex items-center gap-1">
                          {isImage && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setLightboxUrl(ev.url)}
                              className="h-7 w-7 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 cursor-pointer"
                              title="Ampliar imagen"
                            >
                              <Maximize2 className="h-3.5 w-3.5" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDelete(ev.id)}
                            disabled={deletingId === ev.id}
                            className="h-7 w-7 text-red-400 hover:text-red-300 hover:bg-red-950/40 cursor-pointer"
                            title="Eliminar evidencia"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        {isImage ? (
                          <button
                            type="button"
                            onClick={() => setLightboxUrl(ev.url)}
                            className="block w-full h-32 rounded-lg overflow-hidden bg-zinc-900 border border-zinc-800 cursor-pointer"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={ev.url}
                              alt={ev.descripcion || 'Evidencia de instalación'}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                          </button>
                        ) : (
                          <a
                            href={ev.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block p-3 bg-zinc-900 rounded font-mono text-xs text-blue-400 hover:text-blue-300 truncate border border-zinc-800"
                          >
                            {isPdf ? '📄 Ver documento PDF' : ev.url}
                          </a>
                        )}

                        {ev.descripcion && (
                          <p className="text-xs text-zinc-300">&quot;{ev.descripcion}&quot;</p>
                        )}
                        <span className="text-[10px] text-zinc-500 tabular-nums block">
                          Registrado: {formatDate(ev.createdAt)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </Modal>

      {lightboxUrl && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 p-4 backdrop-blur-xs"
          onClick={() => setLightboxUrl(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxUrl(null)}
            className="absolute top-4 right-4 rounded-lg border border-zinc-700 bg-zinc-900 p-2 text-zinc-200 hover:bg-zinc-800"
          >
            <X className="h-4 w-4" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={lightboxUrl}
            alt="Vista ampliada"
            className="max-h-[88vh] max-w-[92vw] rounded-xl border border-zinc-800 object-contain shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </>
  );
}
