import { http } from './http';
import type {
  Categoria,
  ConsultaDispositivos,
  DatosDispositivo,
  Dispositivo,
  RespuestaPaginada,
} from '../types';

export function iniciarSesion(username: string, password: string) {
  return http<{ access_token: string }>('/auth/login', {
    method: 'POST',
    body: { username, password },
    conToken: false,
  });
}

export function listarDispositivos(consulta: ConsultaDispositivos = {}) {
  const params = new URLSearchParams();
  if (consulta.page) params.set('page', String(consulta.page));
  if (consulta.limit) params.set('limit', String(consulta.limit));
  if (consulta.search) params.set('search', consulta.search);
  if (consulta.order) params.set('order', consulta.order);
  const query = params.toString();
  return http<RespuestaPaginada<Dispositivo>>(
    `/dispositivos${query ? `?${query}` : ''}`,
  );
}

export function obtenerDispositivo(id: string) {
  return http<Dispositivo>(`/dispositivos/${id}`);
}

export function crearDispositivo(datos: DatosDispositivo) {
  return http<Dispositivo>('/dispositivos', { method: 'POST', body: datos });
}

export function actualizarDispositivo(
  id: string,
  datos: Partial<DatosDispositivo>,
) {
  return http<Dispositivo>(`/dispositivos/${id}`, {
    method: 'PATCH',
    body: datos,
  });
}

export function eliminarDispositivo(id: string) {
  return http<{ message: string }>(`/dispositivos/${id}`, {
    method: 'DELETE',
  });
}

export function listarCategorias() {
  return http<Categoria[]>('/categorias');
}

export function registrarUsuario(username: string, password: string) {
  return http<{ id: string; username: string; rol: string }>('/auth/register', {
    method: 'POST',
    body: { username, password },
    conToken: false,
  });
}
