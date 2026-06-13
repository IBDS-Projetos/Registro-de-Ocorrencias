import { useState } from 'react';
import type { Ocorrencia, MultiEanItem } from '@workspace/shared';
import { formatMotivoClass } from '../../utils/formatters';

interface OcorrenciaTableProps {
  ocorrencias: Ocorrencia[];
  onEditar: (id: string) => void;
  onRemover: (tipo: string, id: string) => void;
  onExportarRanking: () => void;
  onExportarHistorico: () => void;
}

function parseMultiEan(eanStr: string | null | undefined): MultiEanItem[] | null {
  if (!eanStr) return null;
  if (!eanStr.startsWith('[')) return null;
  try {
    return JSON.parse(eanStr);
  } catch {
    return null;
  }
}

function EanCell({ ean }: { ean: string | null | undefined }) {
  if (!ean) return <b>—</b>;
  const parsed = parseMultiEan(ean);
  if (!parsed) return <b>{ean}</b>;

  const jsonAttr = encodeURIComponent(ean);
  const tooltipItems = parsed.map(e =>
    `<div class="flex gap-2 text-[10px] text-slate-600 dark:text-slate-300"><span class="font-bold text-blue-600 dark:text-blue-400 w-32 truncate">${e.ean}</span><span class="w-12 text-center">${e.volume || 0} un.</span><span class="w-16 text-right">R$ ${(e.valor || 0).toFixed(2)}</span></div>`
  ).join('');

  return (
    <span
      className="relative group cursor-pointer"
      onClick={() => {
        try {
          const eans: MultiEanItem[] = JSON.parse(decodeURIComponent(jsonAttr));
          const texto = eans.map(e => `${e.ean} | ${e.volume || 0} un. | R$ ${(e.valor || 0).toFixed(2)}`).join('\n');
          navigator.clipboard.writeText(texto);
        } catch {}
      }}
    >
      Múltiplos EANs
      <div className="absolute left-0 top-full mt-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-xl shadow-2xl z-50 p-3 hidden group-hover:block min-w-[280px]">
        <div className="flex gap-2 text-[8px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2 pb-1 border-b border-slate-100 dark:border-slate-700">
          <span className="w-32">EAN</span>
          <span className="w-12 text-center">Volume</span>
          <span className="w-16 text-right">Valor</span>
        </div>
        {parsed.map((e, i) => (
          <div key={i} className="flex gap-2 text-[10px] text-slate-600 dark:text-slate-300">
            <span className="font-bold text-blue-600 dark:text-blue-400 w-32 truncate">{e.ean}</span>
            <span className="w-12 text-center">{e.volume || 0} un.</span>
            <span className="w-16 text-right">R$ {(e.valor || 0).toFixed(2)}</span>
          </div>
        ))}
      </div>
    </span>
  );
}

export function OcorrenciaTable({
  ocorrencias,
  onEditar,
  onRemover,
  onExportarRanking,
  onExportarHistorico,
}: OcorrenciaTableProps) {
  const [busca, setBusca] = useState('');

  const termoBusca = busca.toLowerCase();
  const filtradas = termoBusca
    ? ocorrencias.filter(o =>
        o.user.toLowerCase().includes(termoBusca) ||
        o.nome.toLowerCase().includes(termoBusca) ||
        o.motivo.toLowerCase().includes(termoBusca) ||
        o.loja.toLowerCase().includes(termoBusca) ||
        (o.nfe || '').toLowerCase().includes(termoBusca) ||
        (o.chamado || '').toLowerCase().includes(termoBusca)
      )
    : ocorrencias;

  return (
    <div className="card-white p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="relative">
            <svg className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              id="buscaHistorico"
              type="text"
              value={busca}
              onChange={e => setBusca(e.target.value)}
              placeholder="Buscar por colaborador, loja, NFe, chamado..."
              className="w-72 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-xl pl-9 pr-3.5 py-2 text-xs text-slate-700 dark:text-slate-200 outline-none focus:ring-2 ring-blue-500/20 transition-all"
            />
          </div>
        </div>
        <div className="flex gap-2">
          <button
            onClick={onExportarRanking}
            className="text-[10px] bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-3 py-1.5 rounded-lg transition-colors"
          >
            Ranking .xlsx
          </button>
          <button
            onClick={onExportarHistorico}
            className="text-[10px] bg-blue-600 hover:bg-blue-500 text-white font-bold px-3 py-1.5 rounded-lg transition-colors"
          >
            Histórico .xlsx
          </button>
        </div>
      </div>

      <div className="max-h-[500px] overflow-y-auto custom-scroll">
        <table className="w-full text-left">
          <thead className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-600 text-slate-400 dark:text-slate-300 sticky top-0 z-10">
            <tr>
              <th className="p-4 text-[10px] font-semibold uppercase tracking-wider">DATA</th>
              <th className="p-4 text-[10px] font-semibold uppercase tracking-wider">COLABORADOR</th>
              <th className="p-4 text-[10px] font-semibold uppercase tracking-wider">DETALHES</th>
              <th className="p-4 text-[10px] font-semibold uppercase tracking-wider text-center">VOLUME</th>
              <th className="p-4 text-[10px] font-semibold uppercase tracking-wider text-center">VALOR</th>
              <th className="p-4 text-[10px] font-semibold uppercase tracking-wider text-center">CATEGORIA</th>
              <th className="p-4 text-[10px] font-semibold uppercase tracking-wider">DESTINO</th>
              <th className="p-4 text-[10px] font-semibold uppercase tracking-wider text-center">AÇÕES</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
            {filtradas.map(o => (
              <tr key={o.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50">
                <td className="p-4 text-slate-400 dark:text-slate-300 font-mono text-[10px]">
                  {o.data.split('-').reverse().join('/')}
                </td>
                <td className="p-4">
                  <div className="font-bold text-slate-700 dark:text-slate-200 uppercase">
                    {o.user} - {o.nome}
                  </div>
                  <div className="text-[9px] text-slate-400 dark:text-slate-300">
                    {o.setor || 'GERAL'}
                  </div>
                </td>
                <td className="p-4">
                  <div className="flex gap-3 text-[10px]">
                    <span className="text-slate-500 dark:text-slate-400">
                      NFe: <b>{o.nfe || '—'}</b>
                    </span>
                    <span className="text-slate-500 dark:text-slate-400">
                      CH: <b>{o.chamado || '—'}</b>
                    </span>
                    <span className="text-slate-500 dark:text-slate-400">
                      EAN: <EanCell ean={o.ean} />
                    </span>
                  </div>
                </td>
                <td className="p-4 text-center">
                  {o.volume != null ? (
                    <span className="inline-block bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold px-2 py-0.5 rounded text-[10px]">
                      {o.volume} un.
                    </span>
                  ) : (
                    <span className="text-slate-300 dark:text-slate-500 text-[10px]">—</span>
                  )}
                </td>
                <td className="p-4 text-center">
                  {o.valor != null ? (
                    <span className="inline-block bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 font-bold px-2 py-0.5 rounded text-[10px]">
                      R$ {o.valor.toFixed(2)}
                    </span>
                  ) : (
                    <span className="text-slate-300 dark:text-slate-500 text-[10px]">—</span>
                  )}
                </td>
                <td className="p-4 text-center">
                  <span className={`status-pill ${formatMotivoClass(o.motivo)}`}>
                    {o.motivo}
                  </span>
                </td>
                <td className="p-4">
                  <span className="text-blue-600 font-bold uppercase text-[10px]">{o.loja}</span>
                </td>
                <td className="p-4 text-center">
                  <div className="flex items-center justify-center gap-1">
                    <button
                      onClick={() => onEditar(o.id)}
                      className="text-slate-300 dark:text-slate-500 hover:text-blue-500 transition-colors"
                      title="Editar"
                    >
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                      </svg>
                    </button>
                    <button
                      onClick={() => onRemover('oc', o.id)}
                      className="text-slate-300 dark:text-slate-500 hover:text-red-500 transition-colors"
                      title="Excluir"
                    >
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
