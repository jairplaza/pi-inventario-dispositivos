import { PartialType, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsUUID } from 'class-validator';
import { CreateDispositivoDto } from './create-dispositivo.dto';

export class UpdateDispositivoDto extends PartialType(CreateDispositivoDto) {
  @ApiPropertyOptional({
    description: 'Nuevo UUID de categoría para reasignar el dispositivo',
    example: '424f9c8b-9491-4456-be5a-6c44bd0dd5d8',
    format: 'uuid',
  })
  @IsUUID()
  @IsOptional()
  categoriaId?: string;
}
