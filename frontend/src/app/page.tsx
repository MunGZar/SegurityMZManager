'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  LayoutDashboard,
  Users,
  Package,
  Wrench,
  FileText,
  ArrowRight,
  Plus,
  AlertTriangle,
  Calendar,
  Clock,
  CheckCircle2,
  RefreshCw,
  TrendingUp,
  Truck,
} from 'lucide-react';
import { dashboardService, DashboardSummary } from '@/services/dashboard.service';
import { formatCurrency, formatDate, getErrorMessage } from '@/lib/utils';
import {
  PageHeader,
  CotizacionEstadoBadge,
  OrdenEstadoBadge,
  PrioridadBadge,
} from '@/components/shared';
import { Button } from '@/components/ui/button';

export default function DashboardPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadSummary = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await dashboardService.getSummary();
      setSummary(data);
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'No se pudo cargar el resumen operativo'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadSummary();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadSummary]);

  return (
    <div className="space-y-6">
      <PageHeader
        icon={LayoutDashboard}
        title="Panel Ejecutivo"
        description="Resumen operativo en tiempo real de clientes, propuestas comerciales e instalaciones técnicas."
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={loadSummary}
              disabled={loading}
              className="h-9 border-zinc-800 bg-zinc-900/70 text-zinc-300 hover:bg-zinc-800 hover:text-white cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${loading ? 'animate-spin' : ''}`} />
              Actualizar
            </Button>
            <Link
              href="/cotizaciones/nueva"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 text-xs font-medium text-white shadow-sm hover:bg-blue-500 transition-colors"
            >
              <Plus className="h-4 w-4" />
              Nueva Cotización
            </Link>
          </>
        }
      />

      {error && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-red-500/30 bg-red-950/30 p-4 text-sm text-red-300">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-4 w-4 shrink-0 text-red-400" />
            <span>{error}</span>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={loadSummary}
            className="border-red-500/30 bg-red-950/50 text-red-200 hover:bg-red-900/50 cursor-pointer self-start sm:self-auto"
          >
            Reintentar
          </Button>
        </div>
      )}

      {/* KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {loading && !summary ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="rounded-xl border border-zinc-800/80 bg-zinc-900/50 p-5 animate-pulse space-y-3"
            >
              <div className="h-3.5 w-28 rounded bg-zinc-800" />
              <div className="h-8 w-24 rounded bg-zinc-800" />
              <div className="h-3 w-40 rounded bg-zinc-800/70" />
            </div>
          ))
        ) : (
          <>
            <Link
              href="/cotizaciones?estado=APROBADA"
              className="group rounded-xl border border-zinc-800/80 bg-zinc-900/50 p-5 hover:border-zinc-700 transition-colors"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wider text-zinc-400">
                  Aprobado este mes
                </span>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-500/20 bg-emerald-500/10 text-emerald-400">
                  <TrendingUp className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-2.5 text-2xl font-semibold tracking-tight text-zinc-100 tabular-nums">
                {formatCurrency(summary?.cotizaciones.montoAprobadoMes ?? 0)}
              </p>
              <p className="mt-1.5 text-xs text-zinc-500 tabular-nums">
                {summary?.cotizaciones.aprobadas ?? 0} cotizaciones aprobadas en total
              </p>
            </Link>

            <Link
              href="/cotizaciones"
              className="group rounded-xl border border-zinc-800/80 bg-zinc-900/50 p-5 hover:border-zinc-700 transition-colors"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wider text-zinc-400">
                  Pipeline Comercial
                </span>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-blue-500/20 bg-blue-500/10 text-blue-400">
                  <FileText className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-2.5 text-2xl font-semibold tracking-tight text-zinc-100 tabular-nums">
                {formatCurrency(summary?.cotizaciones.montoPendiente ?? 0)}
              </p>
              <p className="mt-1.5 text-xs text-zinc-500 tabular-nums">
                {summary?.cotizaciones.enviadas ?? 0} enviadas · {summary?.cotizaciones.borrador ?? 0} en borrador
              </p>
            </Link>

            <Link
              href="/ordenes-trabajo"
              className="group rounded-xl border border-zinc-800/80 bg-zinc-900/50 p-5 hover:border-zinc-700 transition-colors"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wider text-zinc-400">
                  Órdenes Activas
                </span>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-amber-500/20 bg-amber-500/10 text-amber-400">
                  <Wrench className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-2.5 flex items-baseline gap-2.5">
                <p className="text-2xl font-semibold tracking-tight text-zinc-100 tabular-nums">
                  {summary?.ordenesTrabajo.activas ?? 0}
                </p>
                {(summary?.ordenesTrabajo.urgentesActivas ?? 0) > 0 && (
                  <span className="inline-flex items-center rounded-full border border-red-500/30 bg-red-950/50 px-2 py-0.5 text-[11px] font-medium text-red-300">
                    {summary?.ordenesTrabajo.urgentesActivas} prioridad alta/urgente
                  </span>
                )}
              </div>
              <p className="mt-1.5 text-xs text-zinc-500 tabular-nums">
                {summary?.ordenesTrabajo.programadas ?? 0} programadas · {summary?.ordenesTrabajo.enProceso ?? 0} en proceso
              </p>
            </Link>

            <Link
              href="/clientes"
              className="group rounded-xl border border-zinc-800/80 bg-zinc-900/50 p-5 hover:border-zinc-700 transition-colors"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wider text-zinc-400">
                  Cartera y Catálogo
                </span>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-800/80 text-zinc-300">
                  <Users className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-2.5 text-2xl font-semibold tracking-tight text-zinc-100 tabular-nums">
                {summary?.clientes.total ?? 0}{' '}
                <span className="text-sm font-normal text-zinc-400">clientes</span>
              </p>
              <p className="mt-1.5 text-xs text-zinc-500 tabular-nums">
                {summary?.productos.activos ?? 0} productos · {summary?.proveedores.activos ?? 0} proveedores
              </p>
            </Link>
          </>
        )}
      </div>

      {/* Main Operational Columns */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Approved quotes waiting for Work Order + Upcoming Installations */}
        <div className="lg:col-span-7 space-y-6">
          {/* Cotizaciones aprobadas listas para generar OT */}
          <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 overflow-hidden">
            <div className="flex items-center justify-between border-b border-zinc-800/80 px-5 py-3.5">
              <div>
                <h2 className="text-sm font-semibold text-zinc-100">
                  Cotizaciones aprobadas sin Orden de Trabajo
                </h2>
                <p className="text-xs text-zinc-500">
                  Propuestas aceptadas listas para programar su instalación.
                </p>
              </div>
              <Link
                href="/ordenes-trabajo"
                className="text-xs font-medium text-blue-400 hover:text-blue-300 inline-flex items-center gap-1"
              >
                Ver órdenes <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="divide-y divide-zinc-800/60">
              {!summary || summary.cotizacionesPendientesDeOrden.length === 0 ? (
                <div className="py-10 px-5 text-center text-xs text-zinc-500">
                  <CheckCircle2 className="mx-auto mb-2 h-6 w-6 text-emerald-500/60" />
                  Todas las cotizaciones aprobadas ya tienen su orden de trabajo asignada.
                </div>
              ) : (
                summary.cotizacionesPendientesDeOrden.map((cot) => (
                  <div
                    key={cot.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5 hover:bg-zinc-900/70 transition-colors"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/cotizaciones/${cot.id}`}
                          className="font-mono text-xs font-semibold text-blue-400 hover:underline"
                        >
                          {cot.folio}
                        </Link>
                        <span className="text-xs text-zinc-600">•</span>
                        <span className="text-xs text-zinc-400 tabular-nums">
                          {formatDate(cot.fecha)}
                        </span>
                      </div>
                      <p className="truncate text-sm font-medium text-zinc-100">
                        {cot.cliente.nombre}
                      </p>
                      <p className="text-xs text-zinc-500 tabular-nums">
                        {cot._count.detalles} ítem(s) · {formatCurrency(cot.total)}
                      </p>
                    </div>

                    <Link
                      href={`/ordenes-trabajo?cotizacionId=${cot.id}`}
                      className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-blue-500/30 bg-blue-600/15 px-3 text-xs font-medium text-blue-300 hover:bg-blue-600/25 transition-colors self-start sm:self-center"
                    >
                      <Wrench className="h-3.5 w-3.5" />
                      Generar OT
                    </Link>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Próximas órdenes de trabajo */}
          <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 overflow-hidden">
            <div className="flex items-center justify-between border-b border-zinc-800/80 px-5 py-3.5">
              <div>
                <h2 className="text-sm font-semibold text-zinc-100">
                  Agenda operativa próxima
                </h2>
                <p className="text-xs text-zinc-500">
                  Órdenes pendientes, programadas o en curso.
                </p>
              </div>
              <Link
                href="/ordenes-trabajo"
                className="text-xs font-medium text-blue-400 hover:text-blue-300 inline-flex items-center gap-1"
              >
                Abrir calendario <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="divide-y divide-zinc-800/60">
              {!summary || summary.proximasOrdenes.length === 0 ? (
                <div className="py-10 px-5 text-center text-xs text-zinc-500">
                  No hay órdenes de trabajo activas en este momento.
                </div>
              ) : (
                summary.proximasOrdenes.map((ot) => (
                  <div
                    key={ot.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5 hover:bg-zinc-900/70 transition-colors"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-zinc-200">
                          {ot.folio}
                        </span>
                        <OrdenEstadoBadge estado={ot.estado} />
                        <PrioridadBadge prioridad={ot.prioridad} />
                      </div>
                      <p className="truncate text-sm font-medium text-zinc-100">
                        {ot.cliente.nombre}
                      </p>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-500">
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Calendar className="h-3 w-3 text-zinc-400" />
                          {ot.fechaProgramada ? formatDate(ot.fechaProgramada) : 'Sin fecha'}
                        </span>
                        {ot.horaProgramada && (
                          <span className="inline-flex items-center gap-1 font-mono">
                            <Clock className="h-3 w-3 text-zinc-400" />
                            {ot.horaProgramada}
                          </span>
                        )}
                      </div>
                    </div>

                    <Link
                      href={`/ordenes-trabajo?search=${encodeURIComponent(ot.folio)}`}
                      className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-950/70 px-3 text-xs font-medium text-zinc-300 hover:bg-zinc-800 hover:text-white transition-colors self-start sm:self-center"
                    >
                      Gestionar
                    </Link>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right: Recent quotes + Quick module navigation */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 overflow-hidden">
            <div className="flex items-center justify-between border-b border-zinc-800/80 px-5 py-3.5">
              <div>
                <h2 className="text-sm font-semibold text-zinc-100">
                  Cotizaciones recientes
                </h2>
                <p className="text-xs text-zinc-500">Últimos documentos generados.</p>
              </div>
              <Link
                href="/cotizaciones"
                className="text-xs font-medium text-blue-400 hover:text-blue-300 inline-flex items-center gap-1"
              >
                Ver todas <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="divide-y divide-zinc-800/60">
              {!summary || summary.cotizacionesRecientes.length === 0 ? (
                <div className="py-10 px-5 text-center text-xs text-zinc-500">
                  Aún no hay cotizaciones registradas.
                </div>
              ) : (
                summary.cotizacionesRecientes.map((cot) => (
                  <Link
                    key={cot.id}
                    href={`/cotizaciones/${cot.id}`}
                    className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-zinc-900/70 transition-colors"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-blue-400">
                          {cot.folio}
                        </span>
                        <CotizacionEstadoBadge estado={cot.estado} />
                      </div>
                      <p className="truncate text-sm font-medium text-zinc-200">
                        {cot.cliente.nombre}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-mono text-sm font-semibold text-zinc-100 tabular-nums">
                        {formatCurrency(cot.total)}
                      </p>
                      <p className="text-[11px] text-zinc-500 tabular-nums">
                        {formatDate(cot.fecha)}
                      </p>
                    </div>
                  </Link>
                ))
              )}
            </div>
          </div>

          {/* Quick Links */}
          <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-5 space-y-3">
            <h2 className="text-sm font-semibold text-zinc-100">Accesos directos</h2>
            <div className="grid grid-cols-2 gap-2.5">
              {[
                { label: 'Clientes', href: '/clientes', icon: Users },
                { label: 'Productos', href: '/productos', icon: Package },
                { label: 'Proveedores', href: '/proveedores', icon: Truck },
                { label: 'Órdenes OT', href: '/ordenes-trabajo', icon: Wrench },
              ].map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex items-center gap-2.5 rounded-lg border border-zinc-800 bg-zinc-950/70 px-3.5 py-2.5 text-xs font-medium text-zinc-300 hover:border-zinc-700 hover:bg-zinc-900 hover:text-zinc-100 transition-colors"
                >
                  <item.icon className="h-4 w-4 text-blue-400 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
