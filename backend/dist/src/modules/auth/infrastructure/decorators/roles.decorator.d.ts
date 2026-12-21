import { UsuarioRol } from '@prisma/client';
export declare const ROLES_KEY = "roles";
export declare const Roles: (...roles: UsuarioRol[]) => import("@nestjs/common").CustomDecorator<string>;
