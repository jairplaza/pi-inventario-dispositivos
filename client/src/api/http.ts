import { leerToken } from '../auth/sesion';

export const API_URL: string =
  import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

export const EVENTO_SESION_EXPIRADA = 'sesion-expirada';

// Error con el formato uniforme de la API: código HTTP y lista de mensajes.
export class ApiError extends Error {
  readonly status: number;
  readonly mensajes: string[];

  constructor(status: number, mensajes: string[]) {
    super(mensajes.join(' '));
    this.name = 'ApiError';
    this.status = status;
    this.mensajes = mensajes;
  }
}

interface Opciones {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  conToken?: boolean;
}

function extraerMensajes(datos: unknown, respaldo: string): string[] {
  if (datos && typeof datos === 'object' && 'message' in datos) {
    const mensaje = (datos as { message: unknown }).message;
    if (Array.isArray(mensaje)) return mensaje.map(String);
    if (typeof mensaje === 'string') return [mensaje];
  }
  return [respaldo || 'Error desconocido'];
}

export async function http<T>(
  ruta: string,
  opciones: Opciones = {},
): Promise<T> {
  const { method = 'GET', body, conToken = true } = opciones;

  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const token = conToken ? leerToken() : null;
  if (token) headers.Authorization = `Bearer ${token}`;

  let respuesta: Response;
  try {
    respuesta = await fetch(`${API_URL}${ruta}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, [
      'No se pudo conectar con el servidor. Verifica que la API esté en ejecución.',
    ]);
  }

  const texto = await respuesta.text();
  let datos: unknown = null;
  if (texto) {
    try {
      datos = JSON.parse(texto);
    } catch {
      datos = null;
    }
  }

  if (!respuesta.ok) {
    // Un 401 con token enviado significa sesión vencida o inválida.
    if (respuesta.status === 401 && conToken && token) {
      window.dispatchEvent(new Event(EVENTO_SESION_EXPIRADA));
    }
    throw new ApiError(
      respuesta.status,
      extraerMensajes(datos, respuesta.statusText),
    );
  }

  return datos as T;
}
