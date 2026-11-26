import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { DispositivosService } from './dispositivos.service';
import { Dispositivo } from './entities/dispositivo.entity';
import { Categoria } from '../categorias/entities/categoria.entity';
import { Rol } from '../users/rol.enum';

type Fn = (...args: any[]) => any;

const crearRepoMock = () => ({
  findOne: jest.fn<Fn>(),
  findAndCount: jest.fn<Fn>(),
  create: jest.fn<Fn>(),
  save: jest.fn<Fn>(),
  merge: jest.fn<Fn>(),
  remove: jest.fn<Fn>(),
});

describe('DispositivosService', () => {
  let service: DispositivosService;
  let dispositivoRepo: ReturnType<typeof crearRepoMock>;
  let categoriaRepo: ReturnType<typeof crearRepoMock>;

  const admin = { userId: 'admin-1', username: 'admin', rol: Rol.ADMIN };
  const soporte = { userId: 'soporte-1', username: 'soporte', rol: Rol.SOPORTE };

  const dto = {
    nombre: 'Laptop Dell',
    tipo: 'Laptop',
    serial: 'SN-001',
    disponible: true,
    categoriaId: 'cat-1',
  };

  beforeEach(async () => {
    dispositivoRepo = crearRepoMock();
    categoriaRepo = crearRepoMock();

    const module = await Test.createTestingModule({
      providers: [
        DispositivosService,
        { provide: getRepositoryToken(Dispositivo), useValue: dispositivoRepo },
        { provide: getRepositoryToken(Categoria), useValue: categoriaRepo },
      ],
    }).compile();

    service = module.get(DispositivosService);
  });

  describe('create', () => {
    it('registra el dispositivo con su categoría y el usuario que lo creó', async () => {
      const categoria = { id: 'cat-1', nombre: 'Laptops' };
      categoriaRepo.findOne.mockResolvedValue(categoria);
      dispositivoRepo.create.mockImplementation((d: any) => d);
      dispositivoRepo.save.mockImplementation(async (d: any) => ({
        id: 'disp-1',
        ...d,
      }));

      const resultado = await service.create(dto, 'soporte-1');

      expect(dispositivoRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({ categoria, creadoPorId: 'soporte-1' }),
      );
      expect(resultado).toEqual(
        expect.objectContaining({ id: 'disp-1', creadoPorId: 'soporte-1' }),
      );
    });

    it('lanza NotFoundException si la categoría no existe y no guarda nada', async () => {
      categoriaRepo.findOne.mockResolvedValue(null);

      await expect(service.create(dto, 'soporte-1')).rejects.toThrow(
        NotFoundException,
      );
      expect(dispositivoRepo.save).not.toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('calcula skip y los metadatos de paginación', async () => {
      dispositivoRepo.findAndCount.mockResolvedValue([[{ id: '1' }], 25]);

      const resultado = await service.findAll({ page: 3, limit: 10 });

      expect(dispositivoRepo.findAndCount).toHaveBeenCalledWith(
        expect.objectContaining({ take: 10, skip: 20 }),
      );
      expect(resultado.meta).toEqual({
        total: 25,
        page: 3,
        lastPage: 3,
        limit: 10,
      });
    });

    it('filtra por nombre o tipo cuando se envía search', async () => {
      dispositivoRepo.findAndCount.mockResolvedValue([[], 0]);

      await service.findAll({ search: 'laptop' });

      const opciones = dispositivoRepo.findAndCount.mock.calls[0][0] as any;
      expect(Array.isArray(opciones.where)).toBe(true);
      expect(opciones.where).toHaveLength(2);
    });

    it('no aplica filtro cuando no hay search', async () => {
      dispositivoRepo.findAndCount.mockResolvedValue([[], 0]);

      await service.findAll({});

      const opciones = dispositivoRepo.findAndCount.mock.calls[0][0] as any;
      expect(opciones.where).toBeUndefined();
    });
  });

  describe('findOne', () => {
    it('lanza NotFoundException si el dispositivo no existe', async () => {
      dispositivoRepo.findOne.mockResolvedValue(null);

      await expect(service.findOne('no-existe')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('update (regla de recursos propios)', () => {
    it('SOPORTE no puede modificar un dispositivo registrado por otro usuario', async () => {
      dispositivoRepo.findOne.mockResolvedValue({
        id: 'd1',
        creadoPorId: 'otro-usuario',
      });

      await expect(
        service.update('d1', { disponible: false }, soporte),
      ).rejects.toThrow(ForbiddenException);
      expect(dispositivoRepo.save).not.toHaveBeenCalled();
    });

    it('SOPORTE puede modificar un dispositivo que registró él mismo', async () => {
      const existente = { id: 'd1', creadoPorId: 'soporte-1', disponible: true };
      dispositivoRepo.findOne.mockResolvedValue(existente);
      dispositivoRepo.save.mockImplementation(async (d: any) => d);

      await service.update('d1', { disponible: false }, soporte);

      expect(dispositivoRepo.merge).toHaveBeenCalledWith(existente, {
        disponible: false,
      });
      expect(dispositivoRepo.save).toHaveBeenCalled();
    });

    it('ADMIN puede modificar el dispositivo de cualquier usuario', async () => {
      const existente = { id: 'd1', creadoPorId: 'otro-usuario' };
      dispositivoRepo.findOne.mockResolvedValue(existente);
      dispositivoRepo.save.mockImplementation(async (d: any) => d);

      await service.update('d1', { disponible: false }, admin);

      expect(dispositivoRepo.save).toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('elimina el dispositivo y devuelve un mensaje de confirmación', async () => {
      const existente = { id: 'd1' };
      dispositivoRepo.findOne.mockResolvedValue(existente);
      dispositivoRepo.remove.mockResolvedValue(existente);

      const resultado = await service.remove('d1');

      expect(dispositivoRepo.remove).toHaveBeenCalledWith(existente);
      expect(resultado.message).toContain('d1');
    });
  });
});
