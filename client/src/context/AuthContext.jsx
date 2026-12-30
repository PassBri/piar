import { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../api/client.js';
import { leer, guardarSesion, borrarSesion } from '../lib/sesion.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    const token = leer('piar_token');
    const u = leer('piar_usuario');
    if (token && u) setUsuario(JSON.parse(u));
    setCargando(false);
  }, []);

  async function login(correo, clave, recordar = false) {
    const data = await api.post('/auth/login', { correo, clave });
    guardarSesion(data.token, data.usuario, recordar);
    setUsuario(data.usuario);
    return data.usuario;
  }

  function logout() {
    borrarSesion();
    setUsuario(null);
  }

  return (
    <AuthContext.Provider value={{ usuario, cargando, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
