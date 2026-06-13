import { useState, useEffect, useCallback } from 'react';
import type { MultiEanItem } from '@workspace/shared';
import { useToast } from '../../hooks/useToast';

interface MultiEanModalProps {
  open: boolean;
  precosEan: Record<string, number>;
  onConfirm: (items: MultiEanItem[], totalVolume: number, totalValor: number) => void;
  onClose: () => void;
}

export function MultiEanModal({ open, precosEan, onConfirm, onClose }: MultiEanModalProps) {
  const { showToast } = useToast();
  const [items, setItems] = useState<MultiEanItem[]>([]);

  useEffect(() => {
    if (open) {
      const saved = localStorage.getItem('multiEanTemp');
      if (saved) {
        try { setItems(JSON.parse(saved)); } catch { setItems([]); }
      } else {
        setItems([]);
      }
    }
  }, [open]);

  const updateItem = useCallback((index: number, field: keyof MultiEanItem, value: string) => {
    setItems(prev => {
      const next = [...prev];
      if (field === 'ean') {
        next[index] = { ...next[index], ean: value };
      } else if (field === 'volume') {
        const vol = parseFloat(value) || 0;
        next[index] = { ...next[index], volume: vol };
        const unitario = precosEan[next[index].ean];
        if (unitario != null) {
          const calc = vol > 0 ? unitario * vol : unitario;
          next[index] = { ...next[index], valor: calc };
        }
      } else if (field === 'valor') {
        next[index] = { ...next[index], valor: parseFloat(value) || 0 };
      }
      return next;
    });
  }, [precosEan]);

  const adicionar = useCallback(() => {
    setItems(prev => [...prev, { ean: '', volume: 0, valor: 0 }]);
  }, []);

  const remover = useCallback((index: number) => {
    setItems(prev => prev.filter((_, i) => i !== index));
  }, []);

  const confirmar = useCallback(() => {
    const filtered = items.filter(item => item.ean.trim() !== '');
    if (filtered.length === 0) {
      showToast('Adicione pelo menos um EAN válido!');
      return;
    }
    const totalValor = filtered.reduce((sum, item) => sum + item.valor, 0);
    const totalVolume = filtered.reduce((sum, item) => sum + item.volume, 0);
    localStorage.removeItem('multiEanTemp');
    onConfirm(filtered, totalVolume, totalValor);
  }, [items, onConfirm, showToast]);

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) onClose();
  };

  if (!open) return null;

  return (
    <div
      id="multiEanModalOverlay"
      style={{ display: 'block' }}
      onClick={handleOverlayClick}
    >
      <div className="fixed inset-0 flex items-center justify-center z-[91]">
        <div className="card-white w-full max-w-lg mx-4 p-6 max-h-[80vh] overflow-y-auto">
          <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200 mb-4 uppercase tracking-wider">
            Múltiplos EANs
          </h3>

          <div id="multiEanList" className="space-y-3">
            {items.length === 0 ? (
              <p className="text-slate-400 dark:text-slate-500 text-sm text-center py-8">
                Nenhum EAN adicionado. Clique em "Adicionar EAN" para começar.
              </p>
            ) : (
              items.map((item, index) => (
                <div
                  key={index}
                  className="p-3 bg-slate-50 dark:bg-slate-700/50 rounded-xl border border-slate-200 dark:border-slate-600"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                      Item {index + 1}
                    </span>
                    <button
                      onClick={() => remover(index)}
                      className="text-slate-400 hover:text-red-500 transition-colors p-1"
                      title="Remover"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                  <div className="grid grid-cols-[1fr_60px_80px] gap-2">
                    <div>
                      <label className="text-[8px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block mb-0.5">
                        EAN
                      </label>
                      <input
                        type="text"
                        value={item.ean}
                        onChange={e => updateItem(index, 'ean', e.target.value)}
                        placeholder="Código"
                        className="w-full bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 p-2 rounded-lg text-xs outline-none text-slate-700 dark:text-slate-200 focus:ring-2 ring-blue-500/20"
                      />
                    </div>
                    <div>
                      <label className="text-[8px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block mb-0.5">
                        Vol.
                      </label>
                      <input
                        type="number"
                        value={item.volume || ''}
                        onChange={e => updateItem(index, 'volume', e.target.value)}
                        placeholder="0"
                        min="0"
                        className="w-full bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 p-2 rounded-lg text-xs outline-none text-slate-700 dark:text-slate-200 focus:ring-2 ring-blue-500/20"
                      />
                    </div>
                    <div>
                      <label className="text-[8px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block mb-0.5">
                        Valor
                      </label>
                      <input
                        type="number"
                        value={item.valor || ''}
                        onChange={e => updateItem(index, 'valor', e.target.value)}
                        placeholder="0,00"
                        min="0"
                        step="0.01"
                        className="w-full bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 p-2 rounded-lg text-xs outline-none text-slate-700 dark:text-slate-200 focus:ring-2 ring-blue-500/20"
                      />
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="flex gap-2 mt-4">
            <button
              onClick={adicionar}
              className="flex-1 text-[10px] bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-600 dark:text-slate-300 font-bold px-4 py-2 rounded-lg transition-colors"
            >
              + Adicionar EAN
            </button>
          </div>

          <div className="flex gap-3 mt-6">
            <button
              onClick={onClose}
              className="flex-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 px-4 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 transition-all"
            >
              Cancelar
            </button>
            <button
              onClick={confirmar}
              className="flex-1 text-[10px] bg-blue-600 hover:bg-blue-700 text-white font-bold uppercase tracking-wider px-4 py-2.5 rounded-xl transition-all"
            >
              Concluir
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
