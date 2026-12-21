import { fetchApi } from '@/lib/api';
import { CotizacionDetalleTipo } from './cotizaciones.service';

export interface AiDraftQuoteItem {
  productoId?: string;
  tipo: CotizacionDetalleTipo;
  nombre: string;
  descripcion?: string;
  cantidad: number;
  precioUnit: number;
  role: string;
}

export interface AiQuoteDraftResponse {
  engine: 'gemini' | 'local-cctv-engine';
  summary: string;
  items: AiDraftQuoteItem[];
  warnings: string[];
  estimatedTotal: number;
}

export const aiAgentService = {
  generateQuoteDraft: (
    prompt: string,
    preferredBrand?: string,
  ): Promise<AiQuoteDraftResponse> =>
    fetchApi<AiQuoteDraftResponse>('/ai-agent/quote-draft', {
      method: 'POST',
      body: JSON.stringify({
        prompt,
        ...(preferredBrand ? { preferredBrand } : {}),
      }),
    }),
};
