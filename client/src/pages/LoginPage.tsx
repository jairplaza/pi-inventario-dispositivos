import { useState } from 'react';
import type { FormEvent } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { registrarUsuario } from '../api/servicios';
import { useAuth } from '../auth/AuthContext';
import { MensajeError } from '../components/MensajeError';

export function LoginPage() {
  const { sesion, login, aviso } = useAuth();
  const ubicacion = useLocation();
  const destino =
    (ubicacion.state as { desde?: string } | null)?.desde ?? '/dispositivos';

  const [modoRegistro, setModoRegistro] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<unknown>(null);
  const [exito, setExito] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  // Si ya hay sesión, no tiene sentido mostrar el formulario.
  if (sesion) return <Navigate to={destino} replace />;

  const alEnviar = async (evento: FormEvent) => {
    evento.preventDefault();
    setError(null);
    setExito(null);
    setEnviando(true);
    try {
      if (modoRegistro) {
        await registrarUsuario(username, password);
        setExito('Cuenta creada con rol soporte. Ahora puedes iniciar sesión.');
        setModoRegistro(false);
        setPassword('');
      } else {
        await login(username, password);
      }
    } catch (e) {
      setError(e);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="centrado">
      <div className="tarjeta">
        <h1>{modoRegistro ? 'Crear cuenta' : 'Iniciar sesión'}</h1>
        {aviso && <div className="aviso">{aviso}</div>}
        {exito && <div className="exito">{exito}</div>}
        <MensajeError error={error} />
        <form onSubmit={alEnviar} noValidate>
          <div className="campos">
            <label>
              Usuario
              <input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
              />
            </label>
            <label>
              Contraseña
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={modoRegistro ? 'new-password' : 'current-password'}
              />
            </label>
          </div>
          <div className="acciones">
            <button type="submit" disabled={enviando}>
              {enviando
                ? 'Enviando...'
                : modoRegistro
                  ? 'Registrarme'
                  : 'Entrar'}
            </button>
            <button
              type="button"
              className="secundario"
              onClick={() => {
                setModoRegistro(!modoRegistro);
                setError(null);
                setExito(null);
              }}
            >
              {modoRegistro ? 'Ya tengo cuenta' : 'Crear cuenta'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

