interface DownloadModalProps {
  open: boolean;
  title: string;
  message: string;
  isWarning?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export function DownloadModal({ open, title, message, isWarning = false, onConfirm, onClose }: DownloadModalProps) {
  if (!open) return null;

  const iconEmoji = isWarning ? '⚠️' : '⬇️';
  const iconClass = isWarning
    ? 'w-16 h-16 bg-amber-50 dark:bg-amber-900/30 text-amber-500 rounded-full flex items-center justify-center mx-auto mb-6 text-2xl'
    : 'w-16 h-16 bg-blue-50 dark:bg-blue-900/30 text-blue-500 rounded-full flex items-center justify-center mx-auto mb-6 text-2xl';
  const btnClass = isWarning
    ? 'flex-1 text-[10px] bg-amber-500 hover:bg-amber-600 text-white font-bold uppercase tracking-wider px-4 py-2.5 rounded-xl transition-all'
    : 'flex-1 text-[10px] bg-blue-600 hover:bg-blue-700 text-white font-bold uppercase tracking-wider px-4 py-2.5 rounded-xl transition-all';

  return (
    <div id="downloadModalOverlay" style={{ display: 'block' }} onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="fixed inset-0 flex items-center justify-center z-[91]">
        <div className="card-white w-full max-w-md mx-4 p-6 text-center">
          <div id="downloadModalIcon" className={iconClass}>
            {iconEmoji}
          </div>
          <h3 id="downloadModalTitle" className="text-base font-bold text-slate-700 dark:text-slate-200 mb-2">
            {title}
          </h3>
          <p id="downloadModalMsg" className="text-xs text-slate-500 dark:text-slate-400 mb-6">
            {message}
          </p>
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="flex-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 px-4 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 transition-all"
            >
              Cancelar
            </button>
            <button
              id="confirmDownloadBtn"
              onClick={onConfirm}
              className={btnClass}
            >
              Baixar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
