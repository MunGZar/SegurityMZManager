import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UsuarioRol } from '@prisma/client';
import type { Request } from 'express';
import { JwtAuthGuard } from '../../../auth/infrastructure/guards/jwt-auth.guard';
import { RolesGuard } from '../../../auth/infrastructure/guards/roles.guard';
import { Roles } from '../../../auth/infrastructure/decorators/roles.decorator';
import {
  CreateUsuarioDto,
  GetUsuariosQueryDto,
  UpdateUsuarioDto,
} from '../../application/dtos/usuario.dto';
import { UsuariosService } from '../services/usuarios.service';

@ApiTags('Usuarios')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UsuarioRol.ADMIN)
@Controller('usuarios')
export class UsuariosController {
  constructor(private readonly usuariosService: UsuariosService) {}

  @Get()
  @ApiOperation({ summary: 'Listar usuarios del sistema (solo ADMIN)' })
  findAll(@Query() query: GetUsuariosQueryDto) {
    return this.usuariosService.findAll(query);
  }

  @Post()
  @ApiOperation({ summary: 'Crear un nuevo usuario (solo ADMIN)' })
  create(@Body() dto: CreateUsuarioDto) {
    return this.usuariosService.create(dto);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Actualizar usuario (solo ADMIN)' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateUsuarioDto,
    @Req() req: Request,
  ) {
    const currentUser = req.user as { id: string };
    return this.usuariosService.update(id, dto, currentUser.id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Desactivar usuario lógicamente (solo ADMIN)' })
  remove(@Param('id') id: string, @Req() req: Request) {
    const currentUser = req.user as { id: string };
    return this.usuariosService.softDelete(id, currentUser.id);
  }

  @Patch(':id/restore')
  @ApiOperation({ summary: 'Restaurar usuario eliminado (solo ADMIN)' })
  restore(@Param('id') id: string) {
    return this.usuariosService.restore(id);
  }
}
