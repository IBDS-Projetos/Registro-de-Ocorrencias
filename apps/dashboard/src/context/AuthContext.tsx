import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { carregarPerfil, fazerLogout as sharedLogout, currentUser as sharedCurrentUser } from '@workspace/shared';
import type { AuthUser } from '@workspace/shared';
import { fetchUsuarios } from '../services/usuarios';

const loginUrl = (import.meta.env.VITE_LOGIN_URL as string | undefined) ?? '/login/';

interface AuthContextType {
  currentUser: AuthUser | null;
  loading: boolean;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  currentUser: null,
  loading: true,
  logout: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function init() {
      const ok = await carregarPerfil();
      if (!ok) {
        window.location.href = loginUrl;
        return;
      }
      setCurrentUser(sharedCurrentUser);

      if (sharedCurrentUser?.funcao === 'admin') {
        const users = await fetchUsuarios();
        (window as any).__usuariosCadastrados = users;
      }

      setLoading(false);
    }
    init();
  }, []);

  async function logout() {
    await sharedLogout();
    window.location.href = loginUrl;
  }

  return (
    <AuthContext.Provider value={{ currentUser, loading, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
