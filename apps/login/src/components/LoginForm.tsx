import { FormEvent, useRef, useState } from 'react';
import { fazerLogin } from '@workspace/shared';

export default function LoginForm() {
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const codigoRef = useRef<HTMLInputElement>(null);
  const senhaRef = useRef<HTMLInputElement>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    const codigo = codigoRef.current?.value.trim() ?? '';
    const senha = senhaRef.current?.value ?? '';
    const err = await fazerLogin(codigo, senha);

    setLoading(false);

    if (err) {
      setError(err);
    } else {
      const dashUrl = (import.meta.env.VITE_DASHBOARD_URL as string | undefined) ?? '/dashboard/';
      window.location.href = dashUrl;
    }
  }

  return (
    <>
      <style>{`
        *, *::before, *::after {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        html, body {
            height: 100%;
            font-family: 'Inter', sans-serif;
            background: #0f172a;
            color: #e2e8f0;
        }
        .login-container {
            display: flex;
            align-items: center;
            justify-content: center;
            min-height: 100vh;
            width: 100%;
            padding: 1.5rem;
        }
        .login-card {
            background: #ffffff;
            border-radius: 1.5rem;
            padding: 2.5rem 2rem;
            box-shadow: 0 25px 50px -12px rgba(0,0,0,0.5);
            text-align: center;
            width: 100%;
            max-width: 400px;
        }
        .dark .login-card {
            background: #1e293b;
            box-shadow: 0 25px 50px -12px rgba(0,0,0,0.8);
        }
        .login-logo {
            width: 64px;
            height: 64px;
            border-radius: 1rem;
            margin: 0 auto 1rem;
            object-fit: cover;
        }
        .login-title {
            font-size: 1.1rem;
            font-weight: 700;
            color: #0f172a;
            margin-bottom: 0.25rem;
        }
        .dark .login-title {
            color: #f1f5f9;
        }
        .login-subtitle {
            font-size: 0.8rem;
            color: #64748b;
            margin-bottom: 1.5rem;
        }
        .dark .login-subtitle {
            color: #94a3b8;
        }
        .login-form {
            text-align: left;
            margin-bottom: 1rem;
        }
        .login-field {
            margin-bottom: 1rem;
        }
        .login-field label {
            display: block;
            font-size: 0.7rem;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.05em;
            color: #64748b;
            margin-bottom: 0.35rem;
        }
        .dark .login-field label {
            color: #94a3b8;
        }
        .login-field input {
            width: 100%;
            background: #f8fafc;
            border: 1px solid #e2e8f0;
            padding: 0.75rem 1rem;
            border-radius: 0.75rem;
            font-size: 0.9rem;
            outline: none;
            color: #1e293b;
            transition: border-color 0.2s, box-shadow 0.2s;
        }
        .dark .login-field input {
            background: #0f172a;
            border-color: #334155;
            color: #e2e8f0;
        }
        .login-field input:focus {
            border-color: #3b82f6;
            box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.15);
        }
        .dark .login-field input:focus {
            box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.4);
        }
        .login-error {
            font-size: 0.8rem;
            color: #ef4444;
            margin-bottom: 0.75rem;
            text-align: center;
        }
        .dark .login-error {
            color: #fca5a5;
        }
        .login-error.hidden {
            display: none;
        }
        .login-btn {
            width: 100%;
            background: #0f172a;
            color: white;
            font-weight: 700;
            font-size: 0.75rem;
            text-transform: uppercase;
            letter-spacing: 0.05em;
            padding: 0.85rem;
            border: none;
            border-radius: 0.75rem;
            cursor: pointer;
            transition: background 0.2s;
        }
        .dark .login-btn {
            background: #3b82f6;
        }
        .login-btn:hover {
            background: #1e293b;
        }
        .dark .login-btn:hover {
            background: #2563eb;
        }
        .login-btn:disabled {
            opacity: 0.6;
            cursor: not-allowed;
        }
      `}</style>
      <div className="login-container">
        <div className="login-card">
          <img src="/logo.png" alt="Logo" className="login-logo" />
          <h2 className="login-title">Registro de Ocorrências</h2>
          <p className="login-subtitle">Faça login para continuar</p>

          <form onSubmit={handleSubmit} className="login-form">
            <div className="login-field">
              <label htmlFor="loginCodigo">Código</label>
              <input
                ref={codigoRef}
                type="text"
                id="loginCodigo"
                placeholder="Ex: 3375"
                autoComplete="off"
                required
              />
            </div>
            <div className="login-field">
              <label htmlFor="loginSenha">Senha</label>
              <input
                ref={senhaRef}
                type="password"
                id="loginSenha"
                placeholder="••••••••"
                autoComplete="off"
                required
              />
            </div>
            <p className={'login-error' + (error ? '' : ' hidden')}>{error}</p>
            <button type="submit" className="login-btn" disabled={loading}>
              {loading ? 'Entrando...' : 'Entrar'}
            </button>
          </form>
        </div>
      </div>
    </>
  );
}
