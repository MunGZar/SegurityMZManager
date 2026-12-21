"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppModule = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const core_1 = require("@nestjs/core");
const throttler_1 = require("@nestjs/throttler");
const app_controller_1 = require("./app.controller");
const app_service_1 = require("./app.service");
const prisma_module_1 = require("./prisma/prisma.module");
const clientes_module_1 = require("./modules/clientes/infrastructure/clientes.module");
const auth_module_1 = require("./modules/auth/infrastructure/auth.module");
const proveedores_module_1 = require("./modules/proveedores/infrastructure/proveedores.module");
const marcas_module_1 = require("./modules/marcas/infrastructure/marcas.module");
const categorias_module_1 = require("./modules/categorias/infrastructure/categorias.module");
const productos_module_1 = require("./modules/productos/infrastructure/productos.module");
const cotizaciones_module_1 = require("./modules/cotizaciones/infrastructure/cotizaciones.module");
const ordenes_trabajo_module_1 = require("./modules/ordenes-trabajo/infrastructure/ordenes-trabajo.module");
const dashboard_module_1 = require("./modules/dashboard/infrastructure/dashboard.module");
const empresa_module_1 = require("./modules/empresa/infrastructure/empresa.module");
const uploads_module_1 = require("./modules/uploads/infrastructure/uploads.module");
const usuarios_module_1 = require("./modules/usuarios/infrastructure/usuarios.module");
const ai_agent_module_1 = require("./modules/ai-agent/infrastructure/ai-agent.module");
let AppModule = class AppModule {
};
exports.AppModule = AppModule;
exports.AppModule = AppModule = __decorate([
    (0, common_1.Module)({
        imports: [
            config_1.ConfigModule.forRoot({
                isGlobal: true,
            }),
            throttler_1.ThrottlerModule.forRoot([
                {
                    ttl: 60000,
                    limit: 120,
                },
            ]),
            prisma_module_1.PrismaModule,
            clientes_module_1.ClientesModule,
            auth_module_1.AuthModule,
            proveedores_module_1.ProveedoresModule,
            marcas_module_1.MarcasModule,
            categorias_module_1.CategoriasModule,
            productos_module_1.ProductosModule,
            cotizaciones_module_1.CotizacionesModule,
            ordenes_trabajo_module_1.OrdenesTrabajoModule,
            dashboard_module_1.DashboardModule,
            empresa_module_1.EmpresaModule,
            uploads_module_1.UploadsModule,
            usuarios_module_1.UsuariosModule,
            ai_agent_module_1.AiAgentModule,
        ],
        controllers: [app_controller_1.AppController],
        providers: [
            app_service_1.AppService,
            {
                provide: core_1.APP_GUARD,
                useClass: throttler_1.ThrottlerGuard,
            },
        ],
    })
], AppModule);
//# sourceMappingURL=app.module.js.map