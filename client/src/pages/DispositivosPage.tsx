import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { listarDispositivos } from '../api/servicios';
import { MensajeError } from '../components/MensajeError';
import type { Dispositivo, RespuestaPaginada } from '../types';

const LIMITE = 10;

export function DispositivosPage() {
  const [pagina, setPagina] = useState(1);
  const [texto, setTexto] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [orden, setOrden] = useState<'ASC' | 'DESC'>('ASC');
  const [resultado, setResultado] =
    useState<RespuestaPaginada<Dispositivo> | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    let activo = true;
    setCargando(true);
    setError(null);
    listarDispositivos({
      page: pagina,
      limit: LIMITE,
      search: busqueda || undefined,
      order: orden,
    })
      .then((r) => {
        if (activo) setResultado(r);
      })
      .catch((e) => {
        if (activo) {
          setError(e);
          setResultado(null);
        }
      })
      .finally(() => {
        if (activo) setCargando(false);
      });
    return () => {
      activo = false;
    };
  }, [pagina, busqueda, orden]);

  const buscar = (evento: FormEvent) => {
    evento.preventDefault();
    setPagina(1);
    setBusqueda(texto.trim());
  };

  return (
    <div className="tarjeta">
      <h1>Dispositivos</h1>

      <form className="fila" onSubmit={buscar}>
        <label>
          Buscar por nombre o tipo
          <input value={texto} onChange={(e) => setTexto(e.target.value)} />
        </label>
        <label>
          Orden
          <select
            value={orden}
            onChange={(e) => {
              setOrden(e.target.value as 'ASC' | 'DESC');
              setPagina(1);
            }}
          >
            <option value="ASC">Nombre A-Z</option>
            <option value="DESC">Nombre Z-A</option>
          </select>
        </label>
        <button type="submit">Buscar</button>
        <Link className="boton" to="/dispositivos/nuevo">
          Nuevo dispositivo
        </Link>
      </form>

      <MensajeError error={error} />
      {cargando && <p className="vacio">Cargando...</p>}

      {!cargando && resultado && resultado.data.length === 0 && (
        <p className="vacio">No se encontraron dispositivos.</p>
      )}

      {resultado && resultado.data.length > 0 && (
        <>
          <table>
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Tipo</th>
                <th>Serial</th>
                <th>Categoría</th>
                <th>Estado</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {resultado.data.map((d) => (
                <tr key={d.id}>
                  <td>{d.nombre}</td>
                  <td>{d.tipo}</td>
                  <td>{d.serial}</td>
                  <td>{d.categoria?.nombre ?? 'Sin categoría'}</td>
                  <td>
                    <span className={`estado ${d.disponible ? 'si' : 'no'}`}>
                      {d.disponible ? 'Disponible' : 'No disponible'}
                    </span>
                  </td>
                  <td>
                    <Link to={`/dispositivos/${d.id}`}>Ver</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="paginacion">
            <span>
              Página {resultado.meta.page} de {resultado.meta.lastPage} ·{' '}
              {resultado.meta.total} dispositivos
            </span>
            <div className="acciones" style={{ marginTop: 0 }}>
              <button
                type="button"
                className="secundario"
                disabled={pagina <= 1 || cargando}
                onClick={() => setPagina(pagina - 1)}
              >
                Anterior
              </button>
              <button
                type="button"
                className="secundario"
                disabled={pagina >= resultado.meta.lastPage || cargando}
                onClick={() => setPagina(pagina + 1)}
              >
                Siguiente
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

