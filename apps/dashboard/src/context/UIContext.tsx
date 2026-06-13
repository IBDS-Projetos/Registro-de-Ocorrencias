import { createContext, useContext, useState, type ReactNode } from 'react';

interface UIContextType {
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  profileOpen: boolean;
  setProfileOpen: (open: boolean) => void;
  importOpen: boolean;
  setImportOpen: (open: boolean) => void;
  duplicateModal: { open: boolean; message: string; onConfirm: () => void; onCancel: () => void };
  showDuplicateModal: (message: string, onConfirm: () => void) => void;
  hideDuplicateModal: () => void;
  deleteModal: { open: boolean; onConfirm: () => void };
  showDeleteModal: (onConfirm: () => void) => void;
  hideDeleteModal: () => void;
  downloadModal: { open: boolean; title: string; message: string; isWarning: boolean; onConfirm: () => void; onCancel: () => void };
  showDownloadModal: (title: string, message: string, isWarning: boolean, onConfirm: () => void, onCancel?: () => void) => void;
  hideDownloadModal: () => void;
}

const UIContext = createContext<UIContextType>({} as UIContextType);

export function UIProvider({ children }: { children: ReactNode }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [duplicateModal, setDuplicateModal] = useState<UIContextType['duplicateModal']>({ open: false, message: '', onConfirm: () => {}, onCancel: () => {} });
  const [deleteModal, setDeleteModal] = useState<UIContextType['deleteModal']>({ open: false, onConfirm: () => {} });
  const [downloadModal, setDownloadModal] = useState<UIContextType['downloadModal']>({ open: false, title: '', message: '', isWarning: false, onConfirm: () => {}, onCancel: () => {} });

  function showDuplicateModal(message: string, onConfirm: () => void) {
    setDuplicateModal({ open: true, message, onConfirm, onCancel: () => setDuplicateModal(prev => ({ ...prev, open: false })) });
  }

  function hideDuplicateModal() {
    setDuplicateModal(prev => ({ ...prev, open: false }));
  }

  function showDeleteModal(onConfirm: () => void) {
    setDeleteModal({ open: true, onConfirm });
  }

  function hideDeleteModal() {
    setDeleteModal(prev => ({ ...prev, open: false }));
  }

  function showDownloadModal(title: string, message: string, isWarning: boolean, onConfirm: () => void, onCancel?: () => void) {
    setDownloadModal({ open: true, title, message, isWarning, onConfirm, onCancel: onCancel || (() => setDownloadModal(prev => ({ ...prev, open: false }))) });
  }

  function hideDownloadModal() {
    setDownloadModal(prev => ({ ...prev, open: false }));
  }

  return (
    <UIContext.Provider value={{
      drawerOpen, setDrawerOpen,
      profileOpen, setProfileOpen,
      importOpen, setImportOpen,
      duplicateModal, showDuplicateModal, hideDuplicateModal,
      deleteModal, showDeleteModal, hideDeleteModal,
      downloadModal, showDownloadModal, hideDownloadModal,
    }}>
      {children}
    </UIContext.Provider>
  );
}

export function useUI() {
  return useContext(UIContext);
}
