import { useState, useCallback } from 'react';
import './styles.css';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { DashboardProvider } from './context/DashboardContext';
import { Layout } from './components/Layout';
import { Sidebar } from './components/Sidebar';
import { Topbar } from './components/Topbar';
import { AdminPanel } from './components/admin/AdminPanel';
import { OcorrenciaForm } from './components/ocorrencia/OcorrenciaForm';
import { OcorrenciaTable } from './components/ocorrencia/OcorrenciaTable';
import { RankingsSection } from './components/rankings/RankingsSection';
import { ChartsSection } from './components/charts/ChartsSection';
import { DuplicateModal } from './components/modals/DuplicateModal';
import { DeleteModal } from './components/modals/DeleteModal';
import { DownloadModal } from './components/modals/DownloadModal';
import { ImportModal } from './components/modals/ImportModal';
import { MultiEanModal } from './components/ocorrencia/MultiEanModal';
import { ProfileModal } from './components/modals/ProfileModal';

function AppContent() {
  const [modalState, setModalState] = useState<{
    duplicate: { open: boolean; message: string; onConfirm: () => void; onCancel: () => void };
    deleteConfirm: { open: boolean; onConfirm: () => void };
    download: { open: boolean; title: string; message: string; isWarning: boolean; onConfirm: () => void; onCancel: () => void };
    profile: { open: boolean };
    import: { open: boolean };
    multiEan: { open: boolean };
    drawer: { open: boolean };
  }>({
    duplicate: { open: false, message: '', onConfirm: () => {}, onCancel: () => {} },
    deleteConfirm: { open: false, onConfirm: () => {} },
    download: { open: false, title: '', message: '', isWarning: false, onConfirm: () => {}, onCancel: () => {} },
    profile: { open: false },
    import: { open: false },
    multiEan: { open: false },
    drawer: { open: false },
  });

  const showDelete = useCallback((onConfirm: () => void) => {
    setModalState(s => ({ ...s, deleteConfirm: { open: true, onConfirm } }));
  }, []);

  const showDownload = useCallback((title: string, message: string, isWarning: boolean, onConfirm: () => void, onCancel?: () => void) => {
    setModalState(s => ({ ...s, download: { open: true, title, message, isWarning, onConfirm, onCancel: onCancel || (() => {}) } }));
  }, []);

  return (
    <>
      <AdminPanel />
      <DuplicateModal
        open={modalState.duplicate.open}
        message={modalState.duplicate.message}
        onAdicionar={modalState.duplicate.onConfirm}
        onCancelar={() => setModalState(s => ({ ...s, duplicate: { ...s.duplicate, open: false } }))}
      />
      <DeleteModal
        open={modalState.deleteConfirm.open}
        onConfirm={() => { modalState.deleteConfirm.onConfirm(); setModalState(s => ({ ...s, deleteConfirm: { ...s.deleteConfirm, open: false } })); }}
        onClose={() => setModalState(s => ({ ...s, deleteConfirm: { ...s.deleteConfirm, open: false } }))}
      />
      <DownloadModal
        open={modalState.download.open}
        title={modalState.download.title}
        message={modalState.download.message}
        isWarning={modalState.download.isWarning}
        onConfirm={() => { modalState.download.onConfirm(); setModalState(s => ({ ...s, download: { ...s.download, open: false } })); }}
        onClose={() => { modalState.download.onCancel(); setModalState(s => ({ ...s, download: { ...s.download, open: false } })); }}
      />
      <ImportModal
        open={modalState.import.open}
        onClose={() => setModalState(s => ({ ...s, import: { open: false } }))}
      />
      <ProfileModal
        open={modalState.profile.open}
        onClose={() => setModalState(s => ({ ...s, profile: { open: false } }))}
        onLogout={() => {}}
      />
      <MultiEanModal
        open={modalState.multiEan.open}
        onClose={() => setModalState(s => ({ ...s, multiEan: { open: false } }))}
      />
      <Layout sidebar={<Sidebar />}>
        <Topbar />
        <div className="px-10 grid grid-cols-12 gap-6">
          <section className="col-span-12 lg:col-span-4 card-white h-fit overflow-hidden">
            <div className="p-4 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-600">
              <h2 className="text-xs font-bold text-slate-700 dark:text-slate-200 uppercase tracking-widest">Lançamento</h2>
            </div>
            <div className="p-6 space-y-4">
              <OcorrenciaForm
                onShowDuplicate={(msg, onConfirm) => setModalState(s => ({ ...s, duplicate: { open: true, message: msg, onConfirm, onCancel: () => setModalState(prev => ({ ...prev, duplicate: { ...prev.duplicate, open: false } })) } }))}
                onShowDelete={showDelete}
                onShowDownload={showDownload}
              />
            </div>
          </section>
          <section className="col-span-12 lg:col-span-8 card-white p-6">
            <RankingsSection
              onShowDownload={showDownload}
            />
          </section>
          <section className="col-span-12 card-white p-6">
            <ChartsSection />
          </section>
          <section className="col-span-12 card-white overflow-hidden">
            <OcorrenciaTable
              onShowDelete={showDelete}
            />
          </section>
        </div>
      </Layout>
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ThemeProvider>
        <ToastProvider>
          <DashboardProvider>
            <AppContent />
          </DashboardProvider>
        </ToastProvider>
      </ThemeProvider>
    </AuthProvider>
  );
}
