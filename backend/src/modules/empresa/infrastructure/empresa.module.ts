import { Module } from '@nestjs/common';
import { PrismaModule } from '../../../prisma/prisma.module';
import { EmpresaController } from './controllers/empresa.controller';
import { GetEmpresaConfigUseCase } from '../application/use-cases/get-empresa-config.use-case';
import { UpdateEmpresaConfigUseCase } from '../application/use-cases/update-empresa-config.use-case';

@Module({
  imports: [PrismaModule],
  controllers: [EmpresaController],
  providers: [GetEmpresaConfigUseCase, UpdateEmpresaConfigUseCase],
})
export class EmpresaModule {}
