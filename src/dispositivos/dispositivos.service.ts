import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, ILike } from 'typeorm';
import { Dispositivo } from './entities/dispositivo.entity';
import { CreateDispositivoDto } from './dto/create-dispositivo.dto';
import { UpdateDispositivoDto } from './dto/update-dispositivo.dto';
import { PaginationQueryDto } from './dto/pagination-query.dto';
import { Categoria } from '../categorias/entities/categoria.entity';
import { UsuarioAutenticado } from '../auth/usuario-autenticado.interface';
import { Rol } from '../users/rol.enum';

@Injectable()
export class DispositivosService {
  constructor(
    @InjectRepository(Dispositivo)
    private readonly dispositivoRepository: Repository<Dispositivo>,
    @InjectRepository(Categoria)
    private readonly categoriaRepository: Repository<Categoria>,
  ) {}

  // Convierte la violación de unicidad de PostgreSQL (23505) en un 409 comprensible.
  private traducirErrorDeGuardado(error: unknown): unknown {
    const e = error as { code?: string; detail?: string };
    if (e?.code === '23505') {
      const detalle = e.detail ?? '';
      if (detalle.includes('(serial)')) {
        return new ConflictException('Ya existe un dispositivo con ese serial');
      }
      if (detalle.includes('(nombre)')) {
        return new ConflictException('Ya existe un dispositivo con ese nombre');
      }
      return new ConflictException('Ya existe un dispositivo con esos datos');
    }
    return error;
  }

  async create(createDispositivoDto: CreateDispositivoDto, userId: string) {
    const { categoriaId, ...dispositivoData } = createDispositivoDto;

    const categoria = await this.categoriaRepository.findOne({
      where: { id: categoriaId },
    });

    if (!categoria) {
      throw new NotFoundException(`Categoría con ID ${categoriaId} no encontrada`);
    }

    const dispositivo = this.dispositivoRepository.create({
      ...dispositivoData,
      categoria,
      creadoPorId: userId,
    });

    try {
      return await this.dispositivoRepository.save(dispositivo);
    } catch (error) {
      throw this.traducirErrorDeGuardado(error);
    }
  }

  async findAll(paginationQueryDto: PaginationQueryDto) {
    const { page = 1, limit = 10, search, order = 'ASC' } = paginationQueryDto;
    const skip = (page - 1) * limit;

    const where = search
      ? [
          { nombre: ILike(`%${search}%`) },
          { tipo: ILike(`%${search}%`) },
        ]
      : undefined;

    const [data, total] = await this.dispositivoRepository.findAndCount({
      where,
      relations: { categoria: true },
      take: limit,
      skip: skip,
      order: {
        nombre: order,
      },
    });

    return {
      data,
      meta: {
        total,
        page,
        lastPage: Math.ceil(total / limit),
        limit,
      },
    };
  }

  async findOne(id: string) {
    const dispositivo = await this.dispositivoRepository.findOne({
      where: { id },
      relations: { categoria: true },
    });
    if (!dispositivo) {
      throw new NotFoundException(`Dispositivo con ID ${id} no encontrado`);
    }
    return dispositivo;
  }

  async update(
    id: string,
    updateDispositivoDto: UpdateDispositivoDto,
    usuario: UsuarioAutenticado,
  ) {
    const { categoriaId, ...dispositivoData } = updateDispositivoDto;
    const dispositivo = await this.findOne(id);

    // Regla de recursos propios: solo ADMIN edita dispositivos ajenos.
    if (
      usuario.rol !== Rol.ADMIN &&
      dispositivo.creadoPorId !== usuario.userId
    ) {
      throw new ForbiddenException(
        'Solo puedes modificar los dispositivos que tú registraste',
      );
    }

    if (categoriaId) {
      const categoria = await this.categoriaRepository.findOne({
        where: { id: categoriaId },
      });
      if (!categoria) {
        throw new NotFoundException(`Categoría con ID ${categoriaId} no encontrada`);
      }
      dispositivo.categoria = categoria;
    }

    this.dispositivoRepository.merge(dispositivo, dispositivoData);
    try {
      return await this.dispositivoRepository.save(dispositivo);
    } catch (error) {
      throw this.traducirErrorDeGuardado(error);
    }
  }

  async remove(id: string) {
    const dispositivo = await this.findOne(id);
    await this.dispositivoRepository.remove(dispositivo);
    return { message: `Dispositivo con ID ${id} eliminado exitosamente` };
  }
}
