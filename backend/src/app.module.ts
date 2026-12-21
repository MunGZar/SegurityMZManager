import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { ClientesModule } from './modules/clientes/infrastructure/clientes.module';
import { AuthModule } from './modules/auth/infrastructure/auth.module';
import { ProveedoresModule } from './modules/proveedores/infrastructure/proveedores.module';
import { MarcasModule } from './modules/marcas/infrastructure/marcas.module';
import { CategoriasModule } from './modules/categorias/infrastructure/categorias.module';
import { ProductosModule } from './modules/productos/infrastructure/productos.module';
import { CotizacionesModule } from './modules/cotizaciones/infrastructure/cotizaciones.module';
import { OrdenesTrabajoModule } from './modules/ordenes-trabajo/infrastructure/ordenes-trabajo.module';
import { DashboardModule } from './modules/dashboard/infrastructure/dashboard.module';
import { EmpresaModule } from './modules/empresa/infrastructure/empresa.module';
import { UploadsModule } from './modules/uploads/infrastructure/uploads.module';
import { UsuariosModule } from './modules/usuarios/infrastructure/usuarios.module';
import { AiAgentModule } from './modules/ai-agent/infrastructure/ai-agent.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 120,
      },
    ]),
    PrismaModule,
    ClientesModule,
    AuthModule,
    ProveedoresModule,
    MarcasModule,
    CategoriasModule,
    ProductosModule,
    CotizacionesModule,
    OrdenesTrabajoModule,
    DashboardModule,
    EmpresaModule,
    UploadsModule,
    UsuariosModule,
    AiAgentModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
