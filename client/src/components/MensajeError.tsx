import { ApiError } from '../api/http';

function titulo(status: number): string {
  switch (status) {
    case 0:
      return 'No hay conexión con el servidor';
    case 400:
      return 'Los datos enviados no son válidos';
    case 401:
      return 'No estás autenticado';
    case 403:
      return 'No tienes permiso para realizar esta acción';
    case 404:
      return 'No se encontró lo que buscas';
    case 409:
      return 'Conflicto con datos existentes';
    default:
      return 'Ocurrió un error inesperado';
  }
}

export function MensajeError({ error }: { error: unknown }) {
  if (!error) return null;

  const api = error instanceof ApiError ? error : null;
  const mensajes = api
    ? api.mensajes
    : [error instanceof Error ? error.message : 'Error desconocido'];
  const encabezado = api
    ? `${titulo(api.status)}${api.status > 0 ? ` (${api.status})` : ''}`
    : 'Ocurrió un error inesperado';

  return (
    <div role="alert" className="error">
      <strong>{encabezado}</strong>
      <ul>
        {mensajes.map((mensaje, i) => (
          <li key={`${i}-${mensaje}`}>{mensaje}</li>
        ))}
      </ul>
    </div>
  );
}
