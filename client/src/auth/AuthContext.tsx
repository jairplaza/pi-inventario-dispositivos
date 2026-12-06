import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type { ReactNode } from 'react';
import { EVENTO_SESION_EXPIRADA } from '../api/http';
import { iniciarSesion } from '../api/servicios';
import {
  borrarToken,
  guardarToken,
  leerToken,
  sesionDesdeToken,
} from './sesion';
import type { Sesion } from './sesion';

interface ContextoAuth {
  sesion: Sesion | null;
  esAdmin: boolean;
  aviso: string | null;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<ContextoAuth | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  // La sesión se recupera del token guardado, así que sobrevive a recargar la página.
  const [sesion, setSesion] = useState<Sesion | null>(() =>
    sesionDesdeToken(leerToken()),
  );
  const [aviso, setAviso] = useState<string | null>(null);

  const login = useCallback(async (username: string, password: string) => {
    const { access_token } = await iniciarSesion(username, password);
    const nueva = sesionDesdeToken(access_token);
    if (!nueva) throw new Error('El servidor devolvió un token inválido.');
    guardarToken(access_token);
    setAviso(null);
    setSesion(nueva);
  }, []);

  const logout = useCallback(() => {
    borrarToken();
    setSesion(null);
  }, []);

  // El cliente HTTP avisa con un evento cuando la API responde 401 con un token enviado.
  useEffect(() => {
    const alExpirar = () => {
      borrarToken();
      setSesion(null);
      setAviso('Tu sesión expiró o no es válida. Inicia sesión de nuevo.');
    };
    window.addEventListener(EVENTO_SESION_EXPIRADA, alExpirar);
    return () => window.removeEventListener(EVENTO_SESION_EXPIRADA, alExpirar);
  }, []);

  const valor = useMemo<ContextoAuth>(
    () => ({
      sesion,
      esAdmin: sesion?.rol === 'admin',
      aviso,
      login,
      logout,
    }),
    [sesion, aviso, login, logout],
  );

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}

export function useAuth(): ContextoAuth {
  const contexto = useContext(AuthContext);
  if (!contexto) {
    throw new Error('useAuth debe usarse dentro de AuthProvider');
  }
  return contexto;
}
