'use client';

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { CotizacionEditor } from '../components/CotizacionEditor';
import { TableLoadingState } from '@/components/shared';

function NuevaCotizacionContent() {
  const searchParams = useSearchParams();
  const clienteId = searchParams.get('clienteId') || undefined;
  return <CotizacionEditor defaultClienteId={clienteId} />;
}

export default function NuevaCotizacionPage() {
  return (
    <Suspense fallback={<TableLoadingState message="Cargando editor de cotizaciones..." />}>
      <NuevaCotizacionContent />
    </Suspense>
  );
}
