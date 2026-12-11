'use client';

import React, { useRef, useState } from 'react';
import { Camera, FileUp, Loader2, Trash2, UploadCloud } from 'lucide-react';
import { toast } from 'sonner';
import { UploadFolder, uploadsService } from '@/services/uploads.service';
import { cn, getErrorMessage } from '@/lib/utils';

export interface FileUploadDropzoneProps {
  folder: UploadFolder;
  value?: string;
  onUploaded: (url: string) => void;
  onClear?: () => void;
  accept?: string;
  allowCamera?: boolean;
  label?: string;
  helperText?: string;
  compact?: boolean;
}

export function FileUploadDropzone({
  folder,
  value,
  onUploaded,
  onClear,
  accept = 'image/jpeg,image/png,image/webp,application/pdf',
  allowCamera = false,
  label = 'Arrastra un archivo aquí o haz clic para seleccionarlo',
  helperText = 'JPG, PNG, WEBP o PDF · Máx. 8 MB',
  compact = false,
}: FileUploadDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);

  const handleFile = async (file?: File) => {
    if (!file) return;
    setUploading(true);
    try {
      const result = await uploadsService.upload(file, folder);
      onUploaded(result.url);
      toast.success('Archivo subido correctamente');
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'No se pudo subir el archivo'));
    } finally {
      setUploading(false);
    }
  };

  const isPdf = value?.toLowerCase().endsWith('.pdf');

  return (
    <div className="space-y-2">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const file = e.dataTransfer.files?.[0];
          void handleFile(file);
        }}
        className={cn(
          'relative rounded-xl border border-dashed transition-colors',
          dragging
            ? 'border-blue-500 bg-blue-950/20'
            : 'border-zinc-700/90 bg-zinc-950/60 hover:border-zinc-600',
          compact ? 'p-3' : 'p-4'
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            void handleFile(file);
          }}
        />
        {allowCamera && (
          <input
            ref={cameraRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              void handleFile(file);
            }}
          />
        )}

        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <button
            type="button"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
            className="flex flex-1 items-center gap-3 text-left cursor-pointer disabled:opacity-60 w-full"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 text-blue-400">
              {uploading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <UploadCloud className="h-5 w-5" />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-zinc-200 truncate">
                {uploading ? 'Subiendo archivo...' : label}
              </p>
              <p className="text-[11px] text-zinc-500">{helperText}</p>
            </div>
          </button>

          <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto justify-end">
            <button
              type="button"
              disabled={uploading}
              onClick={() => inputRef.current?.click()}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 text-xs font-medium text-zinc-200 hover:bg-zinc-800 cursor-pointer"
            >
              <FileUp className="h-3.5 w-3.5 text-blue-400" />
              Elegir
            </button>

            {allowCamera && (
              <button
                type="button"
                disabled={uploading}
                onClick={() => cameraRef.current?.click()}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20 cursor-pointer"
              >
                <Camera className="h-3.5 w-3.5" />
                Cámara
              </button>
            )}
          </div>
        </div>
      </div>

      {value && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-zinc-800 bg-zinc-950/80 p-2">
          <div className="flex items-center gap-2.5 min-w-0">
            {isPdf ? (
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded border border-zinc-800 bg-zinc-900 text-[10px] font-mono font-bold text-red-400">
                PDF
              </div>
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={value}
                alt="Vista previa"
                className="h-9 w-9 shrink-0 rounded border border-zinc-800 bg-zinc-900 object-cover"
              />
            )}
            <span className="truncate font-mono text-[11px] text-zinc-400">{value}</span>
          </div>

          {onClear && (
            <button
              type="button"
              onClick={onClear}
              title="Quitar archivo"
              className="rounded p-1 text-zinc-500 hover:bg-red-500/10 hover:text-red-400 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
