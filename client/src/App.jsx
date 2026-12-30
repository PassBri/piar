import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import Layout from './components/Layout.jsx';
import Login from './pages/Login.jsx';
import PaginaLegal from './pages/PaginaLegal.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Estudiantes from './pages/Estudiantes.jsx';
import EstudianteForm from './pages/EstudianteForm.jsx';
import PiarDetalle from './pages/PiarDetalle.jsx';
import Seguimiento from './pages/Seguimiento.jsx';
import Estadisticas from './pages/Estadisticas.jsx';
import Aprendizaje from './pages/Aprendizaje.jsx';
import Mosaico from './pages/Mosaico.jsx';
import Discapacidades from './pages/Discapacidades.jsx';
import MiColegio from './pages/MiColegio.jsx';
import PMI from './pages/PMI.jsx';
import Deteccion from './pages/Deteccion.jsx';
import Apoyos from './pages/Apoyos.jsx';
import Remisiones from './pages/Remisiones.jsx';
import Planes from './pages/Planes.jsx';
import Compra from './pages/Compra.jsx';
import MiClave from './pages/MiClave.jsx';
import Admin from './pages/Admin.jsx';

function Privada({ children }) {
  const { usuario, cargando } = useAuth();
  if (cargando) return null;
  return usuario ? children : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/planes" element={<Planes />} />
      <Route path="/compra/:ref" element={<Compra />} />
      <Route path="/privacidad" element={<PaginaLegal tipo="privacidad" />} />
      <Route path="/soporte" element={<PaginaLegal tipo="soporte" />} />
      <Route path="/terminos" element={<PaginaLegal tipo="terminos" />} />
      <Route path="/" element={<Privada><Layout /></Privada>}>
        <Route index element={<Dashboard />} />
        <Route path="estudiantes" element={<Estudiantes />} />
        <Route path="mosaico" element={<Mosaico />} />
        <Route path="estudiantes/nuevo" element={<EstudianteForm />} />
        <Route path="estudiantes/:id" element={<EstudianteForm />} />
        <Route path="piar/:id" element={<PiarDetalle />} />
        <Route path="seguimiento" element={<Seguimiento />} />
        <Route path="estadisticas" element={<Estadisticas />} />
        <Route path="aprendizaje" element={<Aprendizaje />} />
        <Route path="discapacidades" element={<Discapacidades />} />
        <Route path="mi-colegio" element={<MiColegio />} />
        <Route path="pmi" element={<PMI />} />
        <Route path="deteccion" element={<Deteccion />} />
        <Route path="apoyos" element={<Apoyos />} />
        <Route path="remisiones" element={<Remisiones />} />
        <Route path="mi-clave" element={<MiClave />} />
        <Route path="admin" element={<Admin />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
