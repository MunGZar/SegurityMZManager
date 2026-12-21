import type { Request } from 'express';
import { CreateUsuarioDto, GetUsuariosQueryDto, UpdateUsuarioDto } from '../../application/dtos/usuario.dto';
import { UsuariosService } from '../services/usuarios.service';
export declare class UsuariosController {
    private readonly usuariosService;
    constructor(usuariosService: UsuariosService);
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
    update(id: string, dto: UpdateUsuarioDto, req: Request): Promise<{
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
    remove(id: string, req: Request): Promise<void>;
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
