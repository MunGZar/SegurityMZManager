"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.UsuariosService = void 0;
const common_1 = require("@nestjs/common");
const bcrypt = __importStar(require("bcrypt"));
const prisma_service_1 = require("../../../../prisma/prisma.service");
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
};
let UsuariosService = class UsuariosService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async findAll(query) {
        const page = query.page ?? 1;
        const limit = query.limit ?? 10;
        const skip = (page - 1) * limit;
        const where = {};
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
    async create(dto) {
        const normalizedEmail = dto.email.trim().toLowerCase();
        const existing = await this.prisma.usuario.findUnique({
            where: { email: normalizedEmail },
        });
        if (existing) {
            throw new common_1.ConflictException('Ya existe un usuario con ese correo');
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
    async update(id, dto, currentUserId) {
        const existing = await this.prisma.usuario.findUnique({ where: { id } });
        if (!existing) {
            throw new common_1.NotFoundException('Usuario no encontrado');
        }
        if (id === currentUserId && dto.activo === false) {
            throw new common_1.BadRequestException('No puedes desactivar tu propia cuenta');
        }
        const data = {};
        if (dto.nombre !== undefined)
            data.nombre = dto.nombre.trim();
        if (dto.rol !== undefined)
            data.rol = dto.rol;
        if (dto.activo !== undefined) {
            data.activo = dto.activo;
            if (!dto.activo)
                data.refreshToken = null;
        }
        if (dto.email !== undefined) {
            const normalizedEmail = dto.email.trim().toLowerCase();
            if (normalizedEmail !== existing.email) {
                const conflict = await this.prisma.usuario.findUnique({
                    where: { email: normalizedEmail },
                });
                if (conflict) {
                    throw new common_1.ConflictException('Ya existe un usuario con ese correo');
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
    async softDelete(id, currentUserId) {
        if (id === currentUserId) {
            throw new common_1.BadRequestException('No puedes eliminar tu propia cuenta');
        }
        const existing = await this.prisma.usuario.findUnique({ where: { id } });
        if (!existing) {
            throw new common_1.NotFoundException('Usuario no encontrado');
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
    async restore(id) {
        const existing = await this.prisma.usuario.findUnique({ where: { id } });
        if (!existing) {
            throw new common_1.NotFoundException('Usuario no encontrado');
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
};
exports.UsuariosService = UsuariosService;
exports.UsuariosService = UsuariosService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], UsuariosService);
//# sourceMappingURL=usuarios.service.js.map