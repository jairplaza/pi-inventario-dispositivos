import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import { Test } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';
import { Rol } from '../users/rol.enum';

type Fn = (...args: any[]) => any;

describe('AuthService', () => {
  let service: AuthService;
  let usersService: { findOneByUsername: ReturnType<typeof jest.fn<Fn>> };
  let jwtService: { sign: ReturnType<typeof jest.fn<Fn>> };

  beforeEach(async () => {
    usersService = { findOneByUsername: jest.fn<Fn>() };
    jwtService = { sign: jest.fn<Fn>() };

    const module = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: usersService },
        { provide: JwtService, useValue: jwtService },
      ],
    }).compile();

    service = module.get(AuthService);
  });

  describe('validateUser', () => {
    it('devuelve el usuario sin la contraseña cuando las credenciales son correctas', async () => {
      const hash = await bcrypt.hash('Test1234!', 4);
      usersService.findOneByUsername.mockResolvedValue({
        id: 'u1',
        username: 'ana',
        password: hash,
        rol: Rol.SOPORTE,
      });

      const resultado = await service.validateUser('ana', 'Test1234!');

      expect(resultado).toEqual({
        id: 'u1',
        username: 'ana',
        rol: Rol.SOPORTE,
      });
      expect(resultado).not.toHaveProperty('password');
    });

    it('devuelve null cuando la contraseña es incorrecta', async () => {
      const hash = await bcrypt.hash('Test1234!', 4);
      usersService.findOneByUsername.mockResolvedValue({
        id: 'u1',
        username: 'ana',
        password: hash,
        rol: Rol.SOPORTE,
      });

      const resultado = await service.validateUser('ana', 'otra-clave');

      expect(resultado).toBeNull();
    });

    it('devuelve null cuando el usuario no existe', async () => {
      usersService.findOneByUsername.mockResolvedValue(null);

      const resultado = await service.validateUser('nadie', 'Test1234!');

      expect(resultado).toBeNull();
    });
  });

  describe('login', () => {
    it('firma el token con el id, el username y el rol del usuario', async () => {
      jwtService.sign.mockReturnValue('token-de-prueba');

      const resultado = await service.login({
        id: 'u1',
        username: 'ana',
        rol: Rol.ADMIN,
      });

      expect(jwtService.sign).toHaveBeenCalledWith({
        username: 'ana',
        sub: 'u1',
        rol: Rol.ADMIN,
      });
      expect(resultado).toEqual({ access_token: 'token-de-prueba' });
    });
  });
});
