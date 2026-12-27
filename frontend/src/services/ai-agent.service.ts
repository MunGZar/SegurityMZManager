import { fetchApi } from '@/lib/api';
import { CotizacionDetalleTipo } from './cotizaciones.service';

export type AiQualityTier = 'ECONOMICA' | 'RECOMENDADA' | 'PREMIUM';

export interface AiDraftQuoteItem {
  productoId?: string;
  tipo: CotizacionDetalleTipo;
  nombre: string;
  descripcion?: string;
  cantidad: number;
  precioUnit: number;
  role: string;
  justification?: string;
}

export interface AiQuoteOptionDraft {
  tier: AiQualityTier;
  label: string;
  summary: string;
  items: AiDraftQuoteItem[];
  estimatedTotal: number;
  warnings: string[];
  errors: string[];
  isValid: boolean;
}

export interface AiStorageCalculation {
  cameraCount: number;
  resolution: string;
  codec: string;
  fps: number;
  bitrateMbpsPerCamera: number;
  days: number;
  recordingMode: 'CONTINUOUS' | 'MOTION';
  requiredGb: number;
  requiredTb: number;
  recommendedDiskTb: number;
}

export interface AiSolutionDesign {
  technology: 'ANALOG' | 'IP' | 'WIFI';
  requiresRecorder: boolean;
  requiresSwitchPoe: boolean;
  requiresBaluns: boolean;
  requires12vPsu: boolean;
  storageCalculation: AiStorageCalculation;
  assumptions: string[];
}

export interface AiQuoteValidation {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

export interface AiQuoteDraftResponse {
  engine: 'gemini' | 'local-cctv-engine';
  summary: string;
  items: AiDraftQuoteItem[];
  warnings: string[];
  estimatedTotal: number;
  options?: AiQuoteOptionDraft[];
  design?: AiSolutionDesign;
  validation?: AiQuoteValidation;
  assumptions?: string[];
  clarifications?: string[];
  historicalInsights?: {
    analyzedQuotations: number;
    topProductIds: string[];
  };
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
