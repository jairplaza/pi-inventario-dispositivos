import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { eliminarDispositivo, obtenerDispositivo } from '../api/servicios';
import { useAuth } from '../auth/AuthContext';
import { MensajeError } from '../components/MensajeError';
import type { Dispositivo } from '../types';

export function DispositivoDetallePage() {
  const { id } = useParams<{ id: string }>();
  const { sesion, esAdmin } = useAuth();
  const navigate = useNavigate();

  const [dispositivo, setDispositivo] = useState<Dispositivo | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [cargando, setCargando] = useState(true);
  const [eliminando, setEliminando] = useState(false);

  useEffect(() => {
    let activo = true;
    if (id) {
      setCargando(true);
      setError(null);
      obtenerDispositivo(id)
        .then((d) => {
          if (activo) setDispositivo(d);
        })
        .catch((e) => {
          if (activo) {
            setError(e);
            setDispositivo(null);
          }
        })
        .finally(() => {
          if (activo) setCargando(false);
        });
    }
    return () => {
      activo = false;
    };
  }, [id]);

  const eliminar = async () => {
    if (!dispositivo) return;
    if (!window.confirm(`¿Eliminar el dispositivo "${dispositivo.nombre}"?`)) {
      return;
    }
    setEliminando(true);
    setError(null);
    try {
      await eliminarDispositivo(dispositivo.id);
      navigate('/dispositivos', { replace: true });
    } catch (e) {
      setError(e);
      setEliminando(false);
    }
  };

  // Solo muestra los botones que el rol permite; la API valida los permisos de verdad.
  const puedeEditar =
    dispositivo !== null &&
    (esAdmin || dispositivo.creadoPorId === sesion?.userId);

  return (
    <div className="tarjeta">
      <h1>Detalle del dispositivo</h1>
      <MensajeError error={error} />
      {cargando && <p className="vacio">Cargando...</p>}

      {dispositivo && (
        <>
          <dl>
            <dt>Nombre</dt>
            <dd>{dispositivo.nombre}</dd>
            <dt>Tipo</dt>
            <dd>{dispositivo.tipo}</dd>
            <dt>Serial</dt>
            <dd>{dispositivo.serial}</dd>
            <dt>Categoría</dt>
            <dd>{dispositivo.categoria?.nombre ?? 'Sin categoría'}</dd>
            <dt>Estado</dt>
            <dd>
              <span className={`estado ${dispositivo.disponible ? 'si' : 'no'}`}>
                {dispositivo.disponible ? 'Disponible' : 'No disponible'}
              </span>
            </dd>
            <dt>Registrado</dt>
            <dd>{new Date(dispositivo.createdAt).toLocaleString()}</dd>
            <dt>Actualizado</dt>
            <dd>{new Date(dispositivo.updatedAt).toLocaleString()}</dd>
          </dl>

          <div className="acciones">
            {puedeEditar && (
              <Link className="boton" to={`/dispositivos/${dispositivo.id}/editar`}>
                Editar
              </Link>
            )}
            {esAdmin && (
              <button
                type="button"
                className="peligro"
                disabled={eliminando}
                onClick={eliminar}
              >
                {eliminando ? 'Eliminando...' : 'Eliminar'}
              </button>
            )}
            <Link className="boton secundario" to="/dispositivos">
              Volver al listado
            </Link>
          </div>
        </>
      )}

      {!dispositivo && !cargando && (
        <div className="acciones">
          <Link className="boton secundario" to="/dispositivos">
            Volver al listado
          </Link>
        </div>
      )}
    </div>
  );
}

