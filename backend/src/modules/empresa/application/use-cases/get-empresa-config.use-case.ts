import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../prisma/prisma.service';

@Injectable()
export class GetEmpresaConfigUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute() {
    let config = await this.prisma.empresaConfig.findUnique({
      where: { id: 'default' },
    });

    if (!config) {
      config = await this.prisma.empresaConfig.create({
        data: { id: 'default' },
      });
    }

    return config;
  }
}
