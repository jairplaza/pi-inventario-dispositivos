import { useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  actualizarDispositivo,
  crearDispositivo,
  listarCategorias,
  obtenerDispositivo,
} from '../api/servicios';
import { MensajeError } from '../components/MensajeError';
import type { Categoria, DatosDispositivo } from '../types';

const VACIO: DatosDispositivo = {
  nombre: '',
  tipo: '',
  serial: '',
  disponible: true,
  categoriaId: '',
};

export function DispositivoFormPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [valores, setValores] = useState<DatosDispositivo>(VACIO);
  const [error, setError] = useState<unknown>(null);
  const [cargando, setCargando] = useState(Boolean(id));
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    let activo = true;
    listarCategorias()
      .then((c) => {
        if (activo) setCategorias(c);
      })
      .catch((e) => {
        if (activo) setError(e);
      });
    return () => {
      activo = false;
    };
  }, []);

  useEffect(() => {
    let activo = true;
    if (id) {
      obtenerDispositivo(id)
        .then((d) => {
          if (activo) {
            setValores({
              nombre: d.nombre,
              tipo: d.tipo,
              serial: d.serial,
              disponible: d.disponible,
              categoriaId: d.categoria?.id ?? '',
            });
          }
        })
        .catch((e) => {
          if (activo) setError(e);
        })
        .finally(() => {
          if (activo) setCargando(false);
        });
    }
    return () => {
      activo = false;
    };
  }, [id]);

  const cambiarTexto =
    (campo: 'nombre' | 'tipo' | 'serial' | 'categoriaId') =>
    (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      setValores((previo) => ({ ...previo, [campo]: e.target.value }));
    };

  const enviar = async (evento: FormEvent) => {
    evento.preventDefault();
    setError(null);
    setEnviando(true);
    try {
      if (id) {
        // Si el dispositivo no tiene categoría y no se elige una, no se envía el campo.
        const { categoriaId, ...resto } = valores;
        const guardado = await actualizarDispositivo(
          id,
          categoriaId ? valores : resto,
        );
        navigate(`/dispositivos/${guardado.id}`);
      } else {
        const creado = await crearDispositivo(valores);
        navigate(`/dispositivos/${creado.id}`);
      }
    } catch (e) {
      setError(e);
      setEnviando(false);
    }
  };

  return (
    <div className="tarjeta">
      <h1>{id ? 'Editar dispositivo' : 'Nuevo dispositivo'}</h1>
      <MensajeError error={error} />
      {cargando && <p className="vacio">Cargando...</p>}

      {!cargando && (
        <form onSubmit={enviar} noValidate>
          {categorias.length === 0 && !error && (
            <div className="aviso">
              No hay categorías registradas. Un administrador debe crear una
              antes de registrar dispositivos.
            </div>
          )}
          <div className="campos">
            <label>
              Nombre
              <input value={valores.nombre} onChange={cambiarTexto('nombre')} />
            </label>
            <label>
              Tipo
              <input value={valores.tipo} onChange={cambiarTexto('tipo')} />
            </label>
            <label>
              Serial
              <input value={valores.serial} onChange={cambiarTexto('serial')} />
            </label>
            <label>
              Categoría
              <select
                value={valores.categoriaId}
                onChange={cambiarTexto('categoriaId')}
              >
                <option value="">Selecciona una categoría</option>
                {categorias.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre}
                  </option>
                ))}
              </select>
            </label>
            <label className="check">
              <input
                type="checkbox"
                checked={valores.disponible}
                onChange={(e) =>
                  setValores((previo) => ({
                    ...previo,
                    disponible: e.target.checked,
                  }))
                }
              />
              Disponible
            </label>
          </div>
          <div className="acciones">
            <button type="submit" disabled={enviando}>
              {enviando ? 'Guardando...' : 'Guardar'}
            </button>
            <Link
              className="boton secundario"
              to={id ? `/dispositivos/${id}` : '/dispositivos'}
            >
              Cancelar
            </Link>
          </div>
        </form>
      )}
    </div>
  );
}

