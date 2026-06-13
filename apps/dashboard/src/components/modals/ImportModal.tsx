interface ImportModalProps {
  open: boolean;
  onImportar: () => void;
  onLimpar: () => void;
  onClose: () => void;
}

export function ImportModal({ open, onImportar, onLimpar, onClose }: ImportModalProps) {
  if (!open) return null;

  return (
    <div id="importModalOverlay" style={{ display: 'block' }} onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="fixed inset-0 flex items-center justify-center z-[91]">
        <div className="card-white w-full max-w-md mx-4 p-6 text-center">
          <div className="w-16 h-16 bg-blue-50 dark:bg-blue-900/30 text-blue-500 rounded-full flex items-center justify-center mx-auto mb-6 text-2xl">
            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
            </svg>
          </div>
          <h3 className="text-base font-bold text-slate-700 dark:text-slate-200 mb-2">
            Importar Preços
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-6">
            Faça upload de uma planilha .xlsx com colunas <b>EAN</b> e <b>Valor</b> para importar preços automaticamente.
          </p>
          <div className="flex flex-col gap-3">
            <button
              onClick={onImportar}
              className="w-full text-[10px] bg-blue-600 hover:bg-blue-700 text-white font-bold uppercase tracking-wider px-4 py-2.5 rounded-xl transition-all"
            >
              Importar arquivo
            </button>
            <button
              onClick={onLimpar}
              className="w-full text-[10px] bg-red-500 hover:bg-red-600 text-white font-bold uppercase tracking-wider px-4 py-2.5 rounded-xl transition-all"
            >
              Limpar dados
            </button>
            <button
              onClick={onClose}
              className="w-full text-[10px] font-bold uppercase tracking-wider text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 px-4 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 transition-all"
            >
              Cancelar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
