import { useEffect, useState } from 'react';
import { carregarPerfil } from '@workspace/shared';
import LoginForm from './components/LoginForm';

export default function App() {
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    carregarPerfil().then((ok) => {
      if (ok) {
        const dashUrl = (import.meta.env.VITE_DASHBOARD_URL as string | undefined) ?? '/dashboard/';
        window.location.href = dashUrl;
      } else {
        setChecking(false);
      }
    });
  }, []);

  if (checking) return null;

  return <LoginForm />;
}
