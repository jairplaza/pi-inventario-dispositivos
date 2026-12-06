import { Link } from 'react-router-dom';

export function NoEncontradaPage() {
  return (
    <div className="centrado">
      <div className="tarjeta">
        <h1>Página no encontrada (404)</h1>
        <p>La dirección que abriste no existe en esta aplicación.</p>
        <Link className="boton" to="/dispositivos">
          Ir al inventario
        </Link>
      </div>
    </div>
  );
}

