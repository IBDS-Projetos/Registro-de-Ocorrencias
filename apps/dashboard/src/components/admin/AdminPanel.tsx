import { useUI } from '../../hooks/useUI';
import { useAuth } from '../../hooks/useAuth';
import { useDashboard } from '../../hooks/useDashboard';
import { SeparadorSection } from '../shared/SeparadorSection';
import { LojaSection } from '../shared/LojaSection';
import { UserForm } from './UserForm';

export function AdminPanel() {
  const { drawerOpen, setDrawerOpen } = useUI();

  return (
    <>
      <div
        id="drawerOverlay"
        onClick={() => setDrawerOpen(false)}
        style={{ display: drawerOpen ? 'block' : 'none' }}
      />
      <aside
        id="adminDrawer"
        className={`p-6 overflow-y-auto custom-scroll ${drawerOpen ? 'open' : ''}`}
      >
        <div className="flex justify-between items-center mb-8">
          <h2 className="text-slate-900 dark:text-slate-100 font-bold flex items-center gap-2">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            Configurações
          </h2>
          <button
            onClick={() => setDrawerOpen(false)}
            className="text-slate-400 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white text-3xl transition-colors"
          >
            &times;
          </button>
        </div>
        <div className="space-y-6">
          <section className="bg-slate-50 dark:bg-slate-800/50 p-5 rounded-2xl border border-slate-200 dark:border-slate-600">
            <h3 className="text-[10px] font-bold text-rose-600 dark:text-rose-400 uppercase tracking-widest mb-4">
              Cadastro de Usuários
            </h3>
            <UserForm />
          </section>
          <SeparadorSection />
          <LojaSection />
        </div>
      </aside>
    </>
  );
}
