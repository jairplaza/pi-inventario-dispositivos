import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException } from '@nestjs/common';
import { CategoriasService } from './categorias.service';
import { Categoria } from './entities/categoria.entity';

type Fn = (...args: any[]) => any;

const crearRepoMock = () => ({
  find: jest.fn<Fn>(),
  findOne: jest.fn<Fn>(),
  create: jest.fn<Fn>(),
  save: jest.fn<Fn>(),
  merge: jest.fn<Fn>(),
  remove: jest.fn<Fn>(),
});

describe('CategoriasService', () => {
  let service: CategoriasService;
  let repo: ReturnType<typeof crearRepoMock>;

  beforeEach(async () => {
    repo = crearRepoMock();

    const module = await Test.createTestingModule({
      providers: [
        CategoriasService,
        { provide: getRepositoryToken(Categoria), useValue: repo },
      ],
    }).compile();

    service = module.get(CategoriasService);
  });

  describe('findAll', () => {
    it('devuelve la lista de categorías', async () => {
      const lista = [{ id: 'c1', nombre: 'Laptops' }];
      repo.find.mockResolvedValue(lista);

      const resultado = await service.findAll();

      expect(resultado).toEqual(lista);
    });
  });

  describe('create', () => {
    it('guarda la nueva categoría', async () => {
      repo.create.mockImplementation((d: any) => d);
      repo.save.mockImplementation(async (d: any) => ({ id: 'c1', ...d }));

      const resultado = await service.create({ nombre: 'Monitores' });

      expect(repo.save).toHaveBeenCalled();
      expect(resultado).toEqual(
        expect.objectContaining({ id: 'c1', nombre: 'Monitores' }),
      );
    });
  });

  describe('findOne', () => {
    it('lanza NotFoundException si la categoría no existe', async () => {
      repo.findOne.mockResolvedValue(null);

      await expect(service.findOne('no-existe')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('update', () => {
    it('modifica y guarda una categoría existente', async () => {
      const existente = { id: 'c1', nombre: 'Laptops' };
      repo.findOne.mockResolvedValue(existente);
      repo.save.mockImplementation(async (d: any) => d);

      await service.update('c1', { nombre: 'Portátiles' });

      expect(repo.merge).toHaveBeenCalledWith(existente, {
        nombre: 'Portátiles',
      });
      expect(repo.save).toHaveBeenCalled();
    });

    it('lanza NotFoundException si no existe y no guarda nada', async () => {
      repo.findOne.mockResolvedValue(null);

      await expect(
        service.update('no-existe', { nombre: 'X' }),
      ).rejects.toThrow(NotFoundException);
      expect(repo.save).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('elimina la categoría y devuelve un mensaje de confirmación', async () => {
      const existente = { id: 'c1' };
      repo.findOne.mockResolvedValue(existente);
      repo.remove.mockResolvedValue(existente);

      const resultado = await service.remove('c1');

      expect(repo.remove).toHaveBeenCalledWith(existente);
      expect(resultado.message).toContain('c1');
    });

    it('lanza NotFoundException si no existe y no elimina nada', async () => {
      repo.findOne.mockResolvedValue(null);

      await expect(service.remove('no-existe')).rejects.toThrow(
        NotFoundException,
      );
      expect(repo.remove).not.toHaveBeenCalled();
    });
  });
});
