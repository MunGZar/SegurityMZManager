"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AiAgentModule = void 0;
const common_1 = require("@nestjs/common");
const prisma_module_1 = require("../../../prisma/prisma.module");
const ai_quotation_agent_service_1 = require("../application/services/ai-quotation-agent.service");
const catalog_selector_service_1 = require("../application/services/catalog-selector.service");
const cctv_solution_designer_service_1 = require("../application/services/cctv-solution-designer.service");
const quote_validator_service_1 = require("../application/services/quote-validator.service");
const requirement_parser_service_1 = require("../application/services/requirement-parser.service");
const ai_agent_controller_1 = require("./controllers/ai-agent.controller");
let AiAgentModule = class AiAgentModule {
};
exports.AiAgentModule = AiAgentModule;
exports.AiAgentModule = AiAgentModule = __decorate([
    (0, common_1.Module)({
        imports: [prisma_module_1.PrismaModule],
        controllers: [ai_agent_controller_1.AiAgentController],
        providers: [
            requirement_parser_service_1.RequirementParserService,
            cctv_solution_designer_service_1.CctvSolutionDesignerService,
            catalog_selector_service_1.CatalogSelectorService,
            quote_validator_service_1.QuoteValidatorService,
            ai_quotation_agent_service_1.AiQuotationAgentService,
        ],
    })
], AiAgentModule);
//# sourceMappingURL=ai-agent.module.js.map