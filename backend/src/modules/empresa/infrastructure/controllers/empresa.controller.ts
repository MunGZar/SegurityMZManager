import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../auth/infrastructure/guards/jwt-auth.guard';
import { GetEmpresaConfigUseCase } from '../../application/use-cases/get-empresa-config.use-case';
import { UpdateEmpresaConfigUseCase } from '../../application/use-cases/update-empresa-config.use-case';
import { UpdateEmpresaConfigDto } from '../../application/dtos/update-empresa-config.dto';

@ApiTags('Empresa')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('empresa')
export class EmpresaController {
  constructor(
    private readonly getEmpresaConfigUseCase: GetEmpresaConfigUseCase,
    private readonly updateEmpresaConfigUseCase: UpdateEmpresaConfigUseCase,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'Obtener configuración general y bancaria de la empresa',
  })
  async getConfig() {
    return this.getEmpresaConfigUseCase.execute();
  }

  @Put()
  @ApiOperation({
    summary: 'Actualizar configuración general y bancaria de la empresa',
  })
  async updateConfig(@Body() dto: UpdateEmpresaConfigDto) {
    return this.updateEmpresaConfigUseCase.execute(dto);
  }
}
