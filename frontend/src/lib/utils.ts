import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getErrorMessage(err: unknown, fallback = 'Ha ocurrido un error inesperado'): string {
  if (err instanceof Error && err.message) return err.message;
  if (typeof err === 'string' && err) return err;
  return fallback;
}

const DEFAULT_LOCALE = process.env.NEXT_PUBLIC_LOCALE || 'es-CL';
const DEFAULT_CURRENCY = process.env.NEXT_PUBLIC_CURRENCY || 'CLP';

export function formatCurrency(amount: number | string | null | undefined): string {
  const num = Number(amount ?? 0);
  if (isNaN(num)) return '$0';
  return new Intl.NumberFormat(DEFAULT_LOCALE, {
    style: 'currency',
    currency: DEFAULT_CURRENCY,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatDate(dateInput?: string | Date | null, withTime = false): string {
  if (!dateInput) return '—';
  const date = new Date(dateInput);
  if (isNaN(date.getTime())) return '—';

  const options: Intl.DateTimeFormatOptions = {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    ...(withTime && { hour: '2-digit', minute: '2-digit' }),
  };

  return date.toLocaleDateString(DEFAULT_LOCALE, options);
}

export function formatLongDate(dateInput?: string | Date | null): string {
  if (!dateInput) return 'Por coordinar';
  const date = new Date(dateInput);
  if (isNaN(date.getTime())) return 'Por coordinar';
  return date.toLocaleDateString(DEFAULT_LOCALE, {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

/**
 * Devuelve YYYY-MM-DD usando la fecha local (evita desfases de zona horaria por UTC).
 */
export function toLocalDateKey(dateInput: string | Date): string {
  const d = new Date(dateInput);
  if (isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
