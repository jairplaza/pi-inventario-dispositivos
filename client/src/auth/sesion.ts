import type { Rol } from '../types';

export const TOKEN_KEY = 'inventario.token';

export interface Sesion {
  token: string;
  userId: string;
  username: string;
  rol: Rol;
  expira: number;
}

export function leerToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function guardarToken(token: string): void {
  try {
    localStorage.setItem(TOKEN_KEY, token);
  } catch {
    // Si el almacenamiento no está disponible, la sesión dura mientras la pestaña esté abierta.
  }
}

export function borrarToken(): void {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Sin almacenamiento no hay nada que borrar.
  }
}

// Lee el usuario y el rol del payload del JWT. Solo sirve para mostrar la interfaz:
// la validación real del token y de los permisos la hace siempre la API.
export function sesionDesdeToken(token: string | null): Sesion | null {
  if (!token) return null;
  try {
    const parte = token.split('.')[1];
    const base64 = parte.replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0'))
        .join(''),
    );
    const payload = JSON.parse(json) as {
      sub?: string;
      username?: string;
      rol?: Rol;
      exp?: number;
    };
    if (!payload.sub || !payload.username || !payload.rol || !payload.exp) {
      return null;
    }
    if (payload.exp * 1000 <= Date.now()) return null;
    return {
      token,
      userId: payload.sub,
      username: payload.username,
      rol: payload.rol,
      expira: payload.exp * 1000,
    };
  } catch {
    return null;
  }
}
