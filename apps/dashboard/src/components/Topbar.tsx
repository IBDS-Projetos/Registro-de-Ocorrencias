import { useTheme } from '../hooks/useTheme';
import { useDashboard } from '../hooks/useDashboard';
import { useUI } from '../hooks/useUI';
import { baixarTemplatePrecos } from '../utils/export';

export function Topbar() {
  const { isDark, toggle: toggleDarkMode } = useTheme();
  const { sidebarHidden, setSidebarHidden } = useDashboard();
  const { setDrawerOpen, setProfileOpen, setImportOpen } = useUI();

  return (
    <div className="w-full bg-slate-900 dark:bg-slate-800 text-white px-10 py-3 mb-8 flex items-center justify-between border-b border-white/10">
      <div className="flex items-center gap-3">
        <button
          onClick={() => setSidebarHidden(!sidebarHidden)}
          className="text-slate-400 hover:text-white transition-colors p-1 rounded-lg hover:bg-white/10"
          title="Alternar sidebar"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            {sidebarHidden
              ? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 5l7 7-7 7M5 5l7 7-7 7" />
              : <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
            }
          </svg>
        </button>
        <h1 className="font-light text-base uppercase tracking-wide">Registro de Ocorrências</h1>
      </div>
      <div className="flex items-center gap-2">
        <button
          onClick={baixarTemplatePrecos}
          className="text-slate-500 hover:text-white transition-colors p-1.5"
          title="Baixar template de preços EAN"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
          </svg>
        </button>
        <button
          onClick={() => setImportOpen(true)}
          className="text-slate-500 hover:text-white transition-colors p-1.5"
          title="Importar preços EAN"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 3v12m0 0l-4-4m4 4l4-4M4 17v2a2 2 0 002 2h12a2 2 0 002-2v-2" />
          </svg>
        </button>
        <button
          onClick={toggleDarkMode}
          className="text-slate-400 hover:text-white transition-colors p-2 rounded-lg hover:bg-white/10"
          title="Modo Noturno"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            {isDark
              ? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
              : <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
            }
          </svg>
        </button>
        <button
          onClick={() => setDrawerOpen(true)}
          className="text-slate-400 hover:text-white transition-colors p-2 rounded-lg hover:bg-white/10"
          title="Painel de Controle"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
        </button>
        <button
          onClick={() => setProfileOpen(true)}
          className="text-slate-400 hover:text-blue-400 transition-colors p-2 rounded-lg hover:bg-white/10"
          title="Meu Perfil"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
          </svg>
        </button>
      </div>
    </div>
  );
}
