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
exports.UpdateCotizacionUseCase = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const cotizaciones_repository_interface_1 = require("../../domain/cotizaciones.repository.interface");
let UpdateCotizacionUseCase = class UpdateCotizacionUseCase {
    cotizacionesRepository;
    constructor(cotizacionesRepository) {
        this.cotizacionesRepository = cotizacionesRepository;
    }
    async execute(id, dto) {
        const existing = await this.cotizacionesRepository.findById(id);
        if (!existing) {
            throw new common_1.NotFoundException(`Cotización con ID '${id}' no encontrada`);
        }
        let subtotal = Number(existing.subtotal);
        const descuento = dto.descuento !== undefined ? dto.descuento : Number(existing.descuento);
        if (dto.detalles) {
            if (dto.detalles.length === 0) {
                throw new common_1.BadRequestException('La cotización debe incluir al menos un ítem o servicio');
            }
            subtotal = 0;
            dto.detalles = dto.detalles.map((item) => {
                const itemSubtotal = item.cantidad * item.precioUnit;
                subtotal += itemSubtotal;
                return {
                    ...item,
                    subtotal: itemSubtotal,
                };
            });
        }
        const ivaModo = dto.ivaModo ?? existing.ivaModo;
        const rawPorcentaje = dto.porcentajeIva !== undefined
            ? dto.porcentajeIva
            : Number(existing.porcentajeIva);
        const porcentajeIva = ivaModo === client_1.CotizacionIvaModo.DISCRIMINADO
            ? Math.max(0, rawPorcentaje)
            : 0;
        const base = Math.max(0, subtotal - descuento);
        const impuesto = ivaModo === client_1.CotizacionIvaModo.DISCRIMINADO
            ? Math.round(base * (porcentajeIva / 100) * 100) / 100
            : 0;
        const total = base + impuesto;
        return this.cotizacionesRepository.update(id, {
            ...dto,
            ivaModo,
            porcentajeIva,
            subtotal,
            impuesto,
            total,
        });
    }
};
exports.UpdateCotizacionUseCase = UpdateCotizacionUseCase;
exports.UpdateCotizacionUseCase = UpdateCotizacionUseCase = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [cotizaciones_repository_interface_1.ICotizacionesRepository])
], UpdateCotizacionUseCase);
//# sourceMappingURL=update-cotizacion.use-case.js.map