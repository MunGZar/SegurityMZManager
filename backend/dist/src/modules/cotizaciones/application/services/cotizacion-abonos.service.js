"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CotizacionAbonosService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../../../prisma/prisma.service");
let CotizacionAbonosService = class CotizacionAbonosService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async addAbono(cotizacionId, dto) {
        const cotizacion = await this.prisma.cotizacion.findUnique({
            where: { id: cotizacionId },
            include: { abonos: true },
        });
        if (!cotizacion || cotizacion.deletedAt) {
            throw new common_1.NotFoundException('Cotización no encontrada');
        }
        const total = Number(cotizacion.total);
        const yaAbonado = cotizacion.abonos.reduce((sum, a) => sum + Number(a.monto), 0);
        const saldoPendiente = Math.max(0, total - yaAbonado);
        if (dto.monto > saldoPendiente + 0.01) {
            throw new common_1.BadRequestException(`El abono (${dto.monto}) supera el saldo pendiente (${saldoPendiente})`);
        }
        return this.prisma.cotizacionAbono.create({
            data: {
                cotizacionId,
                monto: dto.monto,
                metodoPago: dto.metodoPago || 'EFECTIVO',
                fecha: dto.fecha ? new Date(dto.fecha) : new Date(),
                referencia: dto.referencia?.trim() || null,
                notas: dto.notas?.trim() || null,
            },
        });
    }
    async removeAbono(cotizacionId, abonoId) {
        const abono = await this.prisma.cotizacionAbono.findFirst({
            where: { id: abonoId, cotizacionId },
        });
        if (!abono) {
            throw new common_1.NotFoundException('Abono no encontrado');
        }
        await this.prisma.cotizacionAbono.delete({
            where: { id: abonoId },
        });
    }
};
exports.CotizacionAbonosService = CotizacionAbonosService;
exports.CotizacionAbonosService = CotizacionAbonosService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], CotizacionAbonosService);
//# sourceMappingURL=cotizacion-abonos.service.js.map