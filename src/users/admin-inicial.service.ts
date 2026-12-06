import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UsersService } from './users.service';

@Injectable()
export class AdminInicialService implements OnApplicationBootstrap {
  private readonly logger = new Logger(AdminInicialService.name);

  constructor(
    private readonly usersService: UsersService,
    private readonly configService: ConfigService,
  ) {}

  async onApplicationBootstrap() {
    const username = this.configService.get<string>('ADMIN_USERNAME')?.trim();
    const password = this.configService.get<string>('ADMIN_PASSWORD');

    // Sin las dos variables no se crea nada.
    if (!username || !password) {
      return;
    }
    if (password.length < 6) {
      this.logger.warn(
        'ADMIN_PASSWORD debe tener al menos 6 caracteres: no se creó el administrador inicial.',
      );
      return;
    }

    const resultado = await this.usersService.asegurarAdministrador(
      username,
      password,
    );
    if (resultado === 'creado') {
      this.logger.log(`Administrador inicial "${username}" creado.`);
    } else {
      this.logger.log(
        `El administrador inicial "${username}" ya existe: no se modificó.`,
      );
    }
  }
}
