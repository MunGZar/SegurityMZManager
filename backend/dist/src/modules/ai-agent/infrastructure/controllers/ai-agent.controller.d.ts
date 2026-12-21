import { GenerateQuoteDraftDto } from '../../application/dtos/generate-quote-draft.dto';
import { AiQuotationAgentService } from '../../application/services/ai-quotation-agent.service';
export declare class AiAgentController {
    private readonly agentService;
    constructor(agentService: AiQuotationAgentService);
    generateQuoteDraft(dto: GenerateQuoteDraftDto): Promise<{
        engine: "gemini" | "local-cctv-engine";
        summary: string;
        requirements: import("../../application/services/ai-quotation-agent.service").ParsedRequirements;
        items: import("../../application/services/ai-quotation-agent.service").DraftQuoteItem[];
        warnings: string[];
        estimatedTotal: number;
    }>;
}
