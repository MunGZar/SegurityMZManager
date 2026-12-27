import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../../../prisma/prisma.service';
export interface ParsedRequirements {
    cameraCount: number;
    channels: number;
    resolution: string | null;
    technology: 'IP' | 'ANALOG';
    brand: string | null;
    cabinetType: 'DOMO' | 'BALA' | 'PTZ' | null;
    storageTb: number;
    includeAccessories: boolean;
    includeInstallation: boolean;
}
export interface DraftQuoteItem {
    productoId?: string;
    tipo: 'PRODUCTO' | 'SERVICIO';
    nombre: string;
    descripcion?: string;
    cantidad: number;
    precioUnit: number;
    role: string;
}
export declare class AiQuotationAgentService {
    private readonly prisma;
    private readonly configService;
    private readonly logger;
    constructor(prisma: PrismaService, configService: ConfigService);
    generateQuoteDraft(prompt: string, preferredBrand?: string): Promise<{
        engine: "gemini" | "local-cctv-engine";
        summary: string;
        requirements: ParsedRequirements;
        items: DraftQuoteItem[];
        warnings: string[];
        estimatedTotal: number;
    }>;
    private buildSearchText;
    private normalizeChannels;
    private computeRecommendedStorageTb;
    private skillParseRequirements;
    private parseRequirementsDeterministic;
    private extractChannelsFromProduct;
    private skillFindRecorder;
    private skillFindCamera;
    private skillFindStorage;
    private skillFindAccessories;
    private buildSummary;
}
