"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AiAgentController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const jwt_auth_guard_1 = require("../../../auth/infrastructure/guards/jwt-auth.guard");
const generate_quote_draft_dto_1 = require("../../application/dtos/generate-quote-draft.dto");
const ai_quotation_agent_service_1 = require("../../application/services/ai-quotation-agent.service");
let AiAgentController = class AiAgentController {
    agentService;
    constructor(agentService) {
        this.agentService = agentService;
    }
    generateQuoteDraft(dto) {
        return this.agentService.generateQuoteDraft(dto.prompt, dto.preferredBrand);
    }
};
exports.AiAgentController = AiAgentController;
__decorate([
    (0, common_1.Post)('quote-draft'),
    (0, swagger_1.ApiOperation)({
        summary: 'Generar borrador de cotización CCTV con equipos y accesorios reales de la base de datos',
    }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [generate_quote_draft_dto_1.GenerateQuoteDraftDto]),
    __metadata("design:returntype", void 0)
], AiAgentController.prototype, "generateQuoteDraft", null);
exports.AiAgentController = AiAgentController = __decorate([
    (0, swagger_1.ApiTags)('Agente IA'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, common_1.Controller)('ai-agent'),
    __metadata("design:paramtypes", [ai_quotation_agent_service_1.AiQuotationAgentService])
], AiAgentController);
//# sourceMappingURL=ai-agent.controller.js.map