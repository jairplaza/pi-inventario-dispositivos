# API REST para Control de Inventario de Dispositivos (NestJS)

Backend desarrollado con **NestJS**, **TypeORM** y **PostgreSQL** para la gestión de un inventario de activos tecnológicos. Incluye relación Categorías–Dispositivos, autenticación con JWT, autorización por roles, documentación Swagger y pruebas automatizadas.

---

## Requisitos previos

* Node.js
* PostgreSQL instalado y en ejecución
* Git

---

## Instalación y ejecución

1. **Clonar el repositorio:**

```bash
git clone https://github.com/jairplaza/pi-inventario-dispositivos.git
cd pi-inventario-dispositivos
```

2. **Instalar dependencias:**

```bash
npm install
```

3. **Crear una base de datos vacía** en PostgreSQL:

```sql
CREATE DATABASE inventario_dispositivos_db;
```

4. **Configurar las variables de entorno:** copiar `.env.example` a `.env` y ajustar los valores a tu PostgreSQL local.

5. **Compilar y ejecutar las migraciones** (crean todas las tablas):

```bash
npm run build
npm run migration:run
```

6. **Iniciar la aplicación:**

```bash
npm run start:dev
```

La API queda disponible en `http://localhost:3000`.

> En Windows PowerShell, si `npm` está bloqueado por la política de ejecución de scripts, usa `npm.cmd` en su lugar.

---

## Variables de entorno (`.env`)

```env
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=tu_contraseña
DB_NAME=inventario_dispositivos_db
JWT_SECRET=un_secreto_largo_y_aleatorio
```

---

## Documentación Swagger (OpenAPI)

Con la aplicación en ejecución, abrir en el navegador:

**http://localhost:3000/api/docs**

Para probar los endpoints protegidos:

1. Registrar un usuario con `POST /auth/register` e iniciar sesión con `POST /auth/login`.
2. Copiar el valor de `access_token` de la respuesta.
3. Pulsar el botón **Authorize**, pegar el token (sin la palabra `Bearer`) y confirmar.

> Si el navegador ofrece traducir la página, desactivar la traducción: altera los nombres de los campos.

---

## Roles y autorización

Existen dos roles: **ADMIN** y **SOPORTE**. El registro público siempre crea usuarios con rol `SOPORTE`; el rol no puede elegirse desde el cuerpo de la petición.

| Operación | Público | SOPORTE | ADMIN |
| :--- | :---: | :---: | :---: |
| Consultar dispositivos y categorías (`GET`) | Sí | Sí | Sí |
| Registrar un dispositivo (`POST /dispositivos`) | No | Sí | Sí |
| Modificar un dispositivo (`PATCH /dispositivos/:id`) | No | Solo los que registró | Cualquiera |
| Eliminar un dispositivo (`DELETE /dispositivos/:id`) | No | No | Sí |
| Crear, modificar o eliminar categorías | No | No | Sí |

**Crear el primer administrador:** no existe ningún endpoint para elevar el rol. Registrar el usuario y promoverlo directamente en la base de datos:

```sql
UPDATE users SET rol = 'admin' WHERE username = 'tu_usuario';
```

El rol viaja dentro del token JWT, por lo que el usuario debe volver a iniciar sesión para que el cambio surta efecto.

---

## Endpoints

| Método | Ruta | Acceso | Descripción |
| :--- | :--- | :--- | :--- |
| **POST** | `/auth/register` | Público | Registra un usuario (rol `SOPORTE`) |
| **POST** | `/auth/login` | Público | Inicia sesión y devuelve el token JWT |
| **POST** | `/dispositivos` | ADMIN, SOPORTE | Crea un dispositivo (requiere `categoriaId`) |
| **GET** | `/dispositivos` | Público | Lista con paginación, búsqueda y orden |
| **GET** | `/dispositivos/:id` | Público | Consulta un dispositivo por su ID (UUID) |
| **PATCH** | `/dispositivos/:id` | ADMIN, SOPORTE (solo los propios) | Actualiza parcialmente un dispositivo |
| **DELETE** | `/dispositivos/:id` | ADMIN | Elimina un dispositivo |
| **POST** | `/categorias` | ADMIN | Crea una categoría |
| **GET** | `/categorias` | Público | Lista las categorías |
| **GET** | `/categorias/:id` | Público | Consulta una categoría por su ID |
| **PATCH** | `/categorias/:id` | ADMIN | Actualiza una categoría |
| **DELETE** | `/categorias/:id` | ADMIN | Elimina una categoría |

### Parámetros de `GET /dispositivos`

| Parámetro | Descripción | Por defecto |
| :--- | :--- | :--- |
| `page` | Página (entero, mínimo 1) | 1 |
| `limit` | Registros por página (entero, mínimo 1) | 10 |
| `search` | Filtra por nombre o tipo, sin distinguir mayúsculas | — |
| `order` | `ASC` o `DESC`, por nombre | `ASC` |

La respuesta tiene la forma `{ "data": [...], "meta": { "total", "page", "lastPage", "limit" } }`.

---

## Formato de errores

Todos los errores salen con la misma estructura, generada por un filtro global:

```json
{
  "statusCode": 403,
  "timestamp": "2026-11-25T19:30:00.000Z",
  "path": "/dispositivos/9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
  "method": "DELETE",
  "error": "Forbidden",
  "message": "No tienes permisos para realizar esta acción"
}
```

* **400:** datos o parámetros inválidos, o ID que no es un UUID.
* **401:** falta el token o no es válido, o credenciales incorrectas.
* **403:** el rol no tiene permiso, o el recurso pertenece a otro usuario.
* **404:** recurso no encontrado.
* **409:** conflicto, por ejemplo un nombre de usuario ya registrado.
* **500:** error no controlado. El detalle se registra en el servidor y el cliente recibe un mensaje genérico.

---

## Migraciones

| Script | Función |
| :--- | :--- |
| `npm run migration:generate -- src/migrations/Nombre` | Genera una migración comparando entidades y base de datos |
| `npm run migration:run` | Ejecuta las migraciones pendientes |
| `npm run migration:revert` | Revierte la última migración |

`synchronize` está desactivado: el esquema se gestiona solo con migraciones.

---

## Pruebas

### Pruebas unitarias

Verifican los servicios y el guard de roles con repositorios simulados (mocks). No requieren base de datos.

```bash
npm run test
```

### Pruebas E2E

Arrancan la aplicación completa y hacen peticiones HTTP reales. Usan **siempre** la base `inventario_test`, nunca la de desarrollo: si la conexión apunta a otra base, la prueba se detiene.

1. Crear una base vacía llamada `inventario_test`.
2. Aplicar las migraciones sobre ella. En PowerShell:

```powershell
$env:DB_NAME="inventario_test"
npm run build
npm run migration:run
Remove-Item Env:DB_NAME
```

3. Ejecutar las pruebas:

```bash
npm run test:e2e
```

Cada ejecución crea sus propios datos con un sufijo único y los elimina al terminar.

---

## Historial de cambios

### Etapa 3 — Autorización, calidad y documentación

* Roles `ADMIN` y `SOPORTE`, con decorador `@Roles` y `RolesGuard`.
* Regla de recursos propios: `SOPORTE` solo modifica los dispositivos que registró.
* Filtro global de excepciones con formato de error uniforme.
* Documentación Swagger en `/api/docs`, con autenticación Bearer.
* Pruebas unitarias (Jest) y pruebas E2E (supertest).
* Migración `AddRolesAndOwner`: columna `users.rol` y columna `dispositivos.creado_por`.

**Cambios al contrato respecto a la Etapa 2:**

* `POST`, `PATCH` y `DELETE` de `/categorias` ahora requieren rol `ADMIN` (antes eran públicos).
* `DELETE /dispositivos/:id` ahora requiere rol `ADMIN`.
* `PATCH /dispositivos/:id` para `SOPORTE` solo procede sobre sus propios dispositivos.
* El token JWT incluye el rol, y la respuesta de `POST /auth/register` incluye `rol`.
* Las respuestas de dispositivos incluyen `creadoPorId`.
* Un ID que no es UUID responde 400 (antes respondía 500).

### Etapa 2 — Modelo relacional y autenticación

* Entidad `Categoria` relacionada con `Dispositivo` (`ON DELETE RESTRICT`).
* Registro y login con contraseñas cifradas (bcrypt) y JWT.
* Paginación, búsqueda y orden en `GET /dispositivos`.
* Migraciones versionadas y `synchronize` desactivado.

### Etapa 1 — CRUD de dispositivos

* API REST de dispositivos con validación de DTOs, errores 400 y 404 y persistencia en PostgreSQL.
