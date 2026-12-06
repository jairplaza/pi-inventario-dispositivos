import { Navigate, Route, Routes } from 'react-router-dom';
import { RutaProtegida } from './auth/RutaProtegida';
import { Layout } from './components/Layout';
import { LoginPage } from './pages/LoginPage';
import { DispositivosPage } from './pages/DispositivosPage';
import { DispositivoDetallePage } from './pages/DispositivoDetallePage';
import { DispositivoFormPage } from './pages/DispositivoFormPage';
import { NoEncontradaPage } from './pages/NoEncontradaPage';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<RutaProtegida />}>
        <Route element={<Layout />}>
          <Route index element={<Navigate to="/dispositivos" replace />} />
          <Route path="/dispositivos" element={<DispositivosPage />} />
          <Route path="/dispositivos/nuevo" element={<DispositivoFormPage />} />
          <Route path="/dispositivos/:id" element={<DispositivoDetallePage />} />
          <Route
            path="/dispositivos/:id/editar"
            element={<DispositivoFormPage />}
          />
        </Route>
      </Route>
      <Route path="*" element={<NoEncontradaPage />} />
    </Routes>
  );
}

