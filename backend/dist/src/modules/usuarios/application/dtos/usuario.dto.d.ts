import { UsuarioRol } from '@prisma/client';
export declare class CreateUsuarioDto {
    nombre: string;
    email: string;
    password: string;
    rol?: UsuarioRol;
    activo?: boolean;
}
export declare class UpdateUsuarioDto {
    nombre?: string;
    email?: string;
    password?: string;
    rol?: UsuarioRol;
    activo?: boolean;
}
export declare class GetUsuariosQueryDto {
    search?: string;
    page?: number;
    limit?: number;
    includeDeleted?: boolean;
}
