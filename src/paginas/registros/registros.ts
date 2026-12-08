import { baixarPlanilha, listaEans, type Mescla } from '../../lib/planilha';
import { ocorrenciasFiltradas } from '../../lib/dados';
import { pillMotivo } from '../../lib/motivos';
import type { MultiEanItem, Ocorrencia } from '../../lib/tipos';
import { BTN_EDITAR, BTN_EXCLUIR, brl, confirmarDownload, esc, estadoVazio, showToast } from '../../lib/ui';

export function renderRegistros(filtradas: Ocorrencia[]): void {
    const termoBusca = ((document.getElementById('buscaHistorico') as HTMLInputElement)?.value || '').toLowerCase();
    const filtradasTabela = termoBusca
        ? filtradas.filter(o =>
            o.user.toLowerCase().includes(termoBusca) ||
            o.nome.toLowerCase().includes(termoBusca) ||
            o.motivo.toLowerCase().includes(termoBusca) ||
            o.loja.toLowerCase().includes(termoBusca) ||
            (o.nfe || '').toLowerCase().includes(termoBusca) ||
            (o.chamado || '').toLowerCase().includes(termoBusca)
          )
        : filtradas;

    const vazio = '<span class="text-zinc-300 dark:text-zinc-600">—</span>';
    const td = 'px-4 py-2.5';
    (document.getElementById('tabelaHistorico') as HTMLElement).innerHTML = filtradasTabela.length ? filtradasTabela.map(o => `
        <tr class="border-b border-zinc-100 align-top transition-colors last:border-0 hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-800/50">
            <td class="${td} !pl-5 whitespace-nowrap tabular-nums text-zinc-600 dark:text-zinc-300">${o.data.split('-').reverse().join('/')}</td>
            <td class="${td}">
                <div class="whitespace-nowrap font-semibold text-zinc-900 dark:text-zinc-100">${esc(o.nome)}</div>
                <div class="text-xs text-zinc-500 dark:text-zinc-400"><span class="tabular-nums">${esc(o.user)}</span> · ${esc(o.setor || 'GERAL')}</div>
            </td>
            <td class="${td}">
                <dl class="grid grid-cols-[auto_1fr] gap-x-2 text-xs">
                    <dt class="text-zinc-400">NFe</dt><dd class="tabular-nums text-zinc-700 dark:text-zinc-200">${esc(o.nfe || '—')}</dd>
                    <dt class="text-zinc-400">Chamado</dt><dd class="tabular-nums text-zinc-700 dark:text-zinc-200">${esc(o.chamado || '—')}</dd>
                    <dt class="text-zinc-400">EAN</dt><dd class="tabular-nums text-zinc-700 dark:text-zinc-200">${(() => {
                        const eans = listaEans(o.ean);
                        if (!eans) return esc(o.ean || '—');
                            const tooltipItems = eans.map(e =>
                                `<div class="flex gap-2 py-0.5 text-xs text-zinc-600 dark:text-zinc-300"><span class="w-32 truncate font-semibold text-zinc-900 dark:text-zinc-100">${esc(e.ean)}</span><span class="w-14 text-right">${e.volume || 0} un.</span><span class="w-20 text-right">${brl(e.valor || 0)}</span></div>`
                            ).join('');
                            const jsonAttr = encodeURIComponent(o.ean!).replace(/'/g, '%27');
                            return `<span class="group relative cursor-pointer font-medium text-accent-hover underline decoration-dotted underline-offset-2 dark:text-accent-light" onclick="copiarMultiEan('${jsonAttr}')" title="Clique para copiar">
                                ${eans.length} EANs
                                <div class="absolute left-0 top-full z-50 mt-1 hidden min-w-[290px] rounded-lg border border-zinc-200 bg-white p-3 shadow-lg group-hover:block dark:border-zinc-700 dark:bg-zinc-900">
                                    <div class="mb-1.5 flex gap-2 border-b border-zinc-100 pb-1.5 text-xs font-semibold text-zinc-400 dark:border-zinc-800">
                                        <span class="w-32">EAN</span>
                                        <span class="w-14 text-right">Volume</span>
                                        <span class="w-20 text-right">Valor</span>
                                    </div>
                                    ${tooltipItems}
                                </div>
                            </span>`;
                    })()}</dd>
                </dl>
            </td>
            <td class="${td} whitespace-nowrap text-right tabular-nums text-zinc-700 dark:text-zinc-200">${o.volume != null ? `${o.volume} un.` : vazio}</td>
            <td class="${td} whitespace-nowrap text-right font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">${o.valor != null ? brl(o.valor) : vazio}</td>
            <td class="${td}">${pillMotivo(o.motivo)}</td>
            <td class="${td} whitespace-nowrap text-zinc-600 dark:text-zinc-300">${esc(o.loja)}</td>
            <td class="${td} text-right">
                <div class="flex items-center justify-end">
                    ${BTN_EDITAR(`editarOcorrencia('${o.id}')`, `ocorrência de ${o.nome}`)}
                    ${BTN_EXCLUIR(`removerItem('oc', '${o.id}')`, `ocorrência de ${o.nome}`)}
                </div>
            </td>
        </tr>`).join('') : `
        <tr><td colspan="8">${estadoVazio(termoBusca ? 'Nenhum registro com essa pesquisa' : 'Nenhuma ocorrência no período', termoBusca ? 'Confira o termo pesquisado.' : 'Mude as datas do período ou registre uma ocorrência.')}</td></tr>`;

}

// Uma linha por EAN; num lançamento com vários EANs, as colunas do lançamento (ID até Valor) ficam mescladas
const COLUNAS_MESCLADAS = 11;
export function planilhaRegistros(lista: Ocorrencia[]): { linhas: object[]; mesclas: Mescla[] } {
    const linhas: object[] = [];
    const mesclas: Mescla[] = [];
    for (const o of lista) {
        const base = {
            ID: o.id, User: o.user, Nome: o.nome, Setor: o.setor || '', Motivo: o.motivo, Loja: o.loja,
            NFe: o.nfe || '', Chamado: o.chamado || '', Data: o.data, Volume: o.volume ?? '', Valor: o.valor ?? '',
        };
        const eans = listaEans(o.ean);
        if (!eans?.length) {
            linhas.push({ ...base, EAN: o.ean || '', 'Volume do EAN': '', 'Valor do EAN': '' });
            continue;
        }
        const r = linhas.length + 1; // +1: linha 0 é o cabeçalho
        const vazio = Object.fromEntries(Object.keys(base).map(k => [k, '']));
        eans.forEach((e, i) => linhas.push({ ...(i ? vazio : base), EAN: e.ean, 'Volume do EAN': e.volume ?? '', 'Valor do EAN': e.valor ?? '' }));
        if (eans.length > 1) for (let c = 0; c < COLUNAS_MESCLADAS; c++) mesclas.push({ s: { r, c }, e: { r: r + eans.length - 1, c } });
    }
    return { linhas, mesclas };
}

export function exportarLogsCompletos(): void {
    const dtInicio = (document.getElementById('rankDataInicio') as HTMLInputElement).value;
    const dtFim = (document.getElementById('rankDataFim') as HTMLInputElement).value;
    const dias = dtInicio && dtFim ? Math.ceil((new Date(dtFim).getTime() - new Date(dtInicio).getTime()) / (1000 * 60 * 60 * 24)) : 0;

    const baixar = () => {
        const { linhas, mesclas } = planilhaRegistros(ocorrenciasFiltradas());
        baixarPlanilha(linhas, 'Histórico', 'Historico.xlsx', [38, 10, 25, 14, 14, 22, 14, 12, 11, 9, 11, 16, 13, 13], mesclas);
    };

    if (dias > 60) {
        confirmarDownload(
            'O período selecionado tem mais de 2 meses. Exportar muitos dados repetidamente pode consumir todo o plano gratuito do banco. Deseja continuar?',
            baixar, true
        );
    } else {
        confirmarDownload('Deseja baixar o histórico completo de registros?', baixar);
    }
}

export function copiarMultiEan(jsonEncoded: string): void {
    try {
        const eans: MultiEanItem[] = JSON.parse(decodeURIComponent(jsonEncoded));
        const texto = eans.map(e => `${e.ean} | ${e.volume || 0} un. | ${brl(e.valor || 0)}`).join('\n');
        navigator.clipboard.writeText(texto).then(() => {
            showToast('Dados dos EANs copiados!');
        }).catch(() => {
            showToast('Erro ao copiar.');
        });
    } catch { /* ignore */ }
}
