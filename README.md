# Inventario de dispositivos: API REST (NestJS) y cliente web (React)

Sistema para gestionar un inventario de activos tecnológicos. Incluye una API REST con **NestJS**, **TypeORM** y **PostgreSQL** (relación Categorías–Dispositivos, autenticación JWT, roles, Swagger y pruebas automatizadas) y un cliente web con **React + Vite + TypeScript**.

---

## Arquitectura

```
Navegador ──► Cliente web (nginx, :8080) ──► API NestJS (:3000) ──► PostgreSQL (volumen pgdata)
                                               │
                                               └─ Swagger en /api/docs
```

| Servicio | Tecnología | Puerto | Descripción |
| :--- | :--- | :---: | :--- |
| `web` | React + Vite compilado, servido por nginx | 8080 | Cliente web |
| `api` | NestJS | 3000 | API REST y documentación Swagger |
| `db` | PostgreSQL 17 | interno | Base de datos con volumen persistente |

---

## Inicio rápido con Docker (procedimiento único)

**Requisito:** Docker Desktop en ejecución.

1. **Clonar el repositorio:**

```bash
git clone https://github.com/jairplaza/pi-inventario-dispositivos.git
cd pi-inventario-dispositivos
```

2. **Crear el archivo `.env`** a partir de la plantilla:

```bash
cp .env.example .env        # En Windows (cmd): copy .env.example .env
```

   Editar `.env` y definir como mínimo `DB_PASSWORD`, `JWT_SECRET` y `ADMIN_PASSWORD`.

3. **Levantar todo con un solo comando:**

```bash
docker compose up --build
```

La API espera a que PostgreSQL esté lista, aplica las migraciones automáticamente, crea el administrador inicial y arranca.

4. **Abrir en el navegador:**

| Qué | Dirección |
| :--- | :--- |
| Cliente web | http://localhost:8080 |
| API | http://localhost:3000 |
| Swagger | http://localhost:3000/api/docs |

5. **Iniciar sesión** con `ADMIN_USERNAME` y `ADMIN_PASSWORD` del `.env`. Ese administrador se crea solo al arrancar la API, y si ya existe no se modifica.

**Detener:**

```bash
docker compose down        # detiene y conserva los datos
docker compose down -v     # detiene y BORRA la base de datos
```

> En Windows PowerShell, si `npm` está bloqueado por la política de scripts, usa `npm.cmd`.

---

## Variables de entorno (`.env`)

| Variable | Descripción | Valor de ejemplo |
| :--- | :--- | :--- |
| `DB_HOST` | Servidor de PostgreSQL (con Docker lo fija Compose a `db`) | `localhost` |
| `DB_PORT` | Puerto de PostgreSQL | `5432` |
| `DB_USERNAME` | Usuario de la base de datos | `postgres` |
| `DB_PASSWORD` | Contraseña de la base de datos (**obligatoria**) | |
| `DB_NAME` | Nombre de la base de datos | `inventario_dispositivos_db` |
| `JWT_SECRET` | Secreto para firmar los tokens (**obligatorio**) | un texto largo y aleatorio |
| `PORT` | Puerto de la API | `3000` |
| `CORS_ORIGINS` | Orígenes permitidos, separados por coma. Si está vacía, CORS queda desactivado | `http://localhost:5173,http://localhost:8080` |
| `API_PUBLIC_URL` | Opcional. Agrega el servidor público a Swagger | |
| `ADMIN_USERNAME` | Opcional. Usuario del administrador inicial | `admin` |
| `ADMIN_PASSWORD` | Opcional. Contraseña del administrador inicial (mínimo 6 caracteres) | |
| `WEB_API_URL` | Solo Compose. URL de la API que usará el cliente (se fija al compilarlo) | `http://localhost:3000` |

El cliente usa `VITE_API_URL` (archivo `client/.env`, plantilla en `client/.env.example`).

---

## Desarrollo sin Docker

Requiere Node.js y PostgreSQL instalados.

**API:**

```bash
npm install
# crear una base de datos vacía y configurar el .env
npm run build
npm run migration:run
npm run start:dev
```

**Cliente:**

```bash
cd client
cp .env.example .env        # En Windows (cmd): copy .env.example .env
npm install
npm run dev                 # http://localhost:5173
```

---

## Cliente web

React + Vite + TypeScript, con React Router, un cliente HTTP centralizado (`client/src/api/http.ts`) y Context API para la sesión y el rol.

| Ruta | Pantalla |
| :--- | :--- |
| `/login` | Inicio de sesión y creación de cuenta |
| `/dispositivos` | Listado con paginación, búsqueda y orden |
| `/dispositivos/:id` | Detalle de un dispositivo |
| `/dispositivos/nuevo` | Alta de un dispositivo |
| `/dispositivos/:id/editar` | Edición de un dispositivo |

* Las pantallas del inventario exigen sesión; sin ella, el cliente redirige a `/login`.
* La sesión se conserva al recargar la página (el token se guarda en el navegador) y se cierra sola si la API responde 401.
* El rol se lee del token **solo** para mostrar u ocultar botones. La autorización real la valida siempre la API.
* Los errores 400, 401, 403, 404 y 409, y la falta de conexión, se muestran con mensajes comprensibles.

---

## Documentación Swagger (OpenAPI)

Con la API en ejecución: **http://localhost:3000/api/docs**

Para probar los endpoints protegidos: iniciar sesión con `POST /auth/login`, copiar el `access_token`, pulsar **Authorize** y pegarlo (sin la palabra `Bearer`).

> Si el navegador ofrece traducir la página, desactivar la traducción: altera los nombres de los campos.

---

## Roles y autorización

Existen dos roles: **ADMIN** y **SOPORTE**. El registro público siempre crea usuarios `SOPORTE`; el rol no puede elegirse desde el cuerpo de la petición.

| Operación | Público | SOPORTE | ADMIN |
| :--- | :---: | :---: | :---: |
| Consultar dispositivos y categorías (`GET`) | Sí | Sí | Sí |
| Registrar un dispositivo | No | Sí | Sí |
| Modificar un dispositivo | No | Solo los que registró | Cualquiera |
| Eliminar un dispositivo | No | No | Sí |
| Crear, modificar o eliminar categorías | No | No | Sí |

El rol viaja dentro del token JWT: tras cambiar el rol de un usuario, debe iniciar sesión de nuevo.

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

**Parámetros de `GET /dispositivos`:** `page` (por defecto 1), `limit` (por defecto 10), `search` (nombre o tipo) y `order` (`ASC` o `DESC`). La respuesta tiene la forma `{ "data": [...], "meta": { "total", "page", "lastPage", "limit" } }`.

---

## Formato de errores

Todos los errores salen con la misma estructura, generada por un filtro global:

```json
{
  "statusCode": 403,
  "timestamp": "2026-12-06T19:30:00.000Z",
  "path": "/dispositivos/9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
  "method": "DELETE",
  "error": "Forbidden",
  "message": "No tienes permisos para realizar esta acción"
}
```

* **400:** datos o parámetros inválidos, o ID que no es un UUID.
* **401:** falta el token, no es válido o las credenciales son incorrectas.
* **403:** el rol no tiene permiso, o el recurso pertenece a otro usuario.
* **404:** recurso no encontrado.
* **409:** conflicto con datos existentes (usuario, serial o nombre duplicado).
* **500:** error no controlado; el detalle se registra solo en el servidor.

---

## Migraciones

| Script | Función |
| :--- | :--- |
| `npm run migration:generate -- src/migrations/Nombre` | Genera una migración comparando entidades y base de datos |
| `npm run migration:run` | Ejecuta las migraciones pendientes |
| `npm run migration:revert` | Revierte la última migración |

`synchronize` está desactivado: el esquema se gestiona solo con migraciones. Con Docker se aplican automáticamente al iniciar la API.

---

## Pruebas

**Unitarias** (servicios y guard de roles, con mocks; no requieren base de datos):

```bash
npm install
npm run test
```

**E2E** (arrancan la aplicación completa con peticiones HTTP reales). Usan **siempre** la base `inventario_test`, nunca la de desarrollo: si la conexión apunta a otra base, la prueba se detiene.

1. Crear una base vacía llamada `inventario_test`.
2. Aplicar las migraciones sobre ella. En PowerShell:

```powershell
$env:DB_NAME="inventario_test"
npm run build
npm run migration:run
Remove-Item Env:DB_NAME
```

3. Ejecutar:

```bash
npm run test:e2e
```

Cada ejecución crea sus propios datos con un sufijo único y los elimina al terminar.

---

## Integración continua

El flujo `.github/workflows/ci.yml` se ejecuta en cada `push` y `pull request` a `main`, con tres trabajos:

1. **API:** instala, compila, ejecuta las pruebas unitarias, aplica las migraciones a una base PostgreSQL temporal y ejecuta las E2E.
2. **Cliente web:** instala y compila.
3. **Imágenes Docker:** construye las imágenes de la API y del cliente.

---

## Historial de cambios

### Etapa 4: cliente web, contenedores e integración continua

* Cliente web React + Vite + TypeScript, con rutas protegidas, sesión y rol con Context API, y manejo de errores 400/401/403/404/409.
* `Dockerfile` de la API y del cliente, y `docker-compose.yml` (PostgreSQL, API y cliente) con un único procedimiento de inicio. Las migraciones se aplican al arrancar el contenedor.
* Administrador inicial creado desde `ADMIN_USERNAME` y `ADMIN_PASSWORD`; no modifica una cuenta existente.
* CORS configurable por `CORS_ORIGINS`; Swagger lista el servidor local y, si existe, el público (`API_PUBLIC_URL`).
* Flujo de GitHub Actions con compilación, pruebas unitarias y E2E.

**Cambios al contrato respecto a la Etapa 3:**

* Crear o actualizar un dispositivo con un `serial` o un `nombre` repetido responde **409** (antes respondía 500).
* CORS solo acepta los orígenes de `CORS_ORIGINS`; sin esa variable queda desactivado.
* Variables de entorno nuevas: `PORT`, `CORS_ORIGINS`, `API_PUBLIC_URL`, `ADMIN_USERNAME`, `ADMIN_PASSWORD` y `WEB_API_URL`.

### Etapa 3: autorización, calidad y documentación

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

### Etapa 2: modelo relacional y autenticación

* Entidad `Categoria` relacionada con `Dispositivo` (`ON DELETE RESTRICT`).
* Registro y login con contraseñas cifradas (bcrypt) y JWT.
* Paginación, búsqueda y orden en `GET /dispositivos`.
* Migraciones versionadas y `synchronize` desactivado.

### Etapa 1: CRUD de dispositivos

* API REST de dispositivos con validación de DTOs, errores 400 y 404 y persistencia en PostgreSQL.
