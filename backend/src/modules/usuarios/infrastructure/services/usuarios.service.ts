import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../../../../prisma/prisma.service';
import {
  CreateUsuarioDto,
  GetUsuariosQueryDto,
  UpdateUsuarioDto,
} from '../../application/dtos/usuario.dto';

const USER_PUBLIC_SELECT = {
  id: true,
  email: true,
  nombre: true,
  rol: true,
  activo: true,
  lastActivityAt: true,
  deletedAt: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.UsuarioSelect;

@Injectable()
export class UsuariosService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: GetUsuariosQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const skip = (page - 1) * limit;

    const where: Prisma.UsuarioWhereInput = {};
    if (!query.includeDeleted) {
      where.deletedAt = null;
    }
    if (query.search?.trim()) {
      const q = query.search.trim();
      where.OR = [{ nombre: { contains: q } }, { email: { contains: q } }];
    }

    const [data, total] = await Promise.all([
      this.prisma.usuario.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: USER_PUBLIC_SELECT,
      }),
      this.prisma.usuario.count({ where }),
    ]);

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async create(dto: CreateUsuarioDto) {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const existing = await this.prisma.usuario.findUnique({
      where: { email: normalizedEmail },
    });
    if (existing) {
      throw new ConflictException('Ya existe un usuario con ese correo');
    }

    const hashedPassword = await bcrypt.hash(dto.password, 10);
    return this.prisma.usuario.create({
      data: {
        nombre: dto.nombre.trim(),
        email: normalizedEmail,
        password: hashedPassword,
        rol: dto.rol ?? 'OPERADOR',
        activo: dto.activo ?? true,
      },
      select: USER_PUBLIC_SELECT,
    });
  }

  async update(id: string, dto: UpdateUsuarioDto, currentUserId: string) {
    const existing = await this.prisma.usuario.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Usuario no encontrado');
    }

    if (id === currentUserId && dto.activo === false) {
      throw new BadRequestException('No puedes desactivar tu propia cuenta');
    }

    const data: Prisma.UsuarioUpdateInput = {};
    if (dto.nombre !== undefined) data.nombre = dto.nombre.trim();
    if (dto.rol !== undefined) data.rol = dto.rol;
    if (dto.activo !== undefined) {
      data.activo = dto.activo;
      if (!dto.activo) data.refreshToken = null;
    }

    if (dto.email !== undefined) {
      const normalizedEmail = dto.email.trim().toLowerCase();
      if (normalizedEmail !== existing.email) {
        const conflict = await this.prisma.usuario.findUnique({
          where: { email: normalizedEmail },
        });
        if (conflict) {
          throw new ConflictException('Ya existe un usuario con ese correo');
        }
        data.email = normalizedEmail;
      }
    }

    if (dto.password?.trim()) {
      data.password = await bcrypt.hash(dto.password.trim(), 10);
      data.refreshToken = null;
    }

    return this.prisma.usuario.update({
      where: { id },
      data,
      select: USER_PUBLIC_SELECT,
    });
  }

  async softDelete(id: string, currentUserId: string) {
    if (id === currentUserId) {
      throw new BadRequestException('No puedes eliminar tu propia cuenta');
    }

    const existing = await this.prisma.usuario.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Usuario no encontrado');
    }

    await this.prisma.usuario.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        activo: false,
        refreshToken: null,
      },
    });
  }

  async restore(id: string) {
    const existing = await this.prisma.usuario.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Usuario no encontrado');
    }

    return this.prisma.usuario.update({
      where: { id },
      data: {
        deletedAt: null,
        activo: true,
      },
      select: USER_PUBLIC_SELECT,
    });
  }
}
