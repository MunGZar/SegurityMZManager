import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class GenerateQuoteDraftDto {
  @ApiProperty({
    example:
      'Créame una cotización con cámaras de 5 MPX y un DVR de 4 canales con todo lo necesario para la instalación',
  })
  @IsString()
  @IsNotEmpty({ message: 'Describe lo que necesitas cotizar' })
  @MaxLength(1000)
  prompt: string;

  @ApiPropertyOptional({
    description: 'Marca preferida opcional (Hikvision, Dahua, HiLook, etc.)',
  })
  @IsString()
  @IsOptional()
  preferredBrand?: string;
}
