'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { cotizacionesService, Cotizacion } from '@/services/cotizaciones.service';
import { CotizacionEditor } from '../../components/CotizacionEditor';
import { TableLoadingState } from '@/components/shared';
import { getErrorMessage } from '@/lib/utils';

export default function EditarCotizacionPage() {
  const params = useParams<{ id: string }>();
  const [cotizacion, setCotizacion] = useState<Cotizacion | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      if (!params?.id) return;
      setLoading(true);
      try {
        const data = await cotizacionesService.getById(params.id);
        if (active) setCotizacion(data);
      } catch (err: unknown) {
        if (active) setError(getErrorMessage(err, 'No se pudo cargar la cotización'));
      } finally {
        if (active) setLoading(false);
      }
    }, 0);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [params?.id]);

  if (loading) {
    return <TableLoadingState message="Cargando cotización..." />;
  }

  if (error || !cotizacion) {
    return (
      <div className="rounded-xl border border-red-500/30 bg-red-950/20 p-6 text-center space-y-3">
        <p className="text-sm text-red-300">{error || 'Cotización no encontrada'}</p>
        <Link
          href="/cotizaciones"
          className="inline-flex h-9 items-center rounded-lg border border-zinc-800 bg-zinc-900 px-4 text-xs text-zinc-200 hover:bg-zinc-800"
        >
          Volver a Cotizaciones
        </Link>
      </div>
    );
  }

  return <CotizacionEditor initialData={cotizacion} />;
}
