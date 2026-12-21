import { PrismaService } from '../../../../prisma/prisma.service';
import { CreateUsuarioDto, GetUsuariosQueryDto, UpdateUsuarioDto } from '../../application/dtos/usuario.dto';
export declare class UsuariosService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    findAll(query: GetUsuariosQueryDto): Promise<{
        data: {
            id: string;
            email: string;
            nombre: string;
            rol: import("@prisma/client").$Enums.UsuarioRol;
            activo: boolean;
            lastActivityAt: Date;
            deletedAt: Date | null;
            createdAt: Date;
            updatedAt: Date;
        }[];
        total: number;
        page: number;
        limit: number;
        totalPages: number;
    }>;
    create(dto: CreateUsuarioDto): Promise<{
        id: string;
        email: string;
        nombre: string;
        rol: import("@prisma/client").$Enums.UsuarioRol;
        activo: boolean;
        lastActivityAt: Date;
        deletedAt: Date | null;
        createdAt: Date;
        updatedAt: Date;
    }>;
    update(id: string, dto: UpdateUsuarioDto, currentUserId: string): Promise<{
        id: string;
        email: string;
        nombre: string;
        rol: import("@prisma/client").$Enums.UsuarioRol;
        activo: boolean;
        lastActivityAt: Date;
        deletedAt: Date | null;
        createdAt: Date;
        updatedAt: Date;
    }>;
    softDelete(id: string, currentUserId: string): Promise<void>;
    restore(id: string): Promise<{
        id: string;
        email: string;
        nombre: string;
        rol: import("@prisma/client").$Enums.UsuarioRol;
        activo: boolean;
        lastActivityAt: Date;
        deletedAt: Date | null;
        createdAt: Date;
        updatedAt: Date;
    }>;
}
