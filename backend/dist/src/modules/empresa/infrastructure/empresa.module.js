"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.EmpresaModule = void 0;
const common_1 = require("@nestjs/common");
const prisma_module_1 = require("../../../prisma/prisma.module");
const empresa_controller_1 = require("./controllers/empresa.controller");
const get_empresa_config_use_case_1 = require("../application/use-cases/get-empresa-config.use-case");
const update_empresa_config_use_case_1 = require("../application/use-cases/update-empresa-config.use-case");
let EmpresaModule = class EmpresaModule {
};
exports.EmpresaModule = EmpresaModule;
exports.EmpresaModule = EmpresaModule = __decorate([
    (0, common_1.Module)({
        imports: [prisma_module_1.PrismaModule],
        controllers: [empresa_controller_1.EmpresaController],
        providers: [get_empresa_config_use_case_1.GetEmpresaConfigUseCase, update_empresa_config_use_case_1.UpdateEmpresaConfigUseCase],
    })
], EmpresaModule);
//# sourceMappingURL=empresa.module.js.map