import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseGuards,
  Req,
  ParseUUIDPipe,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { UsuarioAutenticado } from '../auth/usuario-autenticado.interface';
import { Rol } from '../users/rol.enum';
import { DispositivosService } from './dispositivos.service';
import { CreateDispositivoDto } from './dto/create-dispositivo.dto';
import { UpdateDispositivoDto } from './dto/update-dispositivo.dto';
import { PaginationQueryDto } from './dto/pagination-query.dto';

@ApiTags('Dispositivos')
@Controller('dispositivos')
export class DispositivosController {
  constructor(private readonly dispositivosService: DispositivosService) {}

  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Registrar un nuevo dispositivo',
    description:
      'Crea un dispositivo asignado a una categoría. Requiere rol ADMIN o SOPORTE. Queda registrado quién lo creó.',
  })
  @ApiResponse({
    status: 201,
    description: 'Dispositivo creado correctamente',
    schema: {
      example: {
        id: '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d',
        nombre: 'Laptop Dell Latitude 5430',
        tipo: 'Laptop',
        serial: 'SN-DELL-5430-001',
        disponible: true,
        categoria: {
          id: '7a0e7382-3e44-4ac2-b975-3d965b4e6ea4',
          nombre: 'Laptops',
          descripcion: 'Equipos portátiles',
        },
        creadoPorId: '3f5a9c10-1234-4abc-9def-001122334455',
        createdAt: '2026-11-25T19:30:00.000Z',
        updatedAt: '2026-11-25T19:30:00.000Z',
      },
    },
  })
  @ApiResponse({ status: 400, description: 'Datos de entrada inválidos' })
  @ApiResponse({ status: 401, description: 'No autenticado (token JWT ausente o inválido)' })
  @ApiResponse({ status: 403, description: 'Acceso denegado por rol' })
  @ApiResponse({ status: 404, description: 'La categoría indicada no existe' })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Rol.ADMIN, Rol.SOPORTE)
  @Post()
  create(
    @Body() createDispositivoDto: CreateDispositivoDto,
    @Req() req: { user: UsuarioAutenticado },
  ) {
    return this.dispositivosService.create(
      createDispositivoDto,
      req.user.userId,
    );
  }

  @ApiOperation({
    summary: 'Listar dispositivos con paginación, búsqueda y orden',
    description:
      'Devuelve el listado paginado de dispositivos según los parámetros de consulta. Es público.',
  })
  @ApiQuery({ name: 'page', required: false, type: Number, example: 1 })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 10 })
  @ApiQuery({ name: 'search', required: false, type: String, example: 'Laptop' })
  @ApiQuery({ name: 'order', required: false, enum: ['ASC', 'DESC'], example: 'ASC' })
  @ApiResponse({
    status: 200,
    description: 'Listado paginado de dispositivos',
    schema: {
      example: {
        data: [
          {
            id: '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d',
            nombre: 'Laptop Dell Latitude 5430',
            tipo: 'Laptop',
            serial: 'SN-DELL-5430-001',
            disponible: true,
            categoria: {
              id: '7a0e7382-3e44-4ac2-b975-3d965b4e6ea4',
              nombre: 'Laptops',
              descripcion: 'Equipos portátiles',
            },
            creadoPorId: null,
            createdAt: '2026-11-25T19:30:00.000Z',
            updatedAt: '2026-11-25T19:30:00.000Z',
          },
        ],
        meta: { total: 1, page: 1, lastPage: 1, limit: 10 },
      },
    },
  })
  @ApiResponse({ status: 400, description: 'Parámetros de consulta inválidos' })
  @Get()
  findAll(@Query() paginationQueryDto: PaginationQueryDto) {
    return this.dispositivosService.findAll(paginationQueryDto);
  }

  @ApiOperation({
    summary: 'Obtener un dispositivo por ID',
    description: 'Busca y devuelve el detalle de un dispositivo mediante su UUID. Es público.',
  })
  @ApiParam({
    name: 'id',
    description: 'UUID del dispositivo',
    example: '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d',
  })
  @ApiResponse({ status: 200, description: 'Dispositivo encontrado' })
  @ApiResponse({ status: 400, description: 'El ID no es un UUID válido' })
  @ApiResponse({ status: 404, description: 'Dispositivo no encontrado' })
  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.dispositivosService.findOne(id);
  }

  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Actualizar un dispositivo',
    description:
      'Actualiza parcial o totalmente un dispositivo. ADMIN puede modificar cualquiera; SOPORTE solo los dispositivos que registró él mismo.',
  })
  @ApiParam({
    name: 'id',
    description: 'UUID del dispositivo a actualizar',
    example: '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d',
  })
  @ApiResponse({ status: 200, description: 'Dispositivo actualizado correctamente' })
  @ApiResponse({ status: 400, description: 'Datos inválidos o ID que no es un UUID' })
  @ApiResponse({ status: 401, description: 'No autenticado' })
  @ApiResponse({ status: 403, description: 'Rol no permitido, o el dispositivo fue registrado por otro usuario' })
  @ApiResponse({ status: 404, description: 'Dispositivo o categoría no encontrados' })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Rol.ADMIN, Rol.SOPORTE)
  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateDispositivoDto: UpdateDispositivoDto,
    @Req() req: { user: UsuarioAutenticado },
  ) {
    return this.dispositivosService.update(id, updateDispositivoDto, req.user);
  }

  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Eliminar un dispositivo',
    description: 'Elimina un dispositivo por su ID. Exclusivo para el rol ADMIN.',
  })
  @ApiParam({
    name: 'id',
    description: 'UUID del dispositivo a eliminar',
    example: '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d',
  })
  @ApiResponse({ status: 200, description: 'Dispositivo eliminado correctamente' })
  @ApiResponse({ status: 400, description: 'El ID no es un UUID válido' })
  @ApiResponse({ status: 401, description: 'No autenticado' })
  @ApiResponse({ status: 403, description: 'Solo usuarios con rol ADMIN pueden eliminar' })
  @ApiResponse({ status: 404, description: 'Dispositivo no encontrado' })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Rol.ADMIN)
  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.dispositivosService.remove(id);
  }
}
