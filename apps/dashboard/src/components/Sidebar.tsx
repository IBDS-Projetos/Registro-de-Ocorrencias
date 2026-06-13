import { useState, useEffect } from 'react';
import type { AuthUser } from '@workspace/shared';
import { fetchUsuarios } from '../services/usuarios';
import { useAuth } from '../hooks/useAuth';
import { useDashboard } from '../hooks/useDashboard';
import { useToast } from '../hooks/useToast';

export function Sidebar() {
  const { currentUser } = useAuth();
  const { separadores, lojas, setSidebarHidden, sidebarHidden } = useDashboard();
  const showToast = useToast();

  const [usuarios, setUsuarios] = useState<AuthUser[]>([]);
  const [usersOpen, setUsersOpen] = useState(false);
  const [colabOpen, setColabOpen] = useState(true);
  const [lojasOpen, setLojasOpen] = useState(true);
  const [buscaColab, setBuscaColab] = useState('');
  const [buscaLoja, setBuscaLoja] = useState('');

  const isAdmin = currentUser?.funcao === 'admin';

  useEffect(() => {
    if (isAdmin) {
      fetchUsuarios().then(setUsuarios);
    }
  }, [isAdmin]);

  const colabFiltrados = buscaColab
    ? separadores.filter(s =>
        s.user.toLowerCase().includes(buscaColab.toLowerCase()) ||
        s.nome.toLowerCase().includes(buscaColab.toLowerCase())
      )
    : separadores;

  const lojasFiltradas = buscaLoja
    ? lojas.filter(l =>
        l.numero.includes(buscaLoja) ||
        l.nome.toLowerCase().includes(buscaLoja.toLowerCase())
      )
    : lojas;

  return (
    <aside className="sidebar" id="sidebarMain">
      <div className="flex flex-col h-full">
        <div className="flex items-center gap-3 mb-6 pb-4 border-b border-white/10 shrink-0">
          <img src="/logo.png" alt="Logo" className="w-8 h-8 rounded-lg object-cover shrink-0" />
          <h1 className="font-light tracking-widest text-sm uppercase truncate">Gestão de cadastros</h1>
        </div>

        <div className="flex flex-col flex-1 overflow-y-auto custom-scroll">
          {isAdmin && (
            <div className="flex flex-col shrink-0 mb-4">
              <div className="flex justify-between items-center mb-4 shrink-0">
                <button
                  onClick={() => setUsersOpen(!usersOpen)}
                  className="flex items-center gap-1.5 text-[10px] font-bold text-rose-400 hover:text-rose-300 uppercase tracking-widest transition-colors"
                >
                  <span>{usersOpen ? '▼' : '▶'}</span> Usuários do Sistema
                </button>
                <div className="flex items-center gap-2">
                  <span className="text-[9px] bg-rose-500 px-2 py-0.5 rounded-full text-white">{usuarios.length}</span>
                </div>
              </div>
              <div className={`sidebar-section-body ${usersOpen ? 'open' : ''}`}>
                <div id="listaUsuarios" className="space-y-2 overflow-y-auto custom-scroll pr-2">
                  {usuarios.map(u => {
                    const inativo = !u.ativo;
                    return (
                      <div
                        key={u.id}
                        className={`flex justify-between items-center p-3 bg-white/5 border border-white/5 rounded-xl text-[10px] group ${inativo ? 'opacity-50' : ''}`}
                      >
                        <div className="flex flex-col min-w-0">
                          <span className="text-rose-400 font-bold">{u.codigo}</span>
                          <span className="uppercase text-white font-medium truncate">{u.nome}</span>
                          <div className="flex gap-2 text-[8px]">
                            <span className={u.funcao === 'admin' ? 'text-rose-500 font-bold' : 'text-blue-400 font-bold'}>
                              {u.funcao === 'admin' ? 'Admin' : 'Usuário'}
                            </span>
                            {inativo && <span className="text-red-400">Inativo</span>}
                          </div>
                        </div>
                        {u.id !== currentUser?.id ? (
                          <div className="flex gap-1.5">
                            <span className="text-[9px] text-slate-500">✕</span>
                          </div>
                        ) : (
                          <span className="text-[9px] text-rose-400 font-bold shrink-0">Você</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          <div className="flex flex-col shrink-0 mb-4">
            <div className="flex justify-between items-center mb-4 shrink-0">
              <button
                onClick={() => setColabOpen(!colabOpen)}
                className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 hover:text-white uppercase tracking-widest transition-colors"
              >
                <span>{colabOpen ? '▼' : '▶'}</span> Colaboradores
              </button>
              <div className="flex items-center gap-2">
                <span className="text-[9px] bg-blue-500 px-2 py-0.5 rounded-full text-white">{separadores.length}</span>
              </div>
            </div>
            <div className={`sidebar-section-body ${colabOpen ? 'open' : ''}`}>
              <input
                type="text"
                value={buscaColab}
                onChange={e => setBuscaColab(e.target.value)}
                placeholder="🔍 Pesquisar..."
                className="w-full bg-white/10 border border-white/10 p-2 mb-4 rounded-lg text-[10px] outline-none text-white focus:bg-white/20 shrink-0"
              />
              <ul id="listaSeparadores" className="space-y-2 overflow-y-auto custom-scroll pr-2">
                {colabFiltrados.map(s => (
                  <li
                    key={s.id}
                    className="flex justify-between items-center p-3 bg-white/5 border border-white/5 rounded-xl text-[10px] group"
                  >
                    <div className="flex flex-col">
                      <span className="text-blue-400 font-bold">{s.user}</span>
                      <span className="uppercase text-white font-medium">{s.nome}</span>
                      <span className="text-[8px] text-slate-400">{s.setor || ''}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="flex flex-col shrink-0">
            <div className="flex justify-between items-center mb-4 shrink-0">
              <button
                onClick={() => setLojasOpen(!lojasOpen)}
                className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 hover:text-white uppercase tracking-widest transition-colors"
              >
                <span>{lojasOpen ? '▼' : '▶'}</span> Lojas
              </button>
              <div className="flex items-center gap-2">
                <span className="text-[9px] bg-blue-500 px-2 py-0.5 rounded-full text-white">{lojas.length}</span>
              </div>
            </div>
            <div className={`sidebar-section-body ${lojasOpen ? 'open' : ''}`}>
              <input
                type="text"
                value={buscaLoja}
                onChange={e => setBuscaLoja(e.target.value)}
                placeholder="🔍 Pesquisar..."
                className="w-full bg-white/10 border border-white/10 p-2 mb-4 rounded-lg text-[10px] outline-none text-white focus:bg-white/20 shrink-0"
              />
              <ul id="listaLojasSidebar" className="space-y-2 overflow-y-auto custom-scroll pr-2">
                {lojasFiltradas.map(l => (
                  <li
                    key={l.id}
                    className="flex justify-between items-center p-3 bg-white/5 border border-white/5 rounded-xl text-[10px] group"
                  >
                    <div className="flex flex-col">
                      <span className="text-emerald-400 font-bold">{l.numero}</span>
                      <span className="uppercase text-white font-medium">{l.nome}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <button
          onClick={() => setSidebarHidden(!sidebarHidden)}
          className="shrink-0 mt-auto flex items-center justify-center gap-2 text-[10px] font-bold text-slate-400 hover:text-slate-200 uppercase tracking-widest py-3 border-t border-white/10 transition-colors"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 19l-7-7 7-7M19 19l-7-7 7-7" />
          </svg>
          Ocultar
        </button>
      </div>
    </aside>
  );
}
