import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { CotizacionIvaModo } from '@prisma/client';

export class UpdateEmpresaConfigDto {
  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  nombreComercial?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  razonSocial?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  identificacionFiscal?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  slogan?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  telefono?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  whatsapp?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  email?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  direccion?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  ciudad?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  logoUrl?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  moneda?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  locale?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  banco?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  tipoCuenta?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  numeroCuenta?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  titularCuenta?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  documentoTitular?: string;

  @ApiPropertyOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100)
  @IsOptional()
  porcentajeIvaDefault?: number;

  @ApiPropertyOptional({ enum: CotizacionIvaModo })
  @IsEnum(CotizacionIvaModo)
  @IsOptional()
  ivaModoDefault?: CotizacionIvaModo;

  @ApiPropertyOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(365)
  @IsOptional()
  validezDiasDefault?: number;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  formaPagoDefault?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  tiempoEjecucionDefault?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  garantiaDefault?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  nombreAsesorDefault?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  cargoAsesorDefault?: string;
}
