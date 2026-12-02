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
exports.EmpresaController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const jwt_auth_guard_1 = require("../../../auth/infrastructure/guards/jwt-auth.guard");
const get_empresa_config_use_case_1 = require("../../application/use-cases/get-empresa-config.use-case");
const update_empresa_config_use_case_1 = require("../../application/use-cases/update-empresa-config.use-case");
const update_empresa_config_dto_1 = require("../../application/dtos/update-empresa-config.dto");
let EmpresaController = class EmpresaController {
    getEmpresaConfigUseCase;
    updateEmpresaConfigUseCase;
    constructor(getEmpresaConfigUseCase, updateEmpresaConfigUseCase) {
        this.getEmpresaConfigUseCase = getEmpresaConfigUseCase;
        this.updateEmpresaConfigUseCase = updateEmpresaConfigUseCase;
    }
    async getConfig() {
        return this.getEmpresaConfigUseCase.execute();
    }
    async updateConfig(dto) {
        return this.updateEmpresaConfigUseCase.execute(dto);
    }
};
exports.EmpresaController = EmpresaController;
__decorate([
    (0, common_1.Get)(),
    (0, swagger_1.ApiOperation)({
        summary: 'Obtener configuración general y bancaria de la empresa',
    }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], EmpresaController.prototype, "getConfig", null);
__decorate([
    (0, common_1.Put)(),
    (0, swagger_1.ApiOperation)({
        summary: 'Actualizar configuración general y bancaria de la empresa',
    }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [update_empresa_config_dto_1.UpdateEmpresaConfigDto]),
    __metadata("design:returntype", Promise)
], EmpresaController.prototype, "updateConfig", null);
exports.EmpresaController = EmpresaController = __decorate([
    (0, swagger_1.ApiTags)('Empresa'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, common_1.Controller)('empresa'),
    __metadata("design:paramtypes", [get_empresa_config_use_case_1.GetEmpresaConfigUseCase,
        update_empresa_config_use_case_1.UpdateEmpresaConfigUseCase])
], EmpresaController);
//# sourceMappingURL=empresa.controller.js.map