'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import {
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  Bot,
  ChevronDown,
  ChevronUp,
  Eye,
  FileText,
  GripVertical,
  Minus,
  Package,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  Trash2,
  UserPlus,
  Wrench,
} from 'lucide-react';
import { Cliente, CreateClienteInput, clientesService } from '@/services/clientes.service';
import { Producto, productosService } from '@/services/productos.service';
import {
  Cotizacion,
  CotizacionDetalleTipo,
  CotizacionEstado,
  cotizacionesService,
} from '@/services/cotizaciones.service';
import { CotizacionIvaModo, CotizacionTipoDocumento } from '@/services/empresa.service';
import { useEmpresa } from '@/context/EmpresaContext';
import { formatCurrency, getErrorMessage } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Modal, PageHeader, SearchableSelect } from '@/components/shared';
import { ClienteFormModal } from '@/app/clientes/components/ClienteFormModal';
import { ProductoDetailsModal } from '@/app/productos/components/ProductoDetailsModal';
import { AiQuoteAssistantModal } from './AiQuoteAssistantModal';
import { AiDraftQuoteItem } from '@/services/ai-agent.service';

interface FormItem {
  productoId?: string;
  tipo: CotizacionDetalleTipo;
  nombre: string;
  descripcion?: string;
  cantidad: number;
  precioUnit: number;
}

const QUICK_SERVICES: Array<{ label: string; nombre: string; descripcion: string }> = [
  {
    label: '+ Instalación cámara',
    nombre: 'Instalación y configuración de cámara de seguridad',
    descripcion: 'Montaje físico, ponchado de conectores, ajuste de ángulo y pruebas.',
  },
  {
    label: '+ Config. DVR/NVR + App',
    nombre: 'Configuración de DVR/NVR y visualización móvil',
    descripcion: 'Configuración de grabación, red local y acceso remoto desde app móvil.',
  },
  {
    label: '+ Cableado / Ductería',
    nombre: 'Tendido de cableado estructurado y canalización',
    descripcion: 'Instalación de cable UTP/coaxial con tubería o canaleta de protección.',
  },
];

export interface CotizacionEditorProps {
  initialData?: Cotizacion | null;
  defaultClienteId?: string;
}

export function CotizacionEditor({ initialData, defaultClienteId }: CotizacionEditorProps) {
  const router = useRouter();
  const { empresa } = useEmpresa();
  const isEditing = Boolean(initialData);

  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [productos, setProductos] = useState<Producto[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);

  const [clienteId, setClienteId] = useState(initialData?.clienteId || defaultClienteId || '');
  const [estado, setEstado] = useState<CotizacionEstado>(initialData?.estado || 'BORRADOR');
  const [tipoDocumento, setTipoDocumento] = useState<CotizacionTipoDocumento>(
    initialData?.tipoDocumento || 'COTIZACION'
  );
  const [validezDias, setValidezDias] = useState<number>(
    initialData?.validezDias ?? empresa.validezDiasDefault ?? 15
  );
  const [formaPago, setFormaPago] = useState<string>(
    initialData?.formaPago ?? empresa.formaPagoDefault ?? '50% al aprobar la cotización / 50% al entregar.'
  );
  const [tiempoEjecucion, setTiempoEjecucion] = useState<string>(
    initialData?.tiempoEjecucion ?? empresa.tiempoEjecucionDefault ?? '2 a 3 días hábiles tras aprobación.'
  );
  const [garantiaTexto, setGarantiaTexto] = useState<string>(
    initialData?.garantiaTexto ?? empresa.garantiaDefault ?? '12 meses de garantía directa por defectos de fábrica e instalación.'
  );
  const [ivaModo, setIvaModo] = useState<CotizacionIvaModo>(
    initialData?.ivaModo ?? empresa.ivaModoDefault ?? 'INCLUIDO'
  );
  const [porcentajeIva, setPorcentajeIva] = useState<number>(
    initialData ? Number(initialData.porcentajeIva ?? 0) : Number(empresa.porcentajeIvaDefault ?? 19)
  );
  const [observaciones, setObservaciones] = useState(initialData?.observaciones || '');
  const [descuento, setDescuento] = useState<number>(
    initialData ? Number(initialData.descuento) || 0 : 0
  );
  const [items, setItems] = useState<FormItem[]>(() =>
    initialData
      ? initialData.detalles.map((d) => ({
          productoId: d.productoId || undefined,
          tipo: d.tipo,
          nombre: d.nombre,
          descripcion: d.descripcion || undefined,
          cantidad: d.cantidad,
          precioUnit: Number(d.precioUnit),
        }))
      : []
  );

  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogBrand, setCatalogBrand] = useState('');
  const [catalogCategory, setCatalogCategory] = useState('');
  const [catalogVisibleLimit, setCatalogVisibleLimit] = useState(80);
  const [refreshingCatalog, setRefreshingCatalog] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [quickClientOpen, setQuickClientOpen] = useState(false);
  const [catalogModalOpen, setCatalogModalOpen] = useState(false);
  const [conditionsOpen, setConditionsOpen] = useState(false);
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [viewingProducto, setViewingProducto] = useState<Producto | null>(null);
  const [productDetailsOpen, setProductDetailsOpen] = useState(false);

  // Persistencia automática de borrador en navegador
  const draftKey = isEditing && initialData
    ? `seguritymz_quote_draft:${initialData.id}`
    : 'seguritymz_quote_draft:new';
  const draftHydratedRef = useRef(false);
  const [draftRestored, setDraftRestored] = useState(false);

  const productsHref = `/productos?returnTo=${encodeURIComponent(
    isEditing && initialData ? `/cotizaciones/${initialData.id}/editar` : '/cotizaciones/nueva'
  )}`;

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const [firstClientes, prodRes] = await Promise.all([
          clientesService.getAll({ limit: 100, sortBy: 'nombre', sortOrder: 'asc' }),
          productosService.getAll({ limit: 500, activo: true, sortBy: 'nombre', sortOrder: 'asc' }),
        ]);

        let allClientes = [...firstClientes.data];
        if (firstClientes.total > allClientes.length) {
          const totalPages = Math.ceil(firstClientes.total / 100);
          const extra = await Promise.all(
            Array.from({ length: totalPages - 1 }, (_, i) =>
              clientesService.getAll({
                page: i + 2,
                limit: 100,
                sortBy: 'nombre',
                sortOrder: 'asc',
              })
            )
          );
          for (const res of extra) {
            allClientes = allClientes.concat(res.data);
          }
        }

        let allProductos = [...prodRes.data];
        if (prodRes.total > allProductos.length) {
          const totalProdPages = Math.ceil(prodRes.total / 500);
          const extraProds = await Promise.all(
            Array.from({ length: totalProdPages - 1 }, (_, i) =>
              productosService.getAll({
                page: i + 2,
                limit: 500,
                activo: true,
                sortBy: 'nombre',
                sortOrder: 'asc',
              })
            )
          );
          for (const res of extraProds) {
            allProductos = allProductos.concat(res.data);
          }
        }

        if (active) {
          setClientes(allClientes);
          setProductos(allProductos);
        }
      } catch (err: unknown) {
        if (active) toast.error(getErrorMessage(err, 'Error al cargar clientes y productos'));
      } finally {
        if (active) setCatalogLoading(false);
      }
    }, 0);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, []);

  const clienteOptions = useMemo(
    () =>
      clientes.map((c) => ({
        value: c.id,
        label: c.nombre,
        sublabel: [c.identificacion, c.telefono].filter(Boolean).join(' · ') || undefined,
        keywords: `${c.email || ''} ${c.direccion || ''}`,
      })),
    [clientes]
  );

  const loadAllActiveProductos = async () => {
    const prodRes = await productosService.getAll({
      limit: 500,
      activo: true,
      sortBy: 'nombre',
      sortOrder: 'asc',
    });
    let allProductos = [...prodRes.data];
    if (prodRes.total > allProductos.length) {
      const totalProdPages = Math.ceil(prodRes.total / 500);
      const extraProds = await Promise.all(
        Array.from({ length: totalProdPages - 1 }, (_, i) =>
          productosService.getAll({
            page: i + 2,
            limit: 500,
            activo: true,
            sortBy: 'nombre',
            sortOrder: 'asc',
          })
        )
      );
      for (const res of extraProds) {
        allProductos = allProductos.concat(res.data);
      }
    }
    return allProductos;
  };

  const handleRefreshCatalog = async () => {
    setRefreshingCatalog(true);
    try {
      const allProductos = await loadAllActiveProductos();
      setProductos(allProductos);
      toast.success(`Catálogo actualizado (${allProductos.length} productos)`);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'No se pudo actualizar el catálogo'));
    } finally {
      setRefreshingCatalog(false);
    }
  };

  // Restaurar borrador local al montar
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem(draftKey);
      if (raw) {
        const saved = JSON.parse(raw) as {
          clienteId?: string;
          estado?: CotizacionEstado;
          tipoDocumento?: CotizacionTipoDocumento;
          validezDias?: number;
          formaPago?: string;
          tiempoEjecucion?: string;
          garantiaTexto?: string;
          ivaModo?: CotizacionIvaModo;
          porcentajeIva?: number;
          observaciones?: string;
          descuento?: number;
          items?: FormItem[];
        };
        if (typeof saved.clienteId === 'string') setClienteId(saved.clienteId);
        if (saved.estado) setEstado(saved.estado);
        if (saved.tipoDocumento) setTipoDocumento(saved.tipoDocumento);
        if (typeof saved.validezDias === 'number') setValidezDias(saved.validezDias);
        if (typeof saved.formaPago === 'string') setFormaPago(saved.formaPago);
        if (typeof saved.tiempoEjecucion === 'string') setTiempoEjecucion(saved.tiempoEjecucion);
        if (typeof saved.garantiaTexto === 'string') setGarantiaTexto(saved.garantiaTexto);
        if (saved.ivaModo) setIvaModo(saved.ivaModo);
        if (typeof saved.porcentajeIva === 'number') setPorcentajeIva(saved.porcentajeIva);
        if (typeof saved.observaciones === 'string') setObservaciones(saved.observaciones);
        if (typeof saved.descuento === 'number') setDescuento(saved.descuento);
        if (Array.isArray(saved.items)) setItems(saved.items);
        setDraftRestored(true);
      }
    } catch {
      // ignorar borrador corrupto
    } finally {
      draftHydratedRef.current = true;
    }
  }, [draftKey]);

  // Guardar borrador local automáticamente ante cualquier cambio
  useEffect(() => {
    if (!draftHydratedRef.current || typeof window === 'undefined') return;
    const isBlankNew =
      !isEditing &&
      !clienteId &&
      items.length === 0 &&
      !observaciones.trim() &&
      (Number(descuento) || 0) === 0;

    if (isBlankNew) {
      window.localStorage.removeItem(draftKey);
      return;
    }

    try {
      window.localStorage.setItem(
        draftKey,
        JSON.stringify({
          clienteId,
          estado,
          tipoDocumento,
          validezDias,
          formaPago,
          tiempoEjecucion,
          garantiaTexto,
          ivaModo,
          porcentajeIva,
          observaciones,
          descuento,
          items,
          updatedAt: Date.now(),
        })
      );
    } catch {
      // ignorar errores de cuota en storage
    }
  }, [
    draftKey,
    isEditing,
    clienteId,
    estado,
    tipoDocumento,
    validezDias,
    formaPago,
    tiempoEjecucion,
    garantiaTexto,
    ivaModo,
    porcentajeIva,
    observaciones,
    descuento,
    items,
  ]);

  const handleDiscardDraft = () => {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(draftKey);
    }
    setClienteId(initialData?.clienteId || defaultClienteId || '');
    setEstado(initialData?.estado || 'BORRADOR');
    setTipoDocumento(initialData?.tipoDocumento || 'COTIZACION');
    setValidezDias(initialData?.validezDias ?? empresa.validezDiasDefault ?? 15);
    setFormaPago(
      initialData?.formaPago ??
        empresa.formaPagoDefault ??
        '50% al aprobar la cotización / 50% al entregar.'
    );
    setTiempoEjecucion(
      initialData?.tiempoEjecucion ??
        empresa.tiempoEjecucionDefault ??
        '2 a 3 días hábiles tras aprobación.'
    );
    setGarantiaTexto(
      initialData?.garantiaTexto ??
        empresa.garantiaDefault ??
        '12 meses de garantía directa por defectos de fábrica e instalación.'
    );
    setIvaModo(initialData?.ivaModo ?? empresa.ivaModoDefault ?? 'INCLUIDO');
    setPorcentajeIva(
      initialData
        ? Number(initialData.porcentajeIva ?? 0)
        : Number(empresa.porcentajeIvaDefault ?? 19)
    );
    setObservaciones(initialData?.observaciones || '');
    setDescuento(initialData ? Number(initialData.descuento) || 0 : 0);
    setItems(
      initialData
        ? initialData.detalles.map((d) => ({
            productoId: d.productoId || undefined,
            tipo: d.tipo,
            nombre: d.nombre,
            descripcion: d.descripcion || undefined,
            cantidad: d.cantidad,
            precioUnit: Number(d.precioUnit),
          }))
        : []
    );
    setDraftRestored(false);
    toast.success('Borrador local descartado');
  };

  const availableBrands = useMemo(() => {
    const set = new Set<string>();
    for (const p of productos) {
      if (p.marca?.nombre) set.add(p.marca.nombre);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [productos]);

  const availableCategories = useMemo(() => {
    const set = new Set<string>();
    for (const p of productos) {
      if (p.categoria?.nombre) set.add(p.categoria.nombre);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [productos]);

  const filteredProductos = useMemo(() => {
    const tokens = catalogSearch.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return productos.filter((p) => {
      if (catalogBrand && p.marca?.nombre !== catalogBrand) return false;
      if (catalogCategory && p.categoria?.nombre !== catalogCategory) return false;
      if (tokens.length === 0) return true;
      const target = `${p.nombre} ${p.codigoInterno} ${p.modelo || ''} ${p.marca?.nombre || ''} ${p.categoria?.nombre || ''} ${p.descripcion || ''}`.toLowerCase();
      return tokens.every((t) => target.includes(t));
    });
  }, [productos, catalogSearch, catalogBrand, catalogCategory]);

  const visibleProductos = useMemo(
    () => filteredProductos.slice(0, catalogVisibleLimit),
    [filteredProductos, catalogVisibleLimit]
  );

  const { totalProductos, totalServicios, subtotal, impuesto, total } = useMemo(() => {
    let prodSum = 0;
    let servSum = 0;
    for (const item of items) {
      const line = item.cantidad * item.precioUnit;
      if (item.tipo === 'PRODUCTO') prodSum += line;
      else servSum += line;
    }
    const sub = prodSum + servSum;
    const base = Math.max(0, sub - (Number(descuento) || 0));
    const tax =
      ivaModo === 'DISCRIMINADO'
        ? Math.round(base * ((Number(porcentajeIva) || 0) / 100) * 100) / 100
        : 0;
    return {
      totalProductos: prodSum,
      totalServicios: servSum,
      subtotal: sub,
      impuesto: tax,
      total: base + tax,
    };
  }, [items, descuento, ivaModo, porcentajeIva]);

  const handleAddProducto = (prod: Producto) => {
    setItems((prev) => {
      const existingIdx = prev.findIndex(
        (it) => it.tipo === 'PRODUCTO' && it.productoId === prod.id
      );
      if (existingIdx !== -1) {
        const updated = [...prev];
        updated[existingIdx] = {
          ...updated[existingIdx],
          cantidad: updated[existingIdx].cantidad + 1,
        };
        return updated;
      }
      return [
        ...prev,
        {
          productoId: prod.id,
          tipo: 'PRODUCTO',
          nombre: prod.nombre,
          descripcion:
            prod.descripcion ||
            `Modelo: ${prod.modelo || 'N/A'} - Marca: ${prod.marca?.nombre || 'N/A'}`,
          cantidad: 1,
          precioUnit: Number(prod.precioVenta),
        },
      ];
    });
    setErrors((prev) => ({ ...prev, items: '' }));
  };

  const productQtyMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of items) {
      if (item.tipo === 'PRODUCTO' && item.productoId) {
        map.set(item.productoId, (map.get(item.productoId) || 0) + item.cantidad);
      }
    }
    return map;
  }, [items]);

  const handleAddManualService = () => {
    setItems((prev) => [
      ...prev,
      {
        tipo: 'SERVICIO',
        nombre: '',
        descripcion: '',
        cantidad: 1,
        precioUnit: 0,
      },
    ]);
    setErrors((prev) => ({ ...prev, items: '' }));
  };

  const handleAddPresetService = (preset: { nombre: string; descripcion: string }) => {
    setItems((prev) => [
      ...prev,
      {
        tipo: 'SERVICIO',
        nombre: preset.nombre,
        descripcion: preset.descripcion,
        cantidad: 1,
        precioUnit: 0,
      },
    ]);
    setErrors((prev) => ({ ...prev, items: '' }));
    toast.success('Servicio agregado; ajusta el precio unitario');
  };

  const handleRemoveItem = (index: number) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleMoveItem = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    setItems((prev) => {
      const updated = [...prev];
      const [moved] = updated.splice(index, 1);
      updated.splice(target, 0, moved);
      return updated;
    });
  };

  const handleItemChange = (index: number, field: keyof FormItem, value: string | number) => {
    setItems((prev) => {
      const updated = [...prev];
      updated[index] = {
        ...updated[index],
        [field]: value,
      };
      return updated;
    });
  };

  const handleDragStart = (e: React.DragEvent<HTMLTableRowElement>, index: number) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent<HTMLTableRowElement>) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = (e: React.DragEvent<HTMLTableRowElement>, targetIndex: number) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === targetIndex) return;
    setItems((prev) => {
      const updated = [...prev];
      const [moved] = updated.splice(draggedIndex, 1);
      updated.splice(targetIndex, 0, moved);
      return updated;
    });
    setDraggedIndex(null);
  };

  const handleQuickCreateCliente = async (payload: CreateClienteInput): Promise<boolean> => {
    try {
      const created = await clientesService.create(payload);
      toast.success(`Cliente "${created.nombre}" creado y seleccionado`);
      setClientes((prev) => [created, ...prev]);
      setClienteId(created.id);
      setErrors((prev) => ({ ...prev, clienteId: '' }));
      return true;
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'Error al crear el cliente'));
      return false;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: Record<string, string> = {};

    if (!clienteId) newErrors.clienteId = 'Debe seleccionar un cliente';
    if (items.length === 0) newErrors.items = 'Agrega al menos un producto o servicio';

    items.forEach((item, index) => {
      if (!item.nombre.trim()) newErrors[`item_${index}_nombre`] = 'Requerido';
      if (item.cantidad <= 0) newErrors[`item_${index}_cantidad`] = 'Min 1';
      if (item.precioUnit < 0) newErrors[`item_${index}_precio`] = 'Inválido';
    });

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      toast.error('Revisa los campos obligatorios de la cotización');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        clienteId,
        observaciones: observaciones.trim() || undefined,
        descuento: Number(descuento) || 0,
        estado,
        tipoDocumento,
        validezDias: Number(validezDias) || 15,
        formaPago: formaPago.trim() || undefined,
        tiempoEjecucion: tiempoEjecucion.trim() || undefined,
        garantiaTexto: garantiaTexto.trim() || undefined,
        ivaModo,
        porcentajeIva: ivaModo === 'DISCRIMINADO' ? Number(porcentajeIva) || 0 : 0,
        detalles: items.map((item, idx) => ({
          ...item,
          orden: idx,
        })),
      };

      if (isEditing && initialData) {
        const updated = await cotizacionesService.update(initialData.id, payload);
        if (typeof window !== 'undefined') window.localStorage.removeItem(draftKey);
        toast.success(`Cotización #${updated.folio} actualizada`);
        router.push(`/cotizaciones/${updated.id}`);
      } else {
        const created = await cotizacionesService.create(payload);
        if (typeof window !== 'undefined') window.localStorage.removeItem(draftKey);
        toast.success(`Cotización #${created.folio} creada`);
        router.push(`/cotizaciones/${created.id}`);
      }
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'No se pudo guardar la cotización'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        icon={FileText}
        title={isEditing ? `Editar Cotización #${initialData?.folio}` : 'Nueva Cotización'}
        description="Selecciona un cliente, agrega equipos del catálogo o servicios de instalación y define condiciones comerciales."
        actions={
          <div className="flex items-center gap-2">
            <Link
              href={productsHref}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-blue-500/30 bg-blue-500/10 px-3 text-xs font-medium text-blue-300 hover:bg-blue-500/20 hover:text-blue-200 transition-colors"
              title="Ir al área completa de Productos (tu borrador de cotización se guarda automáticamente)"
            >
              <Package className="h-3.5 w-3.5" />
              Ver Productos
            </Link>
            <Link
              href={isEditing && initialData ? `/cotizaciones/${initialData.id}` : '/cotizaciones'}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900/70 px-3 text-xs font-medium text-zinc-300 hover:bg-zinc-800 hover:text-white transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Volver
            </Link>
          </div>
        }
      />

      {draftRestored && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-500/30 bg-blue-950/25 px-4 py-2.5 text-xs text-blue-200">
          <span>
            Borrador guardado automáticamente: puedes navegar a <strong>Productos</strong> u otros apartados sin perder esta cotización.
          </span>
          <button
            type="button"
            onClick={handleDiscardDraft}
            className="inline-flex items-center gap-1 rounded-lg border border-blue-400/30 bg-blue-500/10 px-2.5 py-1 text-[11px] font-medium text-blue-200 hover:bg-blue-500/20 cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
            Descartar borrador
          </button>
        </div>
      )}

      <form id="cotizacion-editor-form" onSubmit={handleSubmit} className="grid gap-5 lg:grid-cols-12 items-start pb-24 lg:pb-0">
        {/* Left Main Area (8 cols) */}
        <div className="lg:col-span-8 space-y-5 min-w-0">
          {/* Cliente, Tipo Documento & Estado */}
          <section className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-zinc-100">1. Cliente y Documento</h2>
              <button
                type="button"
                onClick={() => setQuickClientOpen(true)}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-blue-500/30 bg-blue-500/10 px-2.5 text-[11px] font-medium text-blue-300 hover:bg-blue-500/20 active:scale-95 transition-all cursor-pointer"
              >
                <UserPlus className="h-3.5 w-3.5" />
                Nuevo cliente
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-300">
                Cliente <span className="text-red-400">*</span>
              </label>
              <SearchableSelect
                options={clienteOptions}
                value={clienteId}
                onChange={(val) => {
                  setClienteId(val);
                  setErrors((prev) => ({ ...prev, clienteId: '' }));
                }}
                placeholder={catalogLoading ? 'Cargando clientes...' : 'Buscar o seleccionar cliente...'}
                searchPlaceholder="Filtrar por nombre, RUT/ID o teléfono..."
                disabled={catalogLoading}
              />
              {errors.clienteId && <p className="text-xs text-red-400">{errors.clienteId}</p>}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-8 space-y-1.5">
                <label className="text-xs font-medium text-zinc-300">Tipo de Documento</label>
                <div className="grid grid-cols-3 rounded-xl border border-zinc-800 bg-zinc-950/90 p-1 gap-1">
                  {[
                    { value: 'COTIZACION' as const, label: 'Cotización' },
                    { value: 'PROFORMA' as const, label: 'Proforma' },
                    { value: 'CUENTA_COBRO' as const, label: 'Cta. Cobro' },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setTipoDocumento(opt.value)}
                      className={`h-8 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                        tipoDocumento === opt.value
                          ? 'bg-blue-600 text-white shadow-sm'
                          : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="sm:col-span-4 space-y-1.5">
                <label className="text-xs font-medium text-zinc-300">Estado</label>
                <select
                  value={estado}
                  onChange={(e) => setEstado(e.target.value as CotizacionEstado)}
                  className="h-10 w-full rounded-xl border border-zinc-800 bg-zinc-950/80 px-3 text-sm text-zinc-100 focus:border-blue-500 focus:outline-none"
                >
                  <option value="BORRADOR">Borrador</option>
                  <option value="ENVIADA">Enviada</option>
                  <option value="APROBADA">Aprobada</option>
                  <option value="RECHAZADA">Rechazada</option>
                  <option value="VENCIDA">Vencida</option>
                </select>
              </div>
            </div>
          </section>

          {/* Items Section */}
          <section className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 overflow-hidden">
            <div className="border-b border-zinc-800/80 px-4 sm:px-5 py-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-zinc-100">
                  2. Productos y Servicios{' '}
                  <span className="ml-1 text-xs font-normal text-zinc-500 tabular-nums">
                    ({items.length})
                  </span>
                </h2>

                <div className="flex items-center gap-2 flex-wrap">
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setAiModalOpen(true)}
                    className="h-9 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs cursor-pointer shadow-sm"
                  >
                    <Bot className="h-3.5 w-3.5 mr-1.5" />
                    Asistente IA
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setCatalogModalOpen(true)}
                    className="h-9 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs cursor-pointer lg:hidden"
                  >
                    <Package className="h-3.5 w-3.5 mr-1.5" />
                    + Catálogo
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleAddManualService}
                    className="h-9 rounded-xl border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20 text-xs cursor-pointer"
                  >
                    <Wrench className="h-3.5 w-3.5 mr-1.5" />
                    + Servicio
                  </Button>
                </div>
              </div>

              {/* Plantillas rápidas de servicio en 1 toque */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
                <span className="inline-flex items-center gap-1 text-[11px] text-zinc-500 shrink-0 mr-1">
                  <Sparkles className="h-3 w-3 text-emerald-400" />
                  Rápido:
                </span>
                {QUICK_SERVICES.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => handleAddPresetService(preset)}
                    className="shrink-0 h-7 rounded-full border border-zinc-800 bg-zinc-950/70 px-2.5 text-[11px] font-medium text-zinc-300 hover:border-emerald-500/40 hover:text-emerald-300 active:scale-95 transition-all cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {errors.items && (
              <div className="border-b border-red-500/30 bg-red-950/30 px-4 sm:px-5 py-2 text-xs text-red-300">
                {errors.items}
              </div>
            )}

            {/* Mobile Cards View (md:hidden) */}
            <div className="md:hidden divide-y divide-zinc-800/70">
              {items.length === 0 ? (
                <div className="py-10 px-4 text-center space-y-3">
                  <Package className="mx-auto h-8 w-8 text-zinc-600 stroke-[1.5]" />
                  <p className="text-xs text-zinc-400">
                    Toca <strong className="text-blue-400">+ Catálogo</strong> para agregar equipos o usa un servicio rápido.
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setCatalogModalOpen(true)}
                    className="h-9 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs"
                  >
                    <Package className="h-3.5 w-3.5 mr-1.5" />
                    Abrir Catálogo de Productos
                  </Button>
                </div>
              ) : (
                items.map((item, idx) => {
                  const itemSubtotal = item.cantidad * item.precioUnit;
                  return (
                    <div key={idx} className="p-4 space-y-3 bg-zinc-900/20">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-mono text-zinc-500">#{idx + 1}</span>
                          {item.tipo === 'PRODUCTO' ? (
                            <span className="rounded bg-blue-950/70 px-1.5 py-0.5 text-[10px] font-semibold text-blue-300 border border-blue-500/20">
                              PROD
                            </span>
                          ) : (
                            <span className="rounded bg-emerald-950/70 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300 border border-emerald-500/20">
                              SERV
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => handleMoveItem(idx, -1)}
                            className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-zinc-800 text-zinc-400 disabled:opacity-25"
                            aria-label="Subir línea"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === items.length - 1}
                            onClick={() => handleMoveItem(idx, 1)}
                            className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-zinc-800 text-zinc-400 disabled:opacity-25"
                            aria-label="Bajar línea"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveItem(idx)}
                            className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-red-500/20 bg-red-500/10 text-red-400"
                            aria-label="Quitar línea"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <Input
                          value={item.nombre}
                          onChange={(e) => handleItemChange(idx, 'nombre', e.target.value)}
                          placeholder="Nombre del producto o servicio..."
                          className="h-10 bg-zinc-950/80 border-zinc-800 text-sm text-zinc-100"
                        />
                        {errors[`item_${idx}_nombre`] && (
                          <p className="text-[11px] text-red-400">{errors[`item_${idx}_nombre`]}</p>
                        )}
                        <Input
                          value={item.descripcion || ''}
                          onChange={(e) => handleItemChange(idx, 'descripcion', e.target.value)}
                          placeholder="Detalle técnico (opcional)..."
                          className="h-9 bg-zinc-950/50 border-zinc-800/80 text-xs text-zinc-400"
                        />
                      </div>

                      <div className="grid grid-cols-12 gap-2 items-end pt-1">
                        <div className="col-span-5 space-y-1">
                          <span className="text-[11px] text-zinc-500">Cantidad</span>
                          <div className="flex items-center rounded-xl border border-zinc-800 bg-zinc-950/80 h-10">
                            <button
                              type="button"
                              onClick={() =>
                                handleItemChange(idx, 'cantidad', Math.max(1, item.cantidad - 1))
                              }
                              className="h-10 w-10 flex items-center justify-center text-zinc-300 active:bg-zinc-800 rounded-l-xl"
                              aria-label="Disminuir cantidad"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <input
                              type="number"
                              min={1}
                              value={item.cantidad}
                              onChange={(e) =>
                                handleItemChange(idx, 'cantidad', Math.max(1, Number(e.target.value) || 1))
                              }
                              className="w-full bg-transparent text-center font-mono text-sm text-zinc-100 focus:outline-none tabular-nums"
                            />
                            <button
                              type="button"
                              onClick={() => handleItemChange(idx, 'cantidad', item.cantidad + 1)}
                              className="h-10 w-10 flex items-center justify-center text-zinc-300 active:bg-zinc-800 rounded-r-xl"
                              aria-label="Aumentar cantidad"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="col-span-7 space-y-1">
                          <span className="text-[11px] text-zinc-500">Precio Unitario</span>
                          <Input
                            type="number"
                            min={0}
                            step="1"
                            value={item.precioUnit}
                            onChange={(e) =>
                              handleItemChange(idx, 'precioUnit', Math.max(0, Number(e.target.value) || 0))
                            }
                            className="h-10 bg-zinc-950/80 border-zinc-800 text-right font-mono text-sm text-zinc-100 tabular-nums"
                          />
                        </div>
                      </div>

                      <div className="flex items-center justify-between border-t border-zinc-800/60 pt-2 text-xs">
                        <span className="text-zinc-500">Subtotal línea</span>
                        <span className="font-mono text-sm font-semibold text-emerald-400 tabular-nums">
                          {formatCurrency(itemSubtotal)}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Desktop Table View (hidden md:block) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs text-zinc-300">
                <thead className="border-b border-zinc-800 bg-zinc-950/60 text-[11px] uppercase tracking-wider text-zinc-500 font-semibold">
                  <tr>
                    <th className="py-2.5 px-2 w-16 text-center">Orden</th>
                    <th className="py-2.5 px-2 w-16 text-center">Tipo</th>
                    <th className="py-2.5 px-3 min-w-[200px]">Concepto y Descripción</th>
                    <th className="py-2.5 px-2 w-20 text-center">Cant.</th>
                    <th className="py-2.5 px-2 w-32 text-right">P. Unitario</th>
                    <th className="py-2.5 px-3 w-28 text-right">Subtotal</th>
                    <th className="py-2.5 px-2 w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/60">
                  {items.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 px-4 text-center text-zinc-500">
                        <Package className="mx-auto mb-2 h-8 w-8 text-zinc-600 stroke-[1.5]" />
                        Selecciona productos desde el panel derecho o agrega un servicio manual.
                      </td>
                    </tr>
                  ) : (
                    items.map((item, idx) => {
                      const itemSubtotal = item.cantidad * item.precioUnit;
                      return (
                        <tr
                          key={idx}
                          draggable
                          onDragStart={(e) => handleDragStart(e, idx)}
                          onDragOver={handleDragOver}
                          onDrop={(e) => handleDrop(e, idx)}
                          className={`hover:bg-zinc-900/60 transition-colors ${
                            draggedIndex === idx ? 'opacity-40 bg-blue-950/20' : ''
                          }`}
                        >
                          <td className="py-2.5 px-1.5 text-center align-top">
                            <div className="flex items-center justify-center gap-0.5 pt-1">
                              <span
                                title="Arrastrar para reordenar"
                                className="cursor-grab active:cursor-grabbing text-zinc-600 hover:text-zinc-300 p-0.5"
                              >
                                <GripVertical className="h-3.5 w-3.5" />
                              </span>
                              <div className="flex flex-col">
                                <button
                                  type="button"
                                  disabled={idx === 0}
                                  onClick={() => handleMoveItem(idx, -1)}
                                  className="text-zinc-500 hover:text-zinc-200 disabled:opacity-25 cursor-pointer"
                                  title="Subir"
                                >
                                  <ArrowUp className="h-3 w-3" />
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === items.length - 1}
                                  onClick={() => handleMoveItem(idx, 1)}
                                  className="text-zinc-500 hover:text-zinc-200 disabled:opacity-25 cursor-pointer"
                                  title="Bajar"
                                >
                                  <ArrowDown className="h-3 w-3" />
                                </button>
                              </div>
                            </div>
                          </td>

                          <td className="py-2.5 px-2 text-center align-top pt-3.5">
                            {item.tipo === 'PRODUCTO' ? (
                              <span className="rounded bg-blue-950/70 px-1.5 py-0.5 text-[10px] font-semibold text-blue-300 border border-blue-500/20">
                                PROD
                              </span>
                            ) : (
                              <span className="rounded bg-emerald-950/70 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300 border border-emerald-500/20">
                                SERV
                              </span>
                            )}
                          </td>

                          <td className="py-2.5 px-3 space-y-1.5 align-top">
                            <Input
                              value={item.nombre}
                              onChange={(e) => handleItemChange(idx, 'nombre', e.target.value)}
                              placeholder="Nombre del producto o servicio..."
                              className="h-8 bg-zinc-950/80 border-zinc-800 text-xs text-zinc-100"
                            />
                            {errors[`item_${idx}_nombre`] && (
                              <p className="text-[11px] text-red-400">
                                {errors[`item_${idx}_nombre`]}
                              </p>
                            )}
                            <Input
                              value={item.descripcion || ''}
                              onChange={(e) => handleItemChange(idx, 'descripcion', e.target.value)}
                              placeholder="Descripción técnica o detalle..."
                              className="h-7 bg-zinc-950/50 border-zinc-800/80 text-[11px] text-zinc-400"
                            />
                          </td>

                          <td className="py-2.5 px-2 align-top">
                            <Input
                              type="number"
                              min={1}
                              value={item.cantidad}
                              onChange={(e) =>
                                handleItemChange(idx, 'cantidad', Math.max(1, Number(e.target.value) || 1))
                              }
                              className="h-8 bg-zinc-950/80 border-zinc-800 text-center text-xs font-mono text-zinc-100 tabular-nums"
                            />
                          </td>

                          <td className="py-2.5 px-2 align-top">
                            <Input
                              type="number"
                              min={0}
                              step="1"
                              value={item.precioUnit}
                              onChange={(e) =>
                                handleItemChange(idx, 'precioUnit', Math.max(0, Number(e.target.value) || 0))
                              }
                              className="h-8 bg-zinc-950/80 border-zinc-800 text-right text-xs font-mono text-zinc-100 tabular-nums"
                            />
                          </td>

                          <td className="py-2.5 px-3 text-right font-mono font-semibold text-zinc-100 tabular-nums align-top pt-4">
                            {formatCurrency(itemSubtotal)}
                          </td>

                          <td className="py-2.5 px-2 text-center align-top pt-3">
                            <button
                              type="button"
                              onClick={() => handleRemoveItem(idx)}
                              title="Quitar línea"
                              className="rounded p-1 text-zinc-500 hover:bg-red-500/10 hover:text-red-400 transition-colors cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Condiciones Comerciales y Observaciones (Colapsable) */}
          <section className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 overflow-hidden">
            <button
              type="button"
              onClick={() => setConditionsOpen((prev) => !prev)}
              className="flex w-full items-center justify-between gap-3 px-4 sm:px-5 py-3.5 text-left hover:bg-zinc-900/60 transition-colors cursor-pointer"
            >
              <div className="min-w-0">
                <h2 className="text-sm font-semibold text-zinc-100">
                  3. Condiciones y Observaciones del PDF
                </h2>
                <p className="text-[11px] text-zinc-500 truncate mt-0.5">
                  Validez {validezDias} días · {formaPago}
                </p>
              </div>
              {conditionsOpen ? (
                <ChevronUp className="h-4 w-4 text-zinc-400 shrink-0" />
              ) : (
                <ChevronDown className="h-4 w-4 text-zinc-400 shrink-0" />
              )}
            </button>

            {conditionsOpen && (
              <div className="border-t border-zinc-800/80 p-4 sm:p-5 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-zinc-300">Validez (Días)</label>
                    <Input
                      type="number"
                      min={1}
                      max={365}
                      value={validezDias}
                      onChange={(e) => setValidezDias(Math.max(1, Number(e.target.value) || 15))}
                      className="h-9 bg-zinc-950/80 border-zinc-800 text-xs font-mono text-zinc-100"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-zinc-300">Forma de Pago</label>
                    <Input
                      value={formaPago}
                      onChange={(e) => setFormaPago(e.target.value)}
                      className="h-9 bg-zinc-950/80 border-zinc-800 text-xs text-zinc-100"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-zinc-300">Tiempo de Ejecución</label>
                    <Input
                      value={tiempoEjecucion}
                      onChange={(e) => setTiempoEjecucion(e.target.value)}
                      className="h-9 bg-zinc-950/80 border-zinc-800 text-xs text-zinc-100"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-zinc-300">Garantía</label>
                  <Input
                    value={garantiaTexto}
                    onChange={(e) => setGarantiaTexto(e.target.value)}
                    className="h-9 bg-zinc-950/80 border-zinc-800 text-xs text-zinc-100"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-zinc-300">Observaciones y Alcance Técnico</label>
                  <Textarea
                    rows={3}
                    value={observaciones}
                    onChange={(e) => setObservaciones(e.target.value)}
                    placeholder="Ej: Incluye configuración de app móvil, ductería vista, pruebas de grabación..."
                    className="bg-zinc-950/80 border-zinc-800 text-sm text-zinc-100 placeholder:text-zinc-600"
                  />
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Right Sticky Panel: Quick Catalog (Desktop) + Financial Summary (4 cols) */}
        <div className="lg:col-span-4 space-y-5 lg:sticky lg:top-20 min-w-0">
          {/* Quick Catalog Picker (Desktop) */}
          <section className="hidden lg:block rounded-xl border border-zinc-800/80 bg-zinc-900/50 overflow-hidden">
            <div className="border-b border-zinc-800/80 px-4 py-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-300 flex items-center gap-1.5">
                  <Package className="h-3.5 w-3.5 text-blue-400" />
                  Catálogo Rápido
                </h2>
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] text-zinc-500 tabular-nums">
                    {filteredProductos.length}
                  </span>
                  <button
                    type="button"
                    onClick={handleRefreshCatalog}
                    disabled={refreshingCatalog}
                    title="Recargar catálogo de productos"
                    className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-100 hover:border-zinc-700 cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`h-3 w-3 ${refreshingCatalog ? 'animate-spin' : ''}`} />
                  </button>
                  <Link
                    href={productsHref}
                    title="Ir al área completa de Productos (borrador guardado)"
                    className="inline-flex h-6 items-center gap-1 rounded-md border border-blue-500/30 bg-blue-500/10 px-2 text-[10px] font-medium text-blue-300 hover:bg-blue-500/20"
                  >
                    Ver todos
                  </Link>
                </div>
              </div>

              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
                <Input
                  value={catalogSearch}
                  onChange={(e) => {
                    setCatalogSearch(e.target.value);
                    setCatalogVisibleLimit(80);
                  }}
                  placeholder="Buscar cámara, DVR, SKU, marca..."
                  className="h-8 pl-8 bg-zinc-950/80 border-zinc-800 text-xs text-zinc-100 placeholder:text-zinc-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <select
                  value={catalogBrand}
                  onChange={(e) => {
                    setCatalogBrand(e.target.value);
                    setCatalogVisibleLimit(80);
                  }}
                  aria-label="Filtrar por marca"
                  className="h-8 w-full rounded-lg border border-zinc-800 bg-zinc-950/80 px-2 text-[11px] text-zinc-200 focus:border-blue-500 focus:outline-none"
                >
                  <option value="">Todas las marcas</option>
                  {availableBrands.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
                <select
                  value={catalogCategory}
                  onChange={(e) => {
                    setCatalogCategory(e.target.value);
                    setCatalogVisibleLimit(80);
                  }}
                  aria-label="Filtrar por categoría"
                  className="h-8 w-full rounded-lg border border-zinc-800 bg-zinc-950/80 px-2 text-[11px] text-zinc-200 focus:border-blue-500 focus:outline-none"
                >
                  <option value="">Todas las categorías</option>
                  {availableCategories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="max-h-80 overflow-y-auto divide-y divide-zinc-800/60 custom-scrollbar">
              {catalogLoading ? (
                <div className="p-6 text-center text-xs text-zinc-500">Cargando catálogo...</div>
              ) : filteredProductos.length === 0 ? (
                <div className="p-6 text-center text-xs text-zinc-500">
                  Sin productos para los filtros actuales.
                </div>
              ) : (
                <>
                  {visibleProductos.map((prod) => {
                    const qtyInQuote = productQtyMap.get(prod.id) || 0;
                    return (
                      <div
                        key={prod.id}
                        className="flex w-full items-center justify-between gap-2 px-4 py-2.5 hover:bg-zinc-800/50 transition-colors group"
                      >
                        <button
                          type="button"
                          onClick={() => handleAddProducto(prod)}
                          className="min-w-0 flex-1 text-left cursor-pointer"
                        >
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-[10px] text-blue-400">
                              {prod.codigoInterno}
                            </span>
                            {prod.marca?.nombre && (
                              <span className="text-[10px] text-zinc-500">· {prod.marca.nombre}</span>
                            )}
                            {qtyInQuote > 0 && (
                              <span className="rounded-full bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-mono font-semibold text-emerald-300">
                                x{qtyInQuote}
                              </span>
                            )}
                          </div>
                          <p className="truncate text-xs font-medium text-zinc-200 group-hover:text-white">
                            {prod.nombre}
                          </p>
                        </button>
                        <div className="flex items-center gap-1 shrink-0">
                          <span className="font-mono text-xs font-semibold text-emerald-400 tabular-nums mr-1">
                            {formatCurrency(prod.precioVenta)}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setViewingProducto(prod);
                              setProductDetailsOpen(true);
                            }}
                            title="Ver ficha técnica"
                            className="flex h-6 w-6 items-center justify-center rounded-md text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200 cursor-pointer"
                          >
                            <Eye className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAddProducto(prod)}
                            title="Agregar a la cotización"
                            className="flex h-6 w-6 items-center justify-center rounded-md border border-zinc-700 bg-zinc-900 text-zinc-400 group-hover:border-blue-500/40 group-hover:bg-blue-600/20 group-hover:text-blue-300 cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                  {filteredProductos.length > catalogVisibleLimit && (
                    <button
                      type="button"
                      onClick={() => setCatalogVisibleLimit((prev) => prev + 80)}
                      className="w-full py-2.5 text-center text-[11px] font-medium text-blue-400 hover:bg-zinc-800/40 cursor-pointer"
                    >
                      Mostrar más ({filteredProductos.length - catalogVisibleLimit} restantes)
                    </button>
                  )}
                </>
              )}
            </div>
          </section>

          {/* Financial Summary & IVA & Save */}
          <section className="rounded-xl border border-zinc-800/80 bg-zinc-900/60 p-5 space-y-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Resumen Económico e Impuestos
            </h2>

            <div className="space-y-2.5 text-xs">
              {totalProductos > 0 && totalServicios > 0 && (
                <div className="rounded-lg border border-zinc-800/80 bg-zinc-950/60 p-2.5 space-y-1 text-[11px] text-zinc-400">
                  <div className="flex justify-between">
                    <span>Equipos / Hardware:</span>
                    <span className="font-mono text-zinc-200 tabular-nums">{formatCurrency(totalProductos)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Instalación / Servicios:</span>
                    <span className="font-mono text-zinc-200 tabular-nums">{formatCurrency(totalServicios)}</span>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between text-zinc-400 text-sm">
                <span>Subtotal neto</span>
                <span className="font-mono font-medium text-zinc-200 tabular-nums">
                  {formatCurrency(subtotal)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3 text-zinc-400 text-sm">
                <span>Descuento ($)</span>
                <Input
                  type="number"
                  min={0}
                  value={descuento}
                  onChange={(e) => setDescuento(Math.max(0, Number(e.target.value) || 0))}
                  className="h-8 w-32 bg-zinc-950/90 border-zinc-800 text-right font-mono text-xs text-zinc-100 tabular-nums"
                />
              </div>

              <div className="space-y-2 pt-1 border-t border-zinc-800/70">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-zinc-400">IVA</span>
                  <select
                    value={ivaModo}
                    onChange={(e) => setIvaModo(e.target.value as CotizacionIvaModo)}
                    className="h-8 rounded-md border border-zinc-800 bg-zinc-950/90 px-2 text-xs text-zinc-200 focus:border-blue-500 focus:outline-none"
                  >
                    <option value="INCLUIDO">IVA Incluido</option>
                    <option value="DISCRIMINADO">Discriminar (+ %)</option>
                    <option value="EXENTO">Exento / No aplica</option>
                  </select>
                </div>

                {ivaModo === 'DISCRIMINADO' && (
                  <div className="flex items-center justify-between gap-2 text-zinc-400">
                    <span className="text-xs">Tarifa IVA (%)</span>
                    <div className="flex items-center gap-2">
                      <Input
                        type="number"
                        min={0}
                        max={100}
                        step="0.5"
                        value={porcentajeIva}
                        onChange={(e) => setPorcentajeIva(Math.max(0, Number(e.target.value) || 0))}
                        className="h-7 w-20 bg-zinc-950/90 border-zinc-800 text-right font-mono text-xs text-zinc-100"
                      />
                      <span className="font-mono text-xs text-zinc-200 tabular-nums">
                        {formatCurrency(impuesto)}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <div className="border-t border-zinc-800 pt-3 flex items-baseline justify-between">
                <span className="text-sm font-semibold text-zinc-100">Total Documento</span>
                <span className="font-mono text-xl font-bold text-emerald-400 tabular-nums">
                  {formatCurrency(total)}
                </span>
              </div>
            </div>

            <div className="pt-2 hidden lg:block">
              <Button
                type="submit"
                disabled={submitting}
                className="h-10 w-full bg-blue-600 hover:bg-blue-500 text-white font-medium gap-2 cursor-pointer"
              >
                <Save className="h-4 w-4" />
                {submitting
                  ? 'Guardando...'
                  : isEditing
                  ? 'Guardar Cambios'
                  : 'Emitir Cotización'}
              </Button>
            </div>
          </section>
        </div>
      </form>

      {/* Barra fija inferior única en móvil (oculta MobileBottomNav en el editor) */}
      <div className="fixed bottom-0 inset-x-0 z-30 border-t border-zinc-800/90 bg-zinc-950/95 px-4 pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] backdrop-blur-xl lg:hidden">
        <div className="flex items-center justify-between gap-3 max-w-lg mx-auto">
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-wider text-zinc-500">
              Total ({items.length} {items.length === 1 ? 'línea' : 'líneas'})
            </p>
            <p className="font-mono text-base font-bold text-emerald-400 tabular-nums truncate">
              {formatCurrency(total)}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setCatalogModalOpen(true)}
              className="h-10 rounded-xl border-zinc-700 bg-zinc-900 text-zinc-200 text-xs"
            >
              <Package className="h-4 w-4 mr-1" />
              Catálogo
            </Button>
            <Button
              type="submit"
              form="cotizacion-editor-form"
              disabled={submitting}
              className="h-10 rounded-xl bg-blue-600 hover:bg-blue-500 px-4 text-xs font-semibold text-white"
            >
              <Save className="h-4 w-4 mr-1.5" />
              {submitting ? 'Guardando...' : isEditing ? 'Guardar' : 'Emitir'}
            </Button>
          </div>
        </div>
      </div>

      {/* Bottom Sheet de Catálogo Rápido para móvil */}
      <Modal
        isOpen={catalogModalOpen}
        onClose={() => setCatalogModalOpen(false)}
        title="Agregar del Catálogo"
        maxWidth="max-w-lg"
      >
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-zinc-400 tabular-nums">
              {filteredProductos.length} productos disponibles
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleRefreshCatalog}
                disabled={refreshingCatalog}
                className="inline-flex h-7 items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 text-[11px] text-zinc-300 hover:bg-zinc-800 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`h-3 w-3 ${refreshingCatalog ? 'animate-spin' : ''}`} />
                Actualizar
              </button>
              <Link
                href={productsHref}
                className="inline-flex h-7 items-center gap-1 rounded-lg border border-blue-500/30 bg-blue-500/10 px-2.5 text-[11px] font-medium text-blue-300 hover:bg-blue-500/20"
              >
                <Package className="h-3 w-3" />
                Ver Productos
              </Link>
            </div>
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <Input
              value={catalogSearch}
              onChange={(e) => {
                setCatalogSearch(e.target.value);
                setCatalogVisibleLimit(80);
              }}
              placeholder="Buscar cámara, DVR, SKU, marca..."
              className="h-10 pl-9 bg-zinc-950/90 border-zinc-800 text-sm text-zinc-100 placeholder:text-zinc-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <select
              value={catalogBrand}
              onChange={(e) => {
                setCatalogBrand(e.target.value);
                setCatalogVisibleLimit(80);
              }}
              aria-label="Filtrar por marca"
              className="h-9 w-full rounded-lg border border-zinc-800 bg-zinc-950/90 px-2.5 text-xs text-zinc-200 focus:border-blue-500 focus:outline-none"
            >
              <option value="">Todas las marcas</option>
              {availableBrands.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
            <select
              value={catalogCategory}
              onChange={(e) => {
                setCatalogCategory(e.target.value);
                setCatalogVisibleLimit(80);
              }}
              aria-label="Filtrar por categoría"
              className="h-9 w-full rounded-lg border border-zinc-800 bg-zinc-950/90 px-2.5 text-xs text-zinc-200 focus:border-blue-500 focus:outline-none"
            >
              <option value="">Todas las categorías</option>
              {availableCategories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="max-h-[46dvh] overflow-y-auto divide-y divide-zinc-800/70 rounded-xl border border-zinc-800/80 bg-zinc-950/50">
            {catalogLoading ? (
              <div className="p-6 text-center text-xs text-zinc-500">Cargando catálogo...</div>
            ) : filteredProductos.length === 0 ? (
              <div className="p-6 text-center text-xs text-zinc-500">
                Sin productos para los filtros actuales.
              </div>
            ) : (
              <>
                {visibleProductos.map((prod) => {
                  const qtyInQuote = productQtyMap.get(prod.id) || 0;
                  return (
                    <button
                      key={prod.id}
                      type="button"
                      onClick={() => handleAddProducto(prod)}
                      className="flex w-full items-center justify-between gap-3 px-3.5 py-3 text-left active:bg-zinc-800/60 transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-[10px] text-blue-400">
                            {prod.codigoInterno}
                          </span>
                          {prod.marca?.nombre && (
                            <span className="text-[10px] text-zinc-500">· {prod.marca.nombre}</span>
                          )}
                          {qtyInQuote > 0 && (
                            <span className="rounded-full bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-mono font-semibold text-emerald-300">
                              x{qtyInQuote}
                            </span>
                          )}
                        </div>
                        <p className="truncate text-sm font-medium text-zinc-100">{prod.nombre}</p>
                      </div>
                      <div className="flex items-center gap-2.5 shrink-0">
                        <span className="font-mono text-xs font-semibold text-emerald-400 tabular-nums">
                          {formatCurrency(prod.precioVenta)}
                        </span>
                        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600/20 border border-blue-500/30 text-blue-300">
                          <Plus className="h-4 w-4" />
                        </span>
                      </div>
                    </button>
                  );
                })}
                {filteredProductos.length > catalogVisibleLimit && (
                  <button
                    type="button"
                    onClick={() => setCatalogVisibleLimit((prev) => prev + 80)}
                    className="w-full py-3 text-center text-xs font-medium text-blue-400 active:bg-zinc-800/40"
                  >
                    Mostrar más ({filteredProductos.length - catalogVisibleLimit} restantes)
                  </button>
                )}
              </>
            )}
          </div>

          <Button
            type="button"
            onClick={() => setCatalogModalOpen(false)}
            className="h-10 w-full rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-100 text-xs font-medium"
          >
            Listo ({items.length} {items.length === 1 ? 'línea agregada' : 'líneas agregadas'})
          </Button>
        </div>
      </Modal>

      <ClienteFormModal
        open={quickClientOpen}
        onOpenChange={setQuickClientOpen}
        cliente={null}
        mode="create"
        onSubmit={handleQuickCreateCliente}
      />

      <AiQuoteAssistantModal
        open={aiModalOpen}
        onClose={() => setAiModalOpen(false)}
        hasExistingItems={items.length > 0}
        onApplyItems={(draftItems: AiDraftQuoteItem[], mode) => {
          const mapped: FormItem[] = draftItems.map((d) => ({
            productoId: d.productoId,
            tipo: d.tipo,
            nombre: d.nombre,
            descripcion: d.descripcion,
            cantidad: d.cantidad,
            precioUnit: d.precioUnit,
          }));
          setItems((prev) => (mode === 'replace' ? mapped : [...prev, ...mapped]));
          setErrors((prev) => ({ ...prev, items: '' }));
          toast.success(`${mapped.length} líneas agregadas por el Asistente IA`);
        }}
      />

      <ProductoDetailsModal
        open={productDetailsOpen}
        onOpenChange={setProductDetailsOpen}
        producto={viewingProducto}
      />
    </div>
  );
}
