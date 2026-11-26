import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RolesGuard } from './roles.guard';
import { Rol } from '../users/rol.enum';

type Fn = (...args: any[]) => any;

const crearContexto = (user?: unknown) =>
  ({
    getHandler: () => ({}),
    getClass: () => ({}),
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  }) as unknown as ExecutionContext;

describe('RolesGuard', () => {
  let guard: RolesGuard;
  let getAllAndOverride: ReturnType<typeof jest.fn<Fn>>;

  beforeEach(() => {
    getAllAndOverride = jest.fn<Fn>();
    guard = new RolesGuard({ getAllAndOverride } as unknown as Reflector);
  });

  it('permite el acceso cuando el endpoint no declara roles', () => {
    getAllAndOverride.mockReturnValue(undefined);

    expect(guard.canActivate(crearContexto({ rol: Rol.SOPORTE }))).toBe(true);
  });

  it('permite el acceso cuando el rol del usuario está autorizado', () => {
    getAllAndOverride.mockReturnValue([Rol.ADMIN]);

    expect(guard.canActivate(crearContexto({ rol: Rol.ADMIN }))).toBe(true);
  });

  it('lanza ForbiddenException cuando el rol del usuario no está autorizado', () => {
    getAllAndOverride.mockReturnValue([Rol.ADMIN]);

    expect(() =>
      guard.canActivate(crearContexto({ rol: Rol.SOPORTE })),
    ).toThrow(ForbiddenException);
  });

  it('lanza ForbiddenException cuando no hay usuario en la petición', () => {
    getAllAndOverride.mockReturnValue([Rol.ADMIN]);

    expect(() => guard.canActivate(crearContexto(undefined))).toThrow(
      ForbiddenException,
    );
  });
});
