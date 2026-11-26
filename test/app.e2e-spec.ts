import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import { Test } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module';
import { AllExceptionsFilter } from '../src/common/filters/http-exception.filter';

const PASSWORD = 'Test1234!';
const ID_INEXISTENTE = '00000000-0000-4000-8000-000000000000';
const CATEGORIA_INEXISTENTE = '123e4567-e89b-12d3-a456-426614174000';

describe('API de inventario (E2E)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;
  let baseSegura = false;

  // Sufijo único por ejecución: evita choques de datos y permite limpiar.
  const sufijo = Date.now().toString(36);
  const nombreUsuario = (etiqueta: string) => `e2e-${sufijo}-${etiqueta}`;

  let adminId = '';
  let adminToken = '';
  let soporteId = '';
  let soporteToken = '';
  let categoriaId = '';

  const http = () => request(app.getHttpServer());
  const bearer = (token: string) => `Bearer ${token}`;

  const registrar = (username: string) =>
    http().post('/auth/register').send({ username, password: PASSWORD });

  const iniciarSesion = (username: string, password = PASSWORD) =>
    http().post('/auth/login').send({ username, password });

  const crearDispositivo = (token: string, etiqueta: string) =>
    http()
      .post('/dispositivos')
      .set('Authorization', bearer(token))
      .send({
        nombre: `E2E-${sufijo}-${etiqueta}`,
        tipo: 'Laptop',
        serial: `E2E-${sufijo}-${etiqueta}`,
        disponible: true,
        categoriaId,
      });

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    // Misma configuración global que main.ts (sin Swagger).
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    app.useGlobalFilters(new AllExceptionsFilter());
    await app.init();

    // Protección: nunca se escribe en una base distinta de la de pruebas.
    dataSource = app.get(DataSource);
    if (dataSource.options.database !== 'inventario_test') {
      throw new Error(
        `Las pruebas E2E solo pueden correr contra "inventario_test" (base actual: ${String(dataSource.options.database)})`,
      );
    }
    baseSegura = true;

    // Un usuario ADMIN (el registro siempre crea SOPORTE, así que se promueve) y uno SOPORTE.
    const admin = await registrar(nombreUsuario('admin'));
    adminId = admin.body.id;
    await dataSource.query(`UPDATE users SET rol = 'admin' WHERE id = $1`, [
      adminId,
    ]);
    const soporte = await registrar(nombreUsuario('soporte'));
    soporteId = soporte.body.id;

    // El login se hace después de promover, para que el token lleve el rol correcto.
    adminToken = (await iniciarSesion(nombreUsuario('admin'))).body
      .access_token;
    soporteToken = (await iniciarSesion(nombreUsuario('soporte'))).body
      .access_token;

    const categoria = await http()
      .post('/categorias')
      .set('Authorization', bearer(adminToken))
      .send({
        nombre: `E2E-${sufijo}-Cat`,
        descripcion: 'Categoría de pruebas E2E',
      });
    categoriaId = categoria.body.id;
  }, 60000);

  afterAll(async () => {
    if (baseSegura) {
      // Orden: primero lo que depende de otras tablas.
      await dataSource.query(`DELETE FROM dispositivos WHERE serial LIKE $1`, [
        `E2E-${sufijo}-%`,
      ]);
      await dataSource.query(`DELETE FROM categorias WHERE nombre LIKE $1`, [
        `E2E-${sufijo}-%`,
      ]);
      await dataSource.query(`DELETE FROM users WHERE username LIKE $1`, [
        `e2e-${sufijo}-%`,
      ]);
    }
    if (app) {
      await app.close();
    }
  }, 30000);

  describe('Validación y formato de errores', () => {
    it('rechaza un registro con un campo no permitido (rol) con 400', async () => {
      const res = await http()
        .post('/auth/register')
        .send({
          username: nombreUsuario('intruso'),
          password: PASSWORD,
          rol: 'admin',
        });

      expect(res.status).toBe(400);
      expect(res.body).toEqual(
        expect.objectContaining({
          statusCode: 400,
          error: 'Bad Request',
          path: '/auth/register',
          method: 'POST',
        }),
      );
      expect(typeof res.body.timestamp).toBe('string');
      expect(res.body.message).toEqual(
        expect.arrayContaining([expect.stringContaining('rol')]),
      );
    });

    it('rechaza parámetros de consulta inválidos con 400', async () => {
      const res = await http().get(
        '/dispositivos?page=0&limit=abc&order=RANDOM',
      );

      expect(res.status).toBe(400);
      expect(Array.isArray(res.body.message)).toBe(true);
      expect(res.body.message.length).toBeGreaterThanOrEqual(3);
    });

    it('rechaza un ID que no es UUID con 400', async () => {
      const res = await http().get('/dispositivos/123');

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('Bad Request');
    });

    it('rechaza un cuerpo inválido al crear un dispositivo con 400', async () => {
      const res = await http()
        .post('/dispositivos')
        .set('Authorization', bearer(adminToken))
        .send({ nombre: 'a' });

      expect(res.status).toBe(400);
      expect(Array.isArray(res.body.message)).toBe(true);
    });
  });

  describe('Registro e inicio de sesión', () => {
    it('registra un usuario con rol soporte y sin exponer la contraseña', async () => {
      const res = await registrar(nombreUsuario('nuevo'));

      expect(res.status).toBe(201);
      expect(res.body.rol).toBe('soporte');
      expect(res.body).not.toHaveProperty('password');
    });

    it('rechaza un nombre de usuario duplicado con 409', async () => {
      const res = await registrar(nombreUsuario('soporte'));

      expect(res.status).toBe(409);
    });

    it('inicia sesión y devuelve un token JWT', async () => {
      const res = await iniciarSesion(nombreUsuario('soporte'));

      expect(res.status).toBe(201);
      expect(typeof res.body.access_token).toBe('string');
      expect(res.body.access_token.split('.')).toHaveLength(3);
    });

    it('rechaza una contraseña incorrecta con 401', async () => {
      const res = await iniciarSesion(nombreUsuario('soporte'), 'incorrecta1');

      expect(res.status).toBe(401);
      expect(res.body.message).toBe('Credenciales inválidas');
    });

    it('rechaza un usuario inexistente con 401', async () => {
      const res = await iniciarSesion(nombreUsuario('fantasma'));

      expect(res.status).toBe(401);
    });
  });

  describe('Rutas protegidas sin token', () => {
    it('POST /dispositivos sin token responde 401', async () => {
      const res = await http().post('/dispositivos').send({});

      expect(res.status).toBe(401);
      expect(res.body.error).toBe('Unauthorized');
    });

    it('POST /dispositivos con un token inválido responde 401', async () => {
      const res = await http()
        .post('/dispositivos')
        .set('Authorization', bearer('token.invalido.abc'))
        .send({});

      expect(res.status).toBe(401);
    });

    it('DELETE /dispositivos/:id sin token responde 401', async () => {
      const res = await http().delete(`/dispositivos/${ID_INEXISTENTE}`);

      expect(res.status).toBe(401);
    });
  });

  describe('Autorización por rol', () => {
    let dispositivoSoporteId = '';
    let dispositivoAdminId = '';

    beforeAll(async () => {
      dispositivoSoporteId = (await crearDispositivo(soporteToken, 'S1')).body
        .id;
      dispositivoAdminId = (await crearDispositivo(adminToken, 'A1')).body.id;
    }, 30000);

    it('SOPORTE puede registrar un dispositivo y queda como su creador', async () => {
      const res = await crearDispositivo(soporteToken, 'S0');

      expect(res.status).toBe(201);
      expect(res.body.creadoPorId).toBe(soporteId);
    });

    it('SOPORTE puede modificar el dispositivo que registró', async () => {
      const res = await http()
        .patch(`/dispositivos/${dispositivoSoporteId}`)
        .set('Authorization', bearer(soporteToken))
        .send({ disponible: false });

      expect(res.status).toBe(200);
      expect(res.body.disponible).toBe(false);
    });

    it('SOPORTE no puede modificar el dispositivo de otro usuario (403)', async () => {
      const res = await http()
        .patch(`/dispositivos/${dispositivoAdminId}`)
        .set('Authorization', bearer(soporteToken))
        .send({ disponible: false });

      expect(res.status).toBe(403);
      expect(res.body.message).toBe(
        'Solo puedes modificar los dispositivos que tú registraste',
      );
    });

    it('SOPORTE no puede eliminar dispositivos (403)', async () => {
      const res = await http()
        .delete(`/dispositivos/${dispositivoSoporteId}`)
        .set('Authorization', bearer(soporteToken));

      expect(res.status).toBe(403);
    });

    it('SOPORTE no puede crear categorías (403)', async () => {
      const res = await http()
        .post('/categorias')
        .set('Authorization', bearer(soporteToken))
        .send({ nombre: `E2E-${sufijo}-NoPermitida` });

      expect(res.status).toBe(403);
    });

    it('ADMIN puede crear categorías (201)', async () => {
      const res = await http()
        .post('/categorias')
        .set('Authorization', bearer(adminToken))
        .send({ nombre: `E2E-${sufijo}-Cat2` });

      expect(res.status).toBe(201);
    });

    it('ADMIN puede modificar el dispositivo de otro usuario (200)', async () => {
      const res = await http()
        .patch(`/dispositivos/${dispositivoSoporteId}`)
        .set('Authorization', bearer(adminToken))
        .send({ disponible: true });

      expect(res.status).toBe(200);
      expect(res.body.disponible).toBe(true);
    });

    it('ADMIN puede eliminar dispositivos (200)', async () => {
      const res = await http()
        .delete(`/dispositivos/${dispositivoSoporteId}`)
        .set('Authorization', bearer(adminToken));

      expect(res.status).toBe(200);
    });
  });

  describe('CRUD de dispositivos (flujo crítico)', () => {
    let dispositivoId = '';

    it('crea un dispositivo con su categoría y su creador', async () => {
      const res = await crearDispositivo(adminToken, 'CRUD');

      expect(res.status).toBe(201);
      expect(res.body.categoria.id).toBe(categoriaId);
      expect(res.body.creadoPorId).toBe(adminId);
      dispositivoId = res.body.id;
    });

    it('rechaza una categoría inexistente con 404', async () => {
      const res = await http()
        .post('/dispositivos')
        .set('Authorization', bearer(adminToken))
        .send({
          nombre: `E2E-${sufijo}-SinCat`,
          tipo: 'Laptop',
          serial: `E2E-${sufijo}-SinCat`,
          categoriaId: CATEGORIA_INEXISTENTE,
        });

      expect(res.status).toBe(404);
    });

    it('consulta el dispositivo por ID', async () => {
      const res = await http().get(`/dispositivos/${dispositivoId}`);

      expect(res.status).toBe(200);
      expect(res.body.id).toBe(dispositivoId);
    });

    it('lo encuentra en el listado con búsqueda y devuelve los metadatos', async () => {
      const res = await http()
        .get('/dispositivos')
        .query({ search: `E2E-${sufijo}-CRUD` });

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.meta).toEqual({
        total: 1,
        page: 1,
        lastPage: 1,
        limit: 10,
      });
    });

    it('actualiza el dispositivo', async () => {
      const res = await http()
        .patch(`/dispositivos/${dispositivoId}`)
        .set('Authorization', bearer(adminToken))
        .send({ disponible: false });

      expect(res.status).toBe(200);
      expect(res.body.disponible).toBe(false);
    });

    it('elimina el dispositivo', async () => {
      const res = await http()
        .delete(`/dispositivos/${dispositivoId}`)
        .set('Authorization', bearer(adminToken));

      expect(res.status).toBe(200);
      expect(res.body.message).toContain(dispositivoId);
    });

    it('responde 404 al consultar un dispositivo eliminado', async () => {
      const res = await http().get(`/dispositivos/${dispositivoId}`);

      expect(res.status).toBe(404);
      expect(res.body.error).toBe('Not Found');
    });
  });
});
