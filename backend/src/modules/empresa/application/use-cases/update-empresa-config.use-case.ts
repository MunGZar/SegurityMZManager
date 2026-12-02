import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../prisma/prisma.service';
import { UpdateEmpresaConfigDto } from '../dtos/update-empresa-config.dto';

@Injectable()
export class UpdateEmpresaConfigUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(dto: UpdateEmpresaConfigDto) {
    return this.prisma.empresaConfig.upsert({
      where: { id: 'default' },
      create: {
        id: 'default',
        ...dto,
      },
      update: {
        ...dto,
      },
    });
  }
}
