import { GenerateQuoteDraftDto } from '../../application/dtos/generate-quote-draft.dto';
import { AiQuotationAgentService } from '../../application/services/ai-quotation-agent.service';
export declare class AiAgentController {
    private readonly agentService;
    constructor(agentService: AiQuotationAgentService);
    generateQuoteDraft(dto: GenerateQuoteDraftDto): Promise<{
        engine: "gemini" | "local-cctv-engine";
        summary: string;
        requirements: import("../../domain/cctv-agent.types").ParsedRequirements;
        items: import("../../domain/cctv-agent.types").DraftQuoteItem[];
        warnings: string[];
        estimatedTotal: number;
        options: import("../../domain/cctv-agent.types").QuoteOptionDraft[];
        design: import("../../domain/cctv-agent.types").SolutionDesign;
        validation: {
            isValid: boolean;
            errors: string[];
            warnings: string[];
        };
        assumptions: string[];
        clarifications: string[];
        historicalInsights: import("../../domain/cctv-agent.types").HistoricalInsights;
    }>;
}
