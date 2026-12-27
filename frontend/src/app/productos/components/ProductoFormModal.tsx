import React, { useEffect, useState } from 'react';
import { useForm, useWatch, Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { productoSchema, ProductoFormValues } from '../schemas';
import { Producto } from '@/services/productos.service';
import { Marca } from '@/services/marcas.service';
import { Categoria } from '@/services/categorias.service';
import { Proveedor } from '@/services/proveedores.service';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Package,
  Cpu,
  Image as ImageIcon,
  ChevronDown,
  ChevronUp,
  Wand2,
  PlusCircle,
} from 'lucide-react';
import { SearchableSelect } from '@/components/shared/SearchableSelect';
import { FileUploadDropzone } from '@/components/shared/FileUploadDropzone';
import { formatCurrency } from '@/lib/utils';

interface ProductoFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (values: ProductoFormValues) => Promise<boolean>;
  initialData?: Producto | null;
  duplicateFrom?: Producto | null;
  marcas: Marca[];
  categorias: Categoria[];
  proveedores: Proveedor[];
}

const MARGIN_PRESETS = [20, 30, 35, 40, 50];

function generateSku(categoriaNombre?: string): string {
  const prefix = (categoriaNombre || 'PRD')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z]/g, '')
    .slice(0, 3)
    .toUpperCase() || 'PRD';
  const suffix = String(Math.floor(1000 + Math.random() * 9000));
  return `${prefix}-${suffix}`;
}

export function ProductoFormModal({
  open,
  onOpenChange,
  onSubmit,
  initialData,
  duplicateFrom,
  marcas,
  categorias,
  proveedores,
}: ProductoFormModalProps) {
  const isEditing = Boolean(initialData);
  const [loading, setLoading] = useState(false);
  const [showMedia, setShowMedia] = useState(false);
  const [showTech, setShowTech] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    control,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<ProductoFormValues>({
    resolver: zodResolver(productoSchema) as unknown as Resolver<ProductoFormValues>,
    defaultValues: {
      codigoInterno: '',
      nombre: '',
      modelo: '',
      descripcion: '',
      imagenUrl: '',
      activo: true,
      marcaId: '',
      categoriaId: '',
      proveedorId: '',
      precioCompra: 0,
      margenPorcentaje: 35,
      garantiaMeses: 12,
      stock: 1,
      resolucion: '',
      tecnologia: '',
      tipo: '',
      lente: '',
      audio: '',
      visionNocturna: '',
      alimentacion: '',
      proteccionIP: '',
    },
  });

  const watchPrecioCompra = useWatch({ control, name: 'precioCompra' }) || 0;
  const watchMargenPorcentaje = useWatch({ control, name: 'margenPorcentaje' }) || 0;
  const watchMarcaId = useWatch({ control, name: 'marcaId' }) || '';
  const watchCategoriaId = useWatch({ control, name: 'categoriaId' }) || '';
  const watchProveedorId = useWatch({ control, name: 'proveedorId' }) || '';
  const watchImagenUrl = useWatch({ control, name: 'imagenUrl' }) || '';

  const calculatedPrecioVenta = Number(
    (Number(watchPrecioCompra) + Number(watchPrecioCompra) * (Number(watchMargenPorcentaje) / 100)).toFixed(2)
  );

  useEffect(() => {
    if (!open) return;

    const source = initialData || duplicateFrom;
    if (source) {
      const cat = categorias.find((c) => c.id === source.categoriaId);
      reset({
        codigoInterno: initialData ? source.codigoInterno : generateSku(cat?.nombre),
        nombre: initialData ? source.nombre : `${source.nombre} (Copia)`,
        modelo: source.modelo || '',
        descripcion: source.descripcion || '',
        imagenUrl: source.imagenUrl || '',
        activo: source.activo,
        marcaId: source.marcaId,
        categoriaId: source.categoriaId,
        proveedorId: source.proveedorId,
        precioCompra: Number(source.precioCompra),
        margenPorcentaje: Number(source.margenPorcentaje),
        garantiaMeses: source.garantiaMeses,
        stock: source.stock ?? 1,
        resolucion: source.resolucion || '',
        tecnologia: source.tecnologia || '',
        tipo: source.tipo || '',
        lente: source.lente || '',
        audio: source.audio || '',
        visionNocturna: source.visionNocturna || '',
        alimentacion: source.alimentacion || '',
        proteccionIP: source.proteccionIP || '',
      });
    } else {
      const defaultCat = categorias[0];
      reset({
        codigoInterno: generateSku(defaultCat?.nombre),
        nombre: '',
        modelo: '',
        descripcion: '',
        imagenUrl: '',
        activo: true,
        marcaId: marcas[0]?.id || '',
        categoriaId: defaultCat?.id || '',
        proveedorId: proveedores[0]?.id || '',
        precioCompra: 0,
        margenPorcentaje: 35,
        garantiaMeses: 12,
        stock: 1,
        resolucion: '',
        tecnologia: '',
        tipo: '',
        lente: '',
        audio: '',
        visionNocturna: '',
        alimentacion: '',
        proteccionIP: '',
      });
    }
  }, [open, initialData, duplicateFrom, reset, marcas, categorias, proveedores]);

  const handleAutoSku = () => {
    const cat = categorias.find((c) => c.id === watchCategoriaId);
    setValue('codigoInterno', generateSku(cat?.nombre), { shouldValidate: true, shouldDirty: true });
  };

  const submitWithMode = async (values: ProductoFormValues, createAnother: boolean) => {
    setLoading(true);
    const success = await onSubmit(values);
    setLoading(false);
    if (!success) return;

    if (createAnother && !isEditing) {
      const current = getValues();
      const cat = categorias.find((c) => c.id === current.categoriaId);
      reset({
        ...current,
        codigoInterno: generateSku(cat?.nombre),
        nombre: '',
        modelo: '',
        descripcion: '',
        imagenUrl: '',
      });
    } else {
      onOpenChange(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          setShowMedia(false);
          setShowTech(false);
        }
        onOpenChange(nextOpen);
      }}
    >
      <DialogContent className="sm:max-w-2xl border-zinc-800 bg-zinc-900 text-zinc-100 max-h-[88dvh] sm:max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-white text-base sm:text-lg flex items-center gap-2 pr-9">
            <Package className="h-5 w-5 text-blue-400 shrink-0" />
            {isEditing
              ? 'Editar Producto'
              : duplicateFrom
              ? 'Duplicar Producto'
              : 'Nuevo Producto Rápido'}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit((vals) => submitWithMode(vals, false))} className="space-y-4 py-1">
          {/* Bloque 1: Identificación básica */}
          <div className="space-y-3 rounded-xl border border-zinc-800/80 bg-zinc-950/40 p-3.5 sm:p-4">
            <div>
              <label className="text-xs font-semibold text-zinc-300 block mb-1">
                Nombre del Producto <span className="text-red-400">*</span>
              </label>
              <Input
                {...register('nombre')}
                placeholder="Ej: Cámara Domo IP 4MP Full Color"
                className="h-10 bg-zinc-950/80 border-zinc-800 text-white placeholder:text-zinc-600 focus:border-blue-500"
              />
              {errors.nombre && (
                <p className="text-xs text-red-400 mt-1">{errors.nombre.message}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-zinc-300">
                    SKU / Código <span className="text-red-400">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={handleAutoSku}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-400 hover:text-blue-300 cursor-pointer"
                  >
                    <Wand2 className="h-3 w-3" />
                    Generar SKU
                  </button>
                </div>
                <Input
                  {...register('codigoInterno')}
                  placeholder="Ej: CAM-4821"
                  className="h-10 bg-zinc-950/80 border-zinc-800 text-white font-mono placeholder:text-zinc-600 focus:border-blue-500"
                />
                {errors.codigoInterno && (
                  <p className="text-xs text-red-400 mt-1">{errors.codigoInterno.message}</p>
                )}
              </div>

              <div>
                <label className="text-xs font-semibold text-zinc-300 block mb-1">
                  Modelo Fabricante
                </label>
                <Input
                  {...register('modelo')}
                  placeholder="Ej: DH-IPC-HDW1431S"
                  className="h-10 bg-zinc-950/80 border-zinc-800 text-white placeholder:text-zinc-600 focus:border-blue-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-semibold text-zinc-300 block mb-1">
                  Categoría <span className="text-red-400">*</span>
                </label>
                <SearchableSelect
                  options={categorias.map((c) => ({ value: c.id, label: c.nombre }))}
                  value={watchCategoriaId}
                  onChange={(val) => setValue('categoriaId', val, { shouldValidate: true })}
                  placeholder="Categoría..."
                  searchPlaceholder="Buscar categoría..."
                />
                {errors.categoriaId && (
                  <p className="text-xs text-red-400 mt-1">{errors.categoriaId.message}</p>
                )}
              </div>

              <div>
                <label className="text-xs font-semibold text-zinc-300 block mb-1">
                  Marca <span className="text-red-400">*</span>
                </label>
                <SearchableSelect
                  options={marcas.map((m) => ({ value: m.id, label: m.nombre }))}
                  value={watchMarcaId}
                  onChange={(val) => setValue('marcaId', val, { shouldValidate: true })}
                  placeholder="Marca..."
                  searchPlaceholder="Buscar marca..."
                />
                {errors.marcaId && (
                  <p className="text-xs text-red-400 mt-1">{errors.marcaId.message}</p>
                )}
              </div>

              <div>
                <label className="text-xs font-semibold text-zinc-300 block mb-1">
                  Proveedor <span className="text-red-400">*</span>
                </label>
                <SearchableSelect
                  options={proveedores.map((p) => ({ value: p.id, label: p.nombre }))}
                  value={watchProveedorId}
                  onChange={(val) => setValue('proveedorId', val, { shouldValidate: true })}
                  placeholder="Proveedor..."
                  searchPlaceholder="Buscar proveedor..."
                />
                {errors.proveedorId && (
                  <p className="text-xs text-red-400 mt-1">{errors.proveedorId.message}</p>
                )}
              </div>
            </div>
          </div>

          {/* Bloque 2: Precio y Margen en el mismo flujo */}
          <div className="space-y-3 rounded-xl border border-zinc-800/80 bg-zinc-950/40 p-3.5 sm:p-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="text-xs font-semibold text-zinc-300 block mb-1">
                  Costo Compra <span className="text-red-400">*</span>
                </label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  {...register('precioCompra', { valueAsNumber: true })}
                  className="h-10 bg-zinc-950/80 border-zinc-800 text-white font-mono focus:border-blue-500"
                />
                {errors.precioCompra && (
                  <p className="text-xs text-red-400 mt-1">{errors.precioCompra.message}</p>
                )}
              </div>

              <div>
                <label className="text-xs font-semibold text-zinc-300 block mb-1">
                  Margen (%) <span className="text-red-400">*</span>
                </label>
                <Input
                  type="number"
                  step="0.1"
                  min="0"
                  {...register('margenPorcentaje', { valueAsNumber: true })}
                  className="h-10 bg-zinc-950/80 border-zinc-800 text-white font-mono focus:border-blue-500"
                />
                {errors.margenPorcentaje && (
                  <p className="text-xs text-red-400 mt-1">{errors.margenPorcentaje.message}</p>
                )}
              </div>

              <div>
                <label className="text-xs font-semibold text-zinc-300 block mb-1">
                  Stock
                </label>
                <Input
                  type="number"
                  min="0"
                  {...register('stock', { valueAsNumber: true })}
                  className="h-10 bg-zinc-950/80 border-zinc-800 text-white font-mono focus:border-blue-500"
                />
                {errors.stock && (
                  <p className="text-xs text-red-400 mt-1">{errors.stock.message}</p>
                )}
              </div>

              <div>
                <label className="text-xs font-semibold text-zinc-300 block mb-1">
                  Garantía (meses)
                </label>
                <Input
                  type="number"
                  min="0"
                  {...register('garantiaMeses', { valueAsNumber: true })}
                  className="h-10 bg-zinc-950/80 border-zinc-800 text-white font-mono focus:border-blue-500"
                />
              </div>
            </div>

            {/* Presets de margen rápido + Precio Venta en vivo */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[11px] text-zinc-500 mr-1">Margen rápido:</span>
                {MARGIN_PRESETS.map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => setValue('margenPorcentaje', pct, { shouldValidate: true, shouldDirty: true })}
                    className={`h-7 rounded-full px-2.5 text-[11px] font-mono font-medium transition-colors cursor-pointer ${
                      Number(watchMargenPorcentaje) === pct
                        ? 'bg-blue-600 text-white'
                        : 'border border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {pct}%
                  </button>
                ))}
              </div>

              <div className="flex items-baseline gap-2 rounded-lg border border-emerald-500/25 bg-emerald-950/20 px-3 py-1.5 ml-auto">
                <span className="text-[11px] text-emerald-300/80">Venta:</span>
                <span className="font-mono text-base font-bold text-emerald-400 tabular-nums">
                  {formatCurrency(calculatedPrecioVenta)}
                </span>
              </div>
            </div>
          </div>

          {/* Bloque 3 Colapsable: Imagen y Descripción */}
          <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/30 overflow-hidden">
            <button
              type="button"
              onClick={() => setShowMedia((prev) => !prev)}
              className="flex w-full items-center justify-between px-4 py-3 text-left text-xs font-semibold text-zinc-300 hover:bg-zinc-900/50 cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <ImageIcon className="h-4 w-4 text-blue-400" />
                Imagen y Descripción Comercial (Opcional)
              </span>
              {showMedia ? <ChevronUp className="h-4 w-4 text-zinc-500" /> : <ChevronDown className="h-4 w-4 text-zinc-500" />}
            </button>

            {showMedia && (
              <div className="border-t border-zinc-800/80 p-4 space-y-3">
                <FileUploadDropzone
                  folder="productos"
                  value={watchImagenUrl}
                  accept="image/jpeg,image/png,image/webp"
                  helperText="JPG, PNG o WEBP · Máx. 8 MB"
                  compact
                  onUploaded={(url) => setValue('imagenUrl', url, { shouldDirty: true })}
                  onClear={() => setValue('imagenUrl', '', { shouldDirty: true })}
                />
                <Input
                  {...register('imagenUrl')}
                  placeholder="O pega URL externa de imagen..."
                  className="bg-zinc-950/80 border-zinc-800 text-white text-xs font-mono placeholder:text-zinc-600"
                />
                <Textarea
                  {...register('descripcion')}
                  placeholder="Descripción breve para mostrar en la cotización..."
                  rows={2}
                  className="bg-zinc-950/80 border-zinc-800 text-white text-sm placeholder:text-zinc-600"
                />
              </div>
            )}
          </div>

          {/* Bloque 4 Colapsable: Ficha Técnica */}
          <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/30 overflow-hidden">
            <button
              type="button"
              onClick={() => setShowTech((prev) => !prev)}
              className="flex w-full items-center justify-between px-4 py-3 text-left text-xs font-semibold text-zinc-300 hover:bg-zinc-900/50 cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-emerald-400" />
                Ficha Técnica CCTV (Opcional)
              </span>
              {showTech ? <ChevronUp className="h-4 w-4 text-zinc-500" /> : <ChevronDown className="h-4 w-4 text-zinc-500" />}
            </button>

            {showTech && (
              <div className="border-t border-zinc-800/80 p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input {...register('resolucion')} placeholder="Resolución (ej: 4MP / 1080p)" className="bg-zinc-950/80 border-zinc-800 text-white text-xs" />
                <Input {...register('tecnologia')} placeholder="Tecnología (ej: IP / HDCVI)" className="bg-zinc-950/80 border-zinc-800 text-white text-xs" />
                <Input {...register('tipo')} placeholder="Gabinete (ej: Domo / Bala / NVR)" className="bg-zinc-950/80 border-zinc-800 text-white text-xs" />
                <Input {...register('lente')} placeholder="Lente (ej: 2.8mm fijo)" className="bg-zinc-950/80 border-zinc-800 text-white text-xs" />
                <Input {...register('audio')} placeholder="Audio (ej: Micrófono integrado)" className="bg-zinc-950/80 border-zinc-800 text-white text-xs" />
                <Input {...register('visionNocturna')} placeholder="Visión nocturna (ej: Smart IR 30m)" className="bg-zinc-950/80 border-zinc-800 text-white text-xs" />
                <Input {...register('alimentacion')} placeholder="Alimentación (ej: 12V DC / PoE)" className="bg-zinc-950/80 border-zinc-800 text-white text-xs" />
                <Input {...register('proteccionIP')} placeholder="Protección (ej: IP67 / IK10)" className="bg-zinc-950/80 border-zinc-800 text-white text-xs" />
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 px-1">
            <input
              type="checkbox"
              id="activo"
              {...register('activo')}
              className="h-4 w-4 rounded border-zinc-800 bg-zinc-950 text-blue-600 focus:ring-blue-500"
            />
            <label htmlFor="activo" className="text-xs text-zinc-300 cursor-pointer font-medium">
              Producto activo para catálogo y cotizaciones
            </label>
          </div>

          <DialogFooter className="pt-3 border-t border-zinc-800 gap-2 flex-col sm:flex-row">
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              className="w-full sm:w-auto border border-zinc-800 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200 cursor-pointer"
            >
              Cancelar
            </Button>
            {!isEditing && (
              <Button
                type="button"
                variant="outline"
                disabled={loading}
                onClick={handleSubmit((vals) => submitWithMode(vals, true))}
                className="w-full sm:w-auto border-blue-500/30 bg-blue-500/10 text-blue-300 hover:bg-blue-500/20 cursor-pointer gap-1.5"
              >
                <PlusCircle className="h-4 w-4" />
                Guardar y otro
              </Button>
            )}
            <Button
              type="submit"
              disabled={loading}
              className="w-full sm:w-auto bg-blue-600 hover:bg-blue-500 text-white font-medium shadow-lg shadow-blue-600/20 cursor-pointer disabled:opacity-50"
            >
              {loading ? 'Guardando...' : isEditing ? 'Guardar Cambios' : 'Crear Producto'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
