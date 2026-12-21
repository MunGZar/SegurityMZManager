import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { MetodoPago } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsDateString,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateAbonoDto {
  @ApiProperty({ example: 500000, description: 'Monto del abono o anticipo' })
  @Type(() => Number)
  @IsNumber({}, { message: 'El monto debe ser un número válido' })
  @Min(1, { message: 'El monto debe ser mayor a 0' })
  monto: number;

  @ApiPropertyOptional({ enum: MetodoPago, default: MetodoPago.TRANSFERENCIA })
  @IsEnum(MetodoPago)
  @IsOptional()
  metodoPago?: MetodoPago = MetodoPago.TRANSFERENCIA;

  @ApiPropertyOptional({ example: 'COMP-88412' })
  @IsString()
  @MaxLength(100)
  @IsOptional()
  referencia?: string;

  @ApiPropertyOptional({ example: 'Anticipo 50% para inicio de instalación' })
  @IsString()
  @MaxLength(500)
  @IsOptional()
  notas?: string;

  @ApiPropertyOptional({ description: 'Fecha del abono (ISO 8601)' })
  @IsDateString()
  @IsOptional()
  fecha?: string;
}
