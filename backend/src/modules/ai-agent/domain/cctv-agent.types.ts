export type CctvTechnology = 'ANALOG' | 'IP' | 'WIFI';
export type CabinetType = 'DOMO' | 'BALA' | 'PTZ';
export type EnvironmentType = 'INDOOR' | 'OUTDOOR' | 'MIXED';
export type QualityTier = 'ECONOMICA' | 'RECOMENDADA' | 'PREMIUM';
export type RecordingMode = 'CONTINUOUS' | 'MOTION';
export type InstallationScenario = 'HOME' | 'COMMERCIAL' | 'INDUSTRIAL';

export interface ParsedRequirements {
  cameraCount: number;
  channels: number;
  resolution: string | null; // '2MP' | '4MP' | '5MP' | '8MP' | null
  technology: CctvTechnology;
  brand: string | null;
  cabinetType: CabinetType | null;
  environment: EnvironmentType | null;
  indoorCount: number;
  outdoorCount: number;
  storageDays: number;
  storageTb: number;
  recordingMode: RecordingMode;
  includeAccessories: boolean;
  includeInstallation: boolean;
  onlyEquipment: boolean;
  remoteViewing: boolean;
  scenario: InstallationScenario | null;
  qualityTier: QualityTier;
  requestedTiers: QualityTier[];
  budgetMax: number | null;
  assumptions: string[];
  clarifications: string[];
}

export interface StorageCalculation {
  cameraCount: number;
  resolution: string;
  codec: 'H.265+' | 'H.265' | 'H.264';
  fps: number;
  bitrateMbpsPerCamera: number;
  days: number;
  recordingMode: RecordingMode;
  dutyCycleFactor: number;
  requiredGb: number;
  requiredTb: number;
  recommendedDiskTb: number;
}

export interface ComponentRequirement {
  role: string;
  required: boolean;
  quantity: number;
  justification: string;
}

export interface SolutionDesign {
  technology: CctvTechnology;
  requiresRecorder: boolean;
  requiresSwitchPoe: boolean;
  requiresBaluns: boolean;
  requires12vPsu: boolean;
  requiresJunctionBoxes: boolean;
  requiresUtpCable: boolean;
  storageCalculation: StorageCalculation;
  components: ComponentRequirement[];
  assumptions: string[];
}

export interface DraftQuoteItem {
  productoId?: string;
  tipo: 'PRODUCTO' | 'SERVICIO';
  nombre: string;
  descripcion?: string;
  cantidad: number;
  precioUnit: number;
  role: string;
  justification?: string;
}

export interface CatalogProduct {
  id: string;
  codigoInterno: string;
  referencia: string | null;
  nombre: string;
  modelo: string | null;
  descripcion: string | null;
  precioVenta: unknown;
  stock: number;
  resolucion: string | null;
  tecnologia: string | null;
  tipo: string | null;
  lente: string | null;
  audio: string | null;
  visionNocturna: string | null;
  alimentacion: string | null;
  proteccionIP: string | null;
  marca: { nombre: string } | null;
  categoria: { nombre: string } | null;
}

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

export interface QuoteOptionDraft {
  tier: QualityTier;
  label: string;
  summary: string;
  items: DraftQuoteItem[];
  estimatedTotal: number;
  warnings: string[];
  errors: string[];
  isValid: boolean;
}

export interface HistoricalInsights {
  analyzedQuotations: number;
  topProductIds: string[];
}
