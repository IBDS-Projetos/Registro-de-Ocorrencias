import { useState, useRef, useCallback, useEffect } from 'react';
import type { Separador, Loja } from '@workspace/shared';
import { useToast } from '../../hooks/useToast';

interface OcorrenciaFormProps {
  separadores: Separador[];
  lojas: Loja[];
  precosEan: Record<string, number>;
  editOccId: string | null;
  onLancar: (payload: {
    sepId: string;
    motivo: string;
    lojaId: string;
    nfe: string;
    chamado: string;
    ean: string | null;
    data: string;
    volume: number | null;
    valor: number | null;
    multiEanRaw: string | null;
  }) => void;
  onCancelarEdicao: () => void;
  onAbrirMultiEan: () => void;
  onLimparMultiEan: () => void;
  hasMultiEan: boolean;
}

export function OcorrenciaForm({
  separadores,
  lojas,
  precosEan,
  editOccId,
  onLancar,
  onCancelarEdicao,
  onAbrirMultiEan,
  onLimparMultiEan,
  hasMultiEan,
}: OcorrenciaFormProps) {
  const { showToast } = useToast();
  const [sepInput, setSepInput] = useState('');
  const [sepSelectedId, setSepSelectedId] = useState('');
  const [sepDropdownOpen, setSepDropdownOpen] = useState(false);
  const [sepHighlight, setSepHighlight] = useState(-1);
  const [motivo, setMotivo] = useState('');
  const [lojaInput, setLojaInput] = useState('');
  const [lojaSelectedId, setLojaSelectedId] = useState('');
  const [lojaDropdownOpen, setLojaDropdownOpen] = useState(false);
  const [lojaHighlight, setLojaHighlight] = useState(-1);
  const [nfe, setNfe] = useState('');
  const [chamado, setChamado] = useState('');
  const [ean, setEan] = useState('');
  const [volume, setVolume] = useState('');
  const [valor, setValor] = useState('');
  const [data, setData] = useState(() => new Date().toISOString().split('T')[0]);

  const sepRef = useRef<HTMLInputElement>(null);
  const lojaRef = useRef<HTMLInputElement>(null);
  const sepDropdownRef = useRef<HTMLDivElement>(null);
  const lojaDropdownRef = useRef<HTMLDivElement>(null);

  const sepFiltrados = sepInput
    ? separadores.filter(s =>
        s.user.toLowerCase().includes(sepInput.toLowerCase()) ||
        s.nome.toLowerCase().includes(sepInput.toLowerCase())
      )
    : [];

  const lojaFiltrados = lojaInput
    ? lojas.filter(l =>
        l.numero.includes(lojaInput) ||
        l.nome.toLowerCase().includes(lojaInput.toLowerCase())
      )
    : [];

  const selecionarSep = useCallback((sep: Separador) => {
    setSepInput(`${sep.user} - ${sep.nome}`);
    setSepSelectedId(sep.id);
    setSepDropdownOpen(false);
    document.getElementById('ocMotivo')?.focus();
  }, []);

  const selecionarLoja = useCallback((loja: Loja) => {
    setLojaInput(`${loja.numero} - ${loja.nome}`);
    setLojaSelectedId(loja.numero);
    setLojaDropdownOpen(false);
    document.getElementById('ocNFe')?.focus();
  }, []);

  useEffect(() => {
    if (!sepInput) {
      setSepSelectedId('');
    }
  }, [sepInput]);

  useEffect(() => {
    if (!lojaInput) {
      setLojaSelectedId('');
    }
  }, [lojaInput]);

  useEffect(() => {
    if (sepInput && sepFiltrados.length > 0) {
      setSepDropdownOpen(true);
    } else {
      setSepDropdownOpen(false);
    }
  }, [sepInput, sepFiltrados.length]);

  useEffect(() => {
    if (lojaInput && lojaFiltrados.length > 0) {
      setLojaDropdownOpen(true);
    } else {
      setLojaDropdownOpen(false);
    }
  }, [lojaInput, lojaFiltrados.length]);

  const recalcularValor = useCallback((eanVal: string, volVal: string) => {
    const unitario = precosEan[eanVal.trim()];
    if (unitario != null && volVal !== '') {
      setValor((unitario * parseInt(volVal, 10)).toFixed(2));
    } else if (unitario != null) {
      setValor(unitario.toFixed(2));
    }
  }, [precosEan]);

  useEffect(() => {
    if (!hasMultiEan) {
      recalcularValor(ean, volume);
    }
  }, [ean, volume, hasMultiEan, recalcularValor]);

  const fieldError = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.classList.add('field-error');
      setTimeout(() => el.classList.remove('field-error'), 600);
    }
  };

  const handleSubmit = () => {
    const campos = [
      { id: 'ocSeparador', valido: !!sepSelectedId },
      { id: 'ocMotivo', valido: !!motivo },
      { id: 'ocLoja', valido: !!lojaSelectedId },
      { id: 'ocData', valido: !!data },
    ];
    let invalido = false;
    campos.forEach(c => {
      if (!c.valido) {
        fieldError(c.id);
        invalido = true;
      }
    });
    if (invalido) { showToast('Preencha os campos obrigatórios!'); return; }

    const sep = separadores.find(s => s.id === sepSelectedId);
    if (!sep) { showToast('Colaborador não encontrado!'); return; }

    const volumeNum = volume !== '' ? parseInt(volume, 10) : null;
    const valorNum = valor !== '' ? parseFloat(valor) : null;

    onLancar({
      sepId: sepSelectedId,
      motivo,
      lojaId: lojaSelectedId,
      nfe,
      chamado,
      ean: hasMultiEan ? null : (ean.trim() || null),
      data,
      volume: volumeNum,
      valor: valorNum,
      multiEanRaw: hasMultiEan ? (document.getElementById('ocEan') as HTMLInputElement)?.dataset?.multiEan || null : null,
    });
  };

  const handleSepKeyDown = (e: React.KeyboardEvent) => {
    const items = sepDropdownRef.current?.querySelectorAll<HTMLElement>('[data-index]') || [];
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSepHighlight(prev => Math.min(prev + 1, items.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSepHighlight(prev => Math.max(prev - 1, -1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (sepHighlight >= 0 && items[sepHighlight]) {
        const id = items[sepHighlight].dataset.id!;
        const sep = separadores.find(s => s.id === id);
        if (sep) selecionarSep(sep);
      }
    } else if (e.key === 'Escape') {
      setSepDropdownOpen(false);
    }
  };

  const handleLojaKeyDown = (e: React.KeyboardEvent) => {
    const items = lojaDropdownRef.current?.querySelectorAll<HTMLElement>('[data-index]') || [];
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setLojaHighlight(prev => Math.min(prev + 1, items.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setLojaHighlight(prev => Math.max(prev - 1, -1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (lojaHighlight >= 0 && items[lojaHighlight]) {
        const id = items[lojaHighlight].dataset.id!;
        const loja = lojas.find(l => l.numero === id);
        if (loja) selecionarLoja(loja);
      }
    } else if (e.key === 'Escape') {
      setLojaDropdownOpen(false);
    }
  };

  const enterNext = (currentId: string, nextId: string | null) => {
    return (e: React.KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        if (nextId) document.getElementById(nextId)?.focus();
      }
    };
  };

  return (
    <div className="card-white p-6" id="formOcorrencia">
      <h2 className="text-sm font-bold text-slate-700 dark:text-slate-200 mb-4 uppercase tracking-wider">
        {editOccId ? 'Editar Ocorrência' : 'Nova Ocorrência'}
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="relative">
          <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block mb-1">
            Separador
          </label>
          <input
            id="ocSeparador"
            ref={sepRef}
            type="text"
            value={sepInput}
            onChange={e => { setSepInput(e.target.value); setSepSelectedId(''); }}
            onKeyDown={handleSepKeyDown}
            onBlur={() => setTimeout(() => setSepDropdownOpen(false), 200)}
            onFocus={() => { if (sepInput && sepFiltrados.length > 0) setSepDropdownOpen(true); }}
            placeholder="Digite o nome ou user..."
            className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-xl px-3.5 py-2.5 text-xs text-slate-700 dark:text-slate-200 outline-none focus:ring-2 ring-blue-500/20 transition-all"
            autoComplete="off"
          />
          {sepDropdownOpen && (
            <div
              ref={sepDropdownRef}
              className="absolute left-0 right-0 top-full mt-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-xl shadow-2xl z-50 max-h-48 overflow-y-auto"
            >
              {sepFiltrados.map((s, i) => (
                <div
                  key={s.id}
                  data-index={i}
                  data-id={s.id}
                  className={`px-4 py-2.5 text-sm cursor-pointer border-b border-slate-100 dark:border-slate-600 last:border-0 ${
                    i === sepHighlight
                      ? 'bg-blue-50 dark:bg-blue-800/60 text-blue-700 dark:text-blue-300'
                      : 'hover:bg-blue-50 dark:hover:bg-blue-900/30 hover:text-blue-700 dark:hover:text-blue-300 text-slate-700 dark:text-slate-200'
                  }`}
                  onMouseDown={() => selecionarSep(s)}
                >
                  {s.user} - {s.nome}
                </div>
              ))}
            </div>
          )}
        </div>

        <div>
          <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block mb-1">
            Motivo
          </label>
          <select
            id="ocMotivo"
            value={motivo}
            onChange={e => setMotivo(e.target.value)}
            onKeyDown={enterNext('ocMotivo', 'ocLoja')}
            className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-xl px-3.5 py-2.5 text-xs text-slate-700 dark:text-slate-200 outline-none focus:ring-2 ring-blue-500/20 transition-all"
          >
            <option value="">Motivo Principal</option>
            <option value="Avaria">Avaria</option>
            <option value="Sobras">Sobras</option>
            <option value="Faltas">Faltas</option>
            <option value="Não definido">Não definido</option>
          </select>
        </div>

        <div className="relative">
          <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block mb-1">
            Loja
          </label>
          <input
            id="ocLoja"
            ref={lojaRef}
            type="text"
            value={lojaInput}
            onChange={e => { setLojaInput(e.target.value); setLojaSelectedId(''); }}
            onKeyDown={handleLojaKeyDown}
            onBlur={() => setTimeout(() => setLojaDropdownOpen(false), 200)}
            onFocus={() => { if (lojaInput && lojaFiltrados.length > 0) setLojaDropdownOpen(true); }}
            placeholder="Número ou nome..."
            className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-xl px-3.5 py-2.5 text-xs text-slate-700 dark:text-slate-200 outline-none focus:ring-2 ring-blue-500/20 transition-all"
            autoComplete="off"
          />
          {lojaDropdownOpen && (
            <div
              ref={lojaDropdownRef}
              className="absolute left-0 right-0 top-full mt-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-xl shadow-2xl z-50 max-h-48 overflow-y-auto"
            >
              {lojaFiltrados.map((l, i) => (
                <div
                  key={l.id}
                  data-index={i}
                  data-id={l.numero}
                  className={`px-4 py-2.5 text-sm cursor-pointer border-b border-slate-100 dark:border-slate-600 last:border-0 ${
                    i === lojaHighlight
                      ? 'bg-blue-50 dark:bg-blue-800/60 text-blue-700 dark:text-blue-300'
                      : 'hover:bg-blue-50 dark:hover:bg-blue-900/30 hover:text-blue-700 dark:hover:text-blue-300 text-slate-700 dark:text-slate-200'
                  }`}
                  onMouseDown={() => selecionarLoja(l)}
                >
                  {l.numero} - {l.nome}
                </div>
              ))}
            </div>
          )}
        </div>

        <div>
          <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block mb-1">
            NFe
          </label>
          <input
            id="ocNFe"
            type="text"
            value={nfe}
            onChange={e => setNfe(e.target.value)}
            onKeyDown={enterNext('ocNFe', 'ocChamado')}
            placeholder="Número da nota..."
            className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-xl px-3.5 py-2.5 text-xs text-slate-700 dark:text-slate-200 outline-none focus:ring-2 ring-blue-500/20 transition-all"
          />
        </div>

        <div>
          <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block mb-1">
            Chamado
          </label>
          <input
            id="ocChamado"
            type="text"
            value={chamado}
            onChange={e => setChamado(e.target.value)}
            onKeyDown={enterNext('ocChamado', 'ocEan')}
            placeholder="Número do chamado..."
            className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-xl px-3.5 py-2.5 text-xs text-slate-700 dark:text-slate-200 outline-none focus:ring-2 ring-blue-500/20 transition-all"
          />
        </div>

        <div>
          <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block mb-1">
            EAN
          </label>
          <div className="flex gap-1">
            <input
              id="ocEan"
              type="text"
              value={ean}
              onChange={e => { setEan(e.target.value); if (hasMultiEan) onLimparMultiEan(); }}
              onKeyDown={enterNext('ocEan', 'ocVolume')}
              placeholder="Código de barras..."
              className="flex-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-xl px-3.5 py-2.5 text-xs text-slate-700 dark:text-slate-200 outline-none focus:ring-2 ring-blue-500/20 transition-all"
            />
            <button
              type="button"
              onClick={onAbrirMultiEan}
              className="bg-blue-500 hover:bg-blue-600 text-white font-bold px-2.5 py-2 rounded-xl text-xs transition-colors"
              title="Múltiplos EANs"
            >
              +
            </button>
            {hasMultiEan && (
              <button
                type="button"
                onClick={onLimparMultiEan}
                className="bg-red-500 hover:bg-red-600 text-white font-bold px-2.5 py-2 rounded-xl text-xs transition-colors"
                title="Limpar Múltiplos EANs"
              >
                X
              </button>
            )}
          </div>
        </div>

        <div>
          <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block mb-1">
            Volume
          </label>
          <div className="relative">
            <input
              id="ocVolume"
              type="number"
              value={volume}
              onChange={e => { setVolume(e.target.value); if (!hasMultiEan) recalcularValor(ean, e.target.value); }}
              onKeyDown={enterNext('ocVolume', 'ocValor')}
              placeholder="0"
              min="0"
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-xl px-3.5 py-2.5 text-xs text-slate-700 dark:text-slate-200 outline-none focus:ring-2 ring-blue-500/20 transition-all pr-10"
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-slate-400 dark:text-slate-500 font-medium">
              un.
            </span>
          </div>
        </div>

        <div>
          <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block mb-1">
            Valor (R$)
          </label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 dark:text-slate-500 font-medium">
              R$
            </span>
            <input
              id="ocValor"
              type="number"
              value={valor}
              onChange={e => setValor(e.target.value)}
              onKeyDown={enterNext('ocValor', 'ocData')}
              placeholder="0,00"
              min="0"
              step="0.01"
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-xl px-8 py-2.5 text-xs text-slate-700 dark:text-slate-200 outline-none focus:ring-2 ring-blue-500/20 transition-all"
            />
          </div>
        </div>

        <div>
          <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block mb-1">
            Data
          </label>
          <input
            id="ocData"
            type="date"
            value={data}
            onChange={e => setData(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleSubmit();
              }
            }}
            className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-xl px-3.5 py-2.5 text-xs text-slate-700 dark:text-slate-200 outline-none focus:ring-2 ring-blue-500/20 transition-all"
          />
        </div>
      </div>

      <div className="flex items-center gap-3 mt-6">
        <button
          id="btnRegistrar"
          onClick={handleSubmit}
          className="bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold uppercase tracking-wider px-6 py-2.5 rounded-xl transition-all shadow-md hover:shadow-lg"
        >
          {editOccId ? 'Atualizar Ocorrência' : 'Registrar Ocorrência'}
        </button>
        {editOccId && (
          <button
            id="btnCancelarEditOcc"
            onClick={onCancelarEdicao}
            className="text-[11px] font-bold uppercase tracking-wider text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 px-4 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 transition-all"
          >
            Cancelar
          </button>
        )}
      </div>
    </div>
  );
}
