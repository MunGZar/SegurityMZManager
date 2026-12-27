import { DraftQuoteItem, ParsedRequirements, QuoteOptionDraft } from '../../domain/cctv-agent.types';
import { CatalogSelectorService } from './catalog-selector.service';
import { CctvSolutionDesignerService } from './cctv-solution-designer.service';
import { QuoteValidatorService } from './quote-validator.service';
import { RequirementParserService } from './requirement-parser.service';
export type { DraftQuoteItem, ParsedRequirements, } from '../../domain/cctv-agent.types';
export declare class AiQuotationAgentService {
    private readonly parser;
    private readonly designer;
    private readonly selector;
    private readonly validator;
    constructor(parser: RequirementParserService, designer: CctvSolutionDesignerService, selector: CatalogSelectorService, validator: QuoteValidatorService);
    generateQuoteDraft(prompt: string, preferredBrand?: string): Promise<{
        engine: "gemini" | "local-cctv-engine";
        summary: string;
        requirements: ParsedRequirements;
        items: DraftQuoteItem[];
        warnings: string[];
        estimatedTotal: number;
        options: QuoteOptionDraft[];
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
    private buildOption;
}
