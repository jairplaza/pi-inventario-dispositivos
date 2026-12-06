import { Injectable, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './user.entity';
import { Rol } from './rol.enum';
import { CreateUserDto } from './dto/create-user.dto';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async create(
    createUserDto: CreateUserDto,
  ): Promise<{ id: string; username: string; rol: Rol }> {
    try {
      const user = this.userRepository.create(createUserDto);
      const saved = await this.userRepository.save(user);
      return { id: saved.id, username: saved.username, rol: saved.rol };
    } catch (error: any) {
      if (error.code === '23505') {
        throw new ConflictException('El nombre de usuario ya existe');
      }
      throw error;
    }
  }

  async findOneByUsername(username: string): Promise<User | null> {
    return await this.userRepository.findOne({ where: { username } });
  }

  // Crea el administrador inicial si no existe; nunca modifica uno existente.
  async asegurarAdministrador(
    username: string,
    password: string,
  ): Promise<'creado' | 'existente'> {
    const existente = await this.findOneByUsername(username);
    if (existente) {
      return 'existente';
    }
    const admin = this.userRepository.create({
      username,
      password,
      rol: Rol.ADMIN,
    });
    await this.userRepository.save(admin);
    return 'creado';
  }
}

