import { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';

interface ProfileModalProps {
  open: boolean;
  onClose: () => void;
  onLogout: () => void;
}

export function ProfileModal({ open, onClose, onLogout }: ProfileModalProps) {
  const { user, salvarPerfil } = useAuth();
  const [nome, setNome] = useState('');
  const [senha, setSenha] = useState('');

  useEffect(() => {
    if (open && user) {
      setNome(user.nome);
      setSenha('');
    }
  }, [open, user]);

  const handleSalvar = async () => {
    const result = await salvarPerfil(nome, senha);
    if (result) onClose();
  };

  if (!open || !user) return null;

  return (
    <div id="perfilModalOverlay" style={{ display: 'block' }} onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="fixed inset-0 flex items-center justify-center z-[91]">
        <div className="card-white w-full max-w-md mx-4 p-6">
          <div className="flex items-center gap-4 mb-6">
            <div
              id="perfilAvatar"
              className="w-14 h-14 bg-blue-500 text-white rounded-full flex items-center justify-center text-xl font-bold"
            >
              {user.nome.charAt(0)}
            </div>
            <div>
              <h3 id="perfilNome" className="text-base font-bold text-slate-700 dark:text-slate-200">
                {user.nome}
              </h3>
              <p id="perfilEmail" className="text-[11px] text-slate-400 dark:text-slate-500">
                {user.codigo}
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block mb-1">
                Nome
              </label>
              <input
                id="perfilNomeInput"
                type="text"
                value={nome}
                onChange={e => setNome(e.target.value.toUpperCase())}
                className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg px-3 py-2 text-xs text-slate-700 dark:text-slate-200 outline-none focus:ring-2 ring-blue-500/20"
              />
            </div>
            <div>
              <label className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block mb-1">
                Nova Senha
              </label>
              <input
                id="perfilSenhaInput"
                type="password"
                value={senha}
                onChange={e => setSenha(e.target.value)}
                placeholder="Deixe vazio para manter"
                className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg px-3 py-2 text-xs text-slate-700 dark:text-slate-200 outline-none focus:ring-2 ring-blue-500/20"
              />
            </div>
          </div>

          <div className="flex gap-3 mt-6">
            <button
              onClick={handleSalvar}
              className="flex-1 text-[10px] bg-blue-600 hover:bg-blue-700 text-white font-bold uppercase tracking-wider px-4 py-2.5 rounded-xl transition-all"
            >
              Salvar
            </button>
            <button
              onClick={onLogout}
              className="text-[10px] bg-red-500 hover:bg-red-600 text-white font-bold uppercase tracking-wider px-4 py-2.5 rounded-xl transition-all"
            >
              Sair da conta
            </button>
            <button
              onClick={onClose}
              className="text-[10px] font-bold uppercase tracking-wider text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 px-4 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 transition-all"
            >
              Cancelar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
