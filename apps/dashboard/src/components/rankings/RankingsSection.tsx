import { useState, useMemo, useCallback } from 'react';
import type { Ocorrencia, Separador, Loja } from '@workspace/shared';
import { MOTIVOS } from '../../utils/constants';
import { formatMotivoClass } from '../../utils/formatters';
import { RankingList } from './RankingList';

type AbaAtiva = 'ocorrencias' | 'valor' | 'chamados';

interface RankingsSectionProps {
  ocorrencias: Ocorrencia[];
  separadores: Separador[];
  lojas: Loja[];
  dataInicio: string;
  dataFim: string;
  onDataInicioChange: (v: string) => void;
  onDataFimChange: (v: string) => void;
  onAplicarFiltro: () => void;
  onExportarAbaAtiva: (aba: AbaAtiva) => void;
}

interface RankValorMotivo {
  volume: number;
  valor: number;
}

export function RankingsSection({
  ocorrencias,
  dataInicio,
  dataFim,
  onDataInicioChange,
  onDataFimChange,
  onAplicarFiltro,
  onExportarAbaAtiva,
}: RankingsSectionProps) {
  const [abaAtiva, setAbaAtiva] = useState<AbaAtiva>('ocorrencias');

  const cls = (ativo: boolean) =>
    ativo
      ? 'bg-blue-600 text-white'
      : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300';

  const rankSeparadores = useMemo(() => {
    const acc: Record<string, number> = {};
    ocorrencias.forEach(o => { acc[o.nome] = (acc[o.nome] || 0) + 1; });
    return Object.entries(acc).map(([name, value]) => ({ name, value }));
  }, [ocorrencias]);

  const rankLojas = useMemo(() => {
    const acc: Record<string, number> = {};
    ocorrencias.forEach(o => { acc[o.loja] = (acc[o.loja] || 0) + 1; });
    return Object.entries(acc).map(([name, value]) => ({ name, value }));
  }, [ocorrencias]);

  const rankValorData = useMemo(() => {
    const acc: Record<string, Record<string, RankValorMotivo>> = {};
    ocorrencias.forEach(o => {
      if (!acc[o.nome]) acc[o.nome] = {};
      if (!acc[o.nome][o.motivo]) acc[o.nome][o.motivo] = { volume: 0, valor: 0 };
      acc[o.nome][o.motivo].volume += o.volume || 0;
      acc[o.nome][o.motivo].valor += o.valor || 0;
    });
    return Object.entries(acc)
      .map(([nome, motivosData]) => ({
        nome,
        motivos: motivosData,
        totalValor: Object.values(motivosData).reduce((s, m) => s + m.valor, 0),
      }))
      .sort((a, b) => b.totalValor - a.totalValor);
  }, [ocorrencias]);

  const chamadosAgrupados = useMemo(() => {
    const acc = ocorrencias
      .filter(o => o.chamado)
      .reduce<Record<string, Ocorrencia[]>>((acc, o) => {
        if (!acc[o.chamado!]) acc[o.chamado!] = [];
        acc[o.chamado!].push(o);
        return acc;
      }, {});
    return Object.entries(acc).sort((a, b) => b[1].length - a[1].length);
  }, [ocorrencias]);

  const exportarAtiva = useCallback(() => {
    onExportarAbaAtiva(abaAtiva);
  }, [abaAtiva, onExportarAbaAtiva]);

  return (
    <div className="card-white p-6">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setAbaAtiva('ocorrencias')}
            className={`text-[10px] font-bold uppercase tracking-widest px-3 py-1.5 rounded-lg transition-all ${cls(abaAtiva === 'ocorrencias')}`}
          >
            Ocorrências
          </button>
          <button
            onClick={() => setAbaAtiva('valor')}
            className={`text-[10px] font-bold uppercase tracking-widest px-3 py-1.5 rounded-lg transition-all ${cls(abaAtiva === 'valor')}`}
          >
            Valor
          </button>
          <button
            onClick={() => setAbaAtiva('chamados')}
            className={`text-[10px] font-bold uppercase tracking-widest px-3 py-1.5 rounded-lg transition-all ${cls(abaAtiva === 'chamados')}`}
          >
            Chamados
          </button>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Início</span>
            <input
              id="rankDataInicio"
              type="date"
              value={dataInicio}
              onChange={e => onDataInicioChange(e.target.value)}
              className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-lg px-2 py-1.5 text-[10px] text-slate-700 dark:text-slate-200 outline-none focus:ring-2 ring-blue-500/20"
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Fim</span>
            <input
              id="rankDataFim"
              type="date"
              value={dataFim}
              onChange={e => onDataFimChange(e.target.value)}
              className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-lg px-2 py-1.5 text-[10px] text-slate-700 dark:text-slate-200 outline-none focus:ring-2 ring-blue-500/20"
            />
          </div>
          <button
            onClick={onAplicarFiltro}
            className="text-[10px] bg-blue-600 hover:bg-blue-700 text-white font-bold px-3 py-1.5 rounded-lg transition-colors"
          >
            Aplicar
          </button>
          <button
            onClick={exportarAtiva}
            className="text-[10px] bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-3 py-1.5 rounded-lg transition-colors"
          >
            Exportar
          </button>
        </div>
      </div>

      {abaAtiva === 'ocorrencias' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h3 className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">
              Colaboradores Críticos
            </h3>
            <RankingList items={rankSeparadores} />
          </div>
          <div>
            <h3 className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">
              Lojas com Mais Erros
            </h3>
            <RankingList items={rankLojas} />
          </div>
        </div>
      )}

      {abaAtiva === 'valor' && (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[10px]">
            <thead className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-600 text-slate-400 dark:text-slate-300 sticky top-0 z-10">
              <tr>
                <th className="p-2 font-semibold">#</th>
                <th className="p-2 font-semibold">Colaborador</th>
                {MOTIVOS.map(m => (
                  <th key={m} className="p-2 text-center font-semibold">{m}</th>
                ))}
                <th className="p-2 text-center font-semibold text-green-600">Total R$</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
              {rankValorData.map((item, i) => (
                <tr key={item.nome} className="hover:bg-slate-50 dark:hover:bg-slate-700/50">
                  <td className="p-2 text-slate-400 dark:text-slate-300 font-bold">{i + 1}°</td>
                  <td className="p-2 font-bold text-slate-700 dark:text-slate-200 uppercase">{item.nome}</td>
                  {MOTIVOS.map(m => {
                    const d = item.motivos[m];
                    return d ? (
                      <td key={m} className="p-2 text-center text-slate-600 dark:text-slate-300">
                        {d.volume > 0 ? `${d.volume} un. / ` : ''}R$ {d.valor.toFixed(2)}
                      </td>
                    ) : (
                      <td key={m} className="p-2 text-center text-slate-300 dark:text-slate-500">—</td>
                    );
                  })}
                  <td className="p-2 text-center font-bold text-green-600">R$ {item.totalValor.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {abaAtiva === 'chamados' && (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[10px]">
            <thead className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-600 text-slate-400 dark:text-slate-300 sticky top-0 z-10">
              <tr>
                <th className="p-2 font-semibold">Chamado</th>
                <th className="p-2 font-semibold">Motivo</th>
                <th className="p-2 font-semibold">Separador</th>
                <th className="p-2 text-center font-semibold">Volume</th>
                <th className="p-2 text-center font-semibold">Valor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
              {chamadosAgrupados.map(([chamado, ocorrencias]) =>
                ocorrencias.map((o, i) => (
                  <tr key={o.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50">
                    {i === 0 && (
                      <td className="p-2 font-bold text-slate-700 dark:text-slate-200 align-middle" rowSpan={ocorrencias.length}>
                        {chamado}
                      </td>
                    )}
                    <td className="p-2">
                      <span className={`status-pill ${formatMotivoClass(o.motivo)}`}>{o.motivo}</span>
                    </td>
                    <td className="p-2 text-slate-600 dark:text-slate-300 uppercase">{o.user} - {o.nome}</td>
                    <td className="p-2 text-center text-slate-600 dark:text-slate-300">
                      {o.volume != null ? `${o.volume} un.` : '—'}
                    </td>
                    <td className="p-2 text-center text-slate-600 dark:text-slate-300">
                      {o.valor != null ? `R$ ${o.valor.toFixed(2)}` : '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
