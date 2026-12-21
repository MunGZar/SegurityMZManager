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
exports.CreateAbonoDto = void 0;
const swagger_1 = require("@nestjs/swagger");
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
class CreateAbonoDto {
    monto;
    metodoPago = 'EFECTIVO';
    fecha;
    referencia;
    notas;
}
exports.CreateAbonoDto = CreateAbonoDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: 500000 }),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNumber)({}, { message: 'El monto debe ser numérico' }),
    (0, class_validator_1.Min)(1, { message: 'El monto del abono debe ser mayor a 0' }),
    __metadata("design:type", Number)
], CreateAbonoDto.prototype, "monto", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        example: 'TRANSFERENCIA',
        description: 'EFECTIVO, TRANSFERENCIA, NEQUI, DAVIPLATA, TARJETA, OTRO',
    }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], CreateAbonoDto.prototype, "metodoPago", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: '2026-12-20' }),
    (0, class_validator_1.IsDateString)(),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], CreateAbonoDto.prototype, "fecha", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'Comp. #48192' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], CreateAbonoDto.prototype, "referencia", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'Anticipo 50% para inicio de instalación' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], CreateAbonoDto.prototype, "notas", void 0);
//# sourceMappingURL=create-abono.dto.js.map