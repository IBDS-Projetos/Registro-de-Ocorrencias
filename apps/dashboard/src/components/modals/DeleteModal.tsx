interface DeleteModalProps {
  open: boolean;
  title: string;
  message: string;
  iconEmoji?: string;
  iconClass?: string;
  onConfirm: () => void;
  onClose: () => void;
  loading?: boolean;
}

export function DeleteModal({
  open,
  title,
  message,
  iconEmoji = '🗑️',
  iconClass = 'w-16 h-16 bg-red-50 dark:bg-red-900/30 text-red-500 rounded-full flex items-center justify-center mx-auto mb-6 text-2xl',
  onConfirm,
  onClose,
  loading = false,
}: DeleteModalProps) {
  if (!open) return null;

  return (
    <div id="deleteModalOverlay" style={{ display: 'block' }} onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="fixed inset-0 flex items-center justify-center z-[91]">
        <div className="card-white w-full max-w-md mx-4 p-6 text-center">
          <div id="deleteModalIcon" className={iconClass}>
            {iconEmoji}
          </div>
          <h3 id="deleteModalTitle" className="text-base font-bold text-slate-700 dark:text-slate-200 mb-2">
            {title}
          </h3>
          <p id="deleteModalMsg" className="text-xs text-slate-500 dark:text-slate-400 mb-6">
            {message}
          </p>
          <div className="flex gap-3">
            <button
              onClick={onClose}
              disabled={loading}
              className="flex-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 px-4 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 transition-all disabled:opacity-50"
            >
              Manter
            </button>
            <button
              id="confirmDeleteBtn"
              onClick={onConfirm}
              disabled={loading}
              className="flex-1 text-[10px] bg-red-500 hover:bg-red-600 text-white font-bold uppercase tracking-wider px-4 py-2.5 rounded-xl transition-all disabled:opacity-50"
            >
              {loading ? 'Excluindo...' : 'Excluir'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
