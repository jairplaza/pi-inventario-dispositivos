import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Rol } from '../users/rol.enum';
import { CategoriasService } from './categorias.service';
import { CreateCategoriaDto } from './dto/create-categoria.dto';
import { UpdateCategoriaDto } from './dto/update-categoria.dto';

@ApiTags('Categorías')
@Controller('categorias')
export class CategoriasController {
  constructor(private readonly categoriasService: CategoriasService) {}

  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Crear una categoría',
    description: 'Registra una nueva categoría de dispositivos. Exclusivo para el rol ADMIN.',
  })
  @ApiResponse({
    status: 201,
    description: 'Categoría creada correctamente',
    schema: {
      example: {
        id: '7a0e7382-3e44-4ac2-b975-3d965b4e6ea4',
        nombre: 'Monitores',
        descripcion: 'Pantallas y monitores de oficina',
      },
    },
  })
  @ApiResponse({ status: 400, description: 'Datos de entrada inválidos' })
  @ApiResponse({ status: 401, description: 'No autenticado' })
  @ApiResponse({ status: 403, description: 'Solo usuarios con rol ADMIN pueden crear categorías' })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Rol.ADMIN)
  @Post()
  create(@Body() createCategoriaDto: CreateCategoriaDto) {
    return this.categoriasService.create(createCategoriaDto);
  }

  @ApiOperation({
    summary: 'Listar todas las categorías',
    description: 'Devuelve la lista completa de categorías disponibles. Es público.',
  })
  @ApiResponse({
    status: 200,
    description: 'Listado de categorías obtenido correctamente',
  })
  @Get()
  findAll() {
    return this.categoriasService.findAll();
  }

  @ApiOperation({
    summary: 'Obtener una categoría por ID',
    description: 'Busca y devuelve una categoría específica mediante su UUID. Es público.',
  })
  @ApiParam({
    name: 'id',
    description: 'UUID de la categoría',
    example: '7a0e7382-3e44-4ac2-b975-3d965b4e6ea4',
  })
  @ApiResponse({ status: 200, description: 'Categoría encontrada' })
  @ApiResponse({ status: 400, description: 'El ID no es un UUID válido' })
  @ApiResponse({ status: 404, description: 'Categoría no encontrada' })
  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.categoriasService.findOne(id);
  }

  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Actualizar una categoría',
    description: 'Modifica los datos de una categoría existente. Exclusivo para el rol ADMIN.',
  })
  @ApiParam({
    name: 'id',
    description: 'UUID de la categoría a actualizar',
    example: '7a0e7382-3e44-4ac2-b975-3d965b4e6ea4',
  })
  @ApiResponse({ status: 200, description: 'Categoría actualizada correctamente' })
  @ApiResponse({ status: 400, description: 'Datos inválidos o ID que no es un UUID' })
  @ApiResponse({ status: 401, description: 'No autenticado' })
  @ApiResponse({ status: 403, description: 'Solo usuarios con rol ADMIN pueden actualizar categorías' })
  @ApiResponse({ status: 404, description: 'Categoría no encontrada' })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Rol.ADMIN)
  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateCategoriaDto: UpdateCategoriaDto,
  ) {
    return this.categoriasService.update(id, updateCategoriaDto);
  }

  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Eliminar una categoría',
    description: 'Elimina una categoría por su ID. Exclusivo para el rol ADMIN.',
  })
  @ApiParam({
    name: 'id',
    description: 'UUID de la categoría a eliminar',
    example: '7a0e7382-3e44-4ac2-b975-3d965b4e6ea4',
  })
  @ApiResponse({ status: 200, description: 'Categoría eliminada correctamente' })
  @ApiResponse({ status: 400, description: 'El ID no es un UUID válido' })
  @ApiResponse({ status: 401, description: 'No autenticado' })
  @ApiResponse({ status: 403, description: 'Solo usuarios con rol ADMIN pueden eliminar categorías' })
  @ApiResponse({ status: 404, description: 'Categoría no encontrada' })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Rol.ADMIN)
  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.categoriasService.remove(id);
  }
}
