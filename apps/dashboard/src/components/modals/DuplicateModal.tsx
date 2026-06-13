interface DuplicateModalProps {
  open: boolean;
  message: string;
  onAdicionar: () => void;
  onCancelar: () => void;
}

export function DuplicateModal({ open, message, onAdicionar, onCancelar }: DuplicateModalProps) {
  if (!open) return null;

  return (
    <div id="modalOverlay" style={{ display: 'block' }} onClick={e => { if (e.target === e.currentTarget) onCancelar(); }}>
      <div className="fixed inset-0 flex items-center justify-center z-[91]">
        <div className="card-white w-full max-w-md mx-4 p-6 text-center">
          <div className="w-16 h-16 bg-amber-50 dark:bg-amber-900/30 text-amber-500 rounded-full flex items-center justify-center mx-auto mb-6 text-2xl">
            ⚠️
          </div>
          <h3 className="text-base font-bold text-slate-700 dark:text-slate-200 mb-2">
            Ocorrência Duplicada
          </h3>
          <p id="modalMsg" className="text-xs text-slate-500 dark:text-slate-400 mb-6">
            {message}
          </p>
          <div className="flex gap-3">
            <button
              onClick={onCancelar}
              className="flex-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 px-4 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 transition-all"
            >
              Cancelar
            </button>
            <button
              onClick={onAdicionar}
              className="flex-1 text-[10px] bg-amber-500 hover:bg-amber-600 text-white font-bold uppercase tracking-wider px-4 py-2.5 rounded-xl transition-all"
            >
              Adicionar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
