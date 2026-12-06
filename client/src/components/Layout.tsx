import { Link, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

export function Layout() {
  const { sesion, logout } = useAuth();
  const navigate = useNavigate();

  const cerrarSesion = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <>
      <header className="barra">
        <Link to="/dispositivos">Inventario de dispositivos</Link>
        {sesion && (
          <div className="sesion">
            <span>{sesion.username}</span>
            <span className="insignia">{sesion.rol}</span>
            <button type="button" className="secundario" onClick={cerrarSesion}>
              Cerrar sesión
            </button>
          </div>
        )}
      </header>
      <main className="contenedor">
        <Outlet />
      </main>
    </>
  );
}

