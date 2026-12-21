'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { createPortal } from 'react-dom';
import { ArrowLeft, Copy, Edit2, FileText, MessageCircle, Printer, Share2, Wrench } from 'lucide-react';
import { toast } from 'sonner';
import { cotizacionesService, Cotizacion } from '@/services/cotizaciones.service';
import {
  InvoiceDocument,
  fitDocumentToOnePage,
  buildWhatsAppQuoteUrl,
  PAGE_MARGIN_MM,
} from '../components/CotizacionDetailsModal';
import { CotizacionEstadoBadge, PageHeader, TableLoadingState } from '@/components/shared';
import { CotizacionAbonosPanel } from '../components/CotizacionAbonosPanel';
import { Button } from '@/components/ui/button';
import { formatCurrency, getErrorMessage } from '@/lib/utils';
import { useIsMounted } from '@/hooks/useIsMounted';
import { useEmpresa } from '@/context/EmpresaContext';

export default function CotizacionDetallePage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { empresa } = useEmpresa();
  const [cotizacion, setCotizacion] = useState<Cotizacion | null>(null);
  const [loading, setLoading] = useState(true);
  const mounted = useIsMounted();

  const printRef = useRef<HTMLDivElement>(null);
  const printWrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      if (!params?.id) return;
      setLoading(true);
      try {
        const data = await cotizacionesService.getById(params.id);
        if (active) setCotizacion(data);
      } catch (err: unknown) {
        if (active) toast.error(getErrorMessage(err, 'No se pudo cargar la cotización'));
      } finally {
        if (active) setLoading(false);
      }
    }, 0);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [params?.id]);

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
    return () => {
      document.title = originalTitle;
      window.removeEventListener('beforeprint', handleBeforePrint);
      window.removeEventListener('afterprint', handleAfterPrint);
    };
  }, [cotizacion]);

  const handleDuplicate = async () => {
    if (!cotizacion) return;
    try {
      const dup = await cotizacionesService.duplicate(cotizacion.id);
      toast.success(`Cotización duplicada como #${dup.folio}`);
      router.push(`/cotizaciones/${dup.id}/editar`);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'No se pudo duplicar la cotización'));
    }
  };

  if (loading) return <TableLoadingState message="Cargando documento de cotización..." />;

  if (!cotizacion) {
    return (
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-8 text-center space-y-3">
        <p className="text-sm text-zinc-400">Cotización no encontrada.</p>
        <Link
          href="/cotizaciones"
          className="inline-flex h-9 items-center rounded-lg border border-zinc-800 bg-zinc-900 px-4 text-xs text-zinc-200"
        >
          Volver al listado
        </Link>
      </div>
    );
  }

  const formatLong = (dateString: string) =>
    new Date(dateString).toLocaleDateString(empresa.locale || 'es-CO', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });

  const getExpiration = (dateString: string, validityDays: number) => {
    const d = new Date(dateString);
    d.setDate(d.getDate() + validityDays);
    return formatLong(d.toISOString());
  };

  const handlePrintPDF = () => {
    document.title = `${cotizacion.folio} - ${cotizacion.cliente?.nombre || 'Cliente'}`;
    fitDocumentToOnePage(printWrapperRef.current, printRef.current, cotizacion.detalles.length);
    window.print();
  };

  const handleNativeShare = async () => {
    if (!cotizacion || typeof navigator === 'undefined' || !navigator.share) return;
    try {
      await navigator.share({
        title: `Cotización ${cotizacion.folio}`,
        text: `Cotización ${cotizacion.folio} para ${cotizacion.cliente?.nombre || 'Cliente'} - Total: ${formatCurrency(cotizacion.total)}`,
        url: window.location.href,
      });
    } catch {
      // Usuario canceló el Share Sheet
    }
  };

  const loadCotizacion = async () => {
    if (!params?.id) return;
    try {
      const data = await cotizacionesService.getById(params.id);
      setCotizacion(data);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'No se pudo recargar la cotización'));
    }
  };

  const hasActiveWorkOrder = Boolean(cotizacion.ordenTrabajo && !cotizacion.ordenTrabajo.deletedAt);

  return (
    <div className="space-y-6">
      <style>{`
        @media print {
          @page { size: letter; margin: ${PAGE_MARGIN_MM}mm; }
          html, body {
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
            height: auto !important;
            overflow: visible !important;
          }
          body * { visibility: hidden; }
          #quotation-print-area, #quotation-print-area * { visibility: visible; }
          #quotation-print-area {
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            margin: 0;
            padding: 0;
          }
        }
      `}</style>

      <div className="print:hidden">
        <PageHeader
          icon={FileText}
          title={`Cotización #${cotizacion.folio}`}
          badge={<CotizacionEstadoBadge estado={cotizacion.estado} isDeleted={Boolean(cotizacion.deletedAt)} />}
          description={`Cliente: ${cotizacion.cliente?.nombre || 'N/A'} · Total ${formatCurrency(cotizacion.total)}`}
          actions={
            <>
              <Link
                href="/cotizaciones"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900/70 px-3 text-xs font-medium text-zinc-300 hover:bg-zinc-800 hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Listado
              </Link>
              <a
                href={buildWhatsAppQuoteUrl(cotizacion, empresa)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-600/15 px-3 text-xs font-medium text-emerald-300 hover:bg-emerald-600/25"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                WhatsApp
              </a>
              {mounted && typeof navigator !== 'undefined' && 'share' in navigator && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleNativeShare}
                  className="h-9 border-zinc-800 bg-zinc-900/70 text-zinc-300 hover:bg-zinc-800 hover:text-white text-xs cursor-pointer"
                >
                  <Share2 className="h-3.5 w-3.5 mr-1.5" />
                  Compartir
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={handleDuplicate}
                className="h-9 border-zinc-800 bg-zinc-900/70 text-zinc-300 hover:bg-zinc-800 hover:text-white text-xs cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5 mr-1.5" />
                Duplicar
              </Button>
              {!cotizacion.deletedAt && (
                <Link
                  href={`/cotizaciones/${cotizacion.id}/editar`}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900/70 px-3 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
                >
                  <Edit2 className="h-3.5 w-3.5" />
                  Editar
                </Link>
              )}
              {cotizacion.estado === 'APROBADA' && !hasActiveWorkOrder && !cotizacion.deletedAt && (
                <Link
                  href={`/ordenes-trabajo?cotizacionId=${cotizacion.id}`}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-600/15 px-3 text-xs font-medium text-emerald-300 hover:bg-emerald-600/25"
                >
                  <Wrench className="h-3.5 w-3.5" />
                  Generar Orden de Trabajo
                </Link>
              )}
              {hasActiveWorkOrder && cotizacion.ordenTrabajo && (
                <Link
                  href={`/ordenes-trabajo?search=${encodeURIComponent(cotizacion.ordenTrabajo.folio)}`}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-blue-500/30 bg-blue-600/15 px-3 text-xs font-medium text-blue-300 hover:bg-blue-600/25"
                >
                  <Wrench className="h-3.5 w-3.5" />
                  Ver OT #{cotizacion.ordenTrabajo.folio}
                </Link>
              )}
              <Button
                size="sm"
                onClick={handlePrintPDF}
                className="h-9 bg-blue-600 hover:bg-blue-500 text-white text-xs gap-1.5 cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" />
                Imprimir / PDF
              </Button>
            </>
          }
        />
      </div>

      {/* Panel de Abonos y Anticipos */}
      <CotizacionAbonosPanel
        cotizacion={cotizacion}
        onUpdated={loadCotizacion}
      />

      {/* Vista previa WYSIWYG hoja blanca centrada */}
      <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/50 p-4 sm:p-8 print:hidden">
        <InvoiceDocument
          cotizacion={cotizacion}
          empresa={empresa}
          formatCurrency={formatCurrency}
          formatDate={formatLong}
          getExpirationDate={getExpiration}
        />
      </div>

      {mounted &&
        createPortal(
          <div id="quotation-print-area" className="hidden print:block bg-white">
            <div ref={printWrapperRef}>
              <InvoiceDocument
                ref={printRef}
                cotizacion={cotizacion}
                empresa={empresa}
                formatCurrency={formatCurrency}
                formatDate={formatLong}
                getExpirationDate={getExpiration}
              />
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
