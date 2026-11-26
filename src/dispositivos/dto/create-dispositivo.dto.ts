import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateDispositivoDto {
  @ApiProperty({
    description: 'Nombre descriptivo del dispositivo',
    example: 'Laptop Dell Latitude 5430',
    minLength: 3,
    maxLength: 100,
  })
  @IsString()
  @MinLength(3)
  @MaxLength(100)
  nombre: string;

  @ApiProperty({
    description: 'Tipo o categoría funcional del dispositivo',
    example: 'Laptop',
    minLength: 2,
    maxLength: 50,
  })
  @IsString()
  @MinLength(2)
  @MaxLength(50)
  tipo: string;

  @ApiProperty({
    description: 'Número de serie único del dispositivo',
    example: 'SN-DELL-5430-001',
    minLength: 3,
    maxLength: 100,
  })
  @IsString()
  @MinLength(3)
  @MaxLength(100)
  serial: string;

  @ApiPropertyOptional({
    description: 'Indica si el dispositivo está disponible para asignación',
    example: true,
    default: true,
  })
  @IsBoolean()
  @IsOptional()
  disponible?: boolean;

  @ApiProperty({
    description: 'UUID de la categoría a la que pertenece el dispositivo',
    example: '7a0e7382-3e44-4ac2-b975-3d965b4e6ea4',
    format: 'uuid',
  })
  @IsUUID()
  @IsNotEmpty()
  categoriaId: string;
}
