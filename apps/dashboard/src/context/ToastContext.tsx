import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';

interface ToastContextType {
  showToast: (msg: string) => void;
}

const ToastContext = createContext<ToastContextType>({
  showToast: () => {},
});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ msg: string; visible: boolean; hiding: boolean } | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast({ msg, visible: true, hiding: false });
    setTimeout(() => {
      setToast(prev => prev ? { ...prev, hiding: true } : null);
      setTimeout(() => {
        setToast(null);
      }, 250);
    }, 3500);
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {toast && (
        <div
          id="toast"
          style={{
            position: 'fixed',
            top: '24px',
            right: '24px',
            zIndex: 9999,
            background: '#fff',
            borderLeft: '4px solid #22c55e',
            borderRadius: '8px',
            boxShadow: '0 4px 20px rgba(0,0,0,0.15)',
            padding: '16px 20px',
            maxWidth: '380px',
            animation: toast.hiding ? 'slideOut 0.25s ease-out forwards' : 'slideIn 0.25s ease-out',
          }}
        >
          <h4 style={{ color: '#2563eb', fontWeight: 700, fontSize: '10px', textTransform: 'uppercase', marginBottom: '4px' }}>Notificação</h4>
          <p style={{ color: toast.hiding ? '#94a3b8' : '#475569', fontSize: '13px', margin: 0 }}>{toast.msg}</p>
        </div>
      )}
      <style>{`
        @keyframes slideIn {
          from { transform: translateX(100%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
        @keyframes slideOut {
          from { transform: translateX(0); opacity: 1; }
          to { transform: translateX(100%); opacity: 0; }
        }
        .dark #toast { background: #1e293b !important; }
        .dark #toast p { color: #cbd5e1 !important; }
      `}</style>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
