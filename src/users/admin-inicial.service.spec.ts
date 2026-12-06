import { describe, it, expect, jest } from '@jest/globals';
import { ConfigService } from '@nestjs/config';
import { AdminInicialService } from './admin-inicial.service';
import { UsersService } from './users.service';

type Fn = (...args: any[]) => any;

function crearServicio(variables: Record<string, string | undefined>) {
  const asegurarAdministrador = jest.fn<Fn>().mockResolvedValue('creado');
  const usersService = { asegurarAdministrador } as unknown as UsersService;
  const config = {
    get: (clave: string) => variables[clave],
  } as unknown as ConfigService;
  return {
    servicio: new AdminInicialService(usersService, config),
    asegurarAdministrador,
  };
}

describe('AdminInicialService', () => {
  it('crea el administrador cuando hay usuario y contraseña', async () => {
    const { servicio, asegurarAdministrador } = crearServicio({
      ADMIN_USERNAME: 'admin',
      ADMIN_PASSWORD: 'Clave1234!',
    });

    await servicio.onApplicationBootstrap();

    expect(asegurarAdministrador).toHaveBeenCalledWith('admin', 'Clave1234!');
  });

  it('no hace nada si faltan las variables', async () => {
    const { servicio, asegurarAdministrador } = crearServicio({});

    await servicio.onApplicationBootstrap();

    expect(asegurarAdministrador).not.toHaveBeenCalled();
  });

  it('no crea el administrador si la contraseña es demasiado corta', async () => {
    const { servicio, asegurarAdministrador } = crearServicio({
      ADMIN_USERNAME: 'admin',
      ADMIN_PASSWORD: '123',
    });

    await servicio.onApplicationBootstrap();

    expect(asegurarAdministrador).not.toHaveBeenCalled();
  });
});
