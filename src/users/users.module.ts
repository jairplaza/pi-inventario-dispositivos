import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './user.entity';
import { UsersService } from './users.service';
import { AdminInicialService } from './admin-inicial.service';

@Module({
  imports: [TypeOrmModule.forFeature([User])],
  providers: [UsersService, AdminInicialService],
  exports: [UsersService], // Necesario para usarlo en el módulo de autenticación
})
export class UsersModule {}
