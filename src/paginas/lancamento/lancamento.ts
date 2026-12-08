import { baixarPlanilha, rankingOcorrencias, rankingProdutos } from '../../lib/planilha';
import { COLUNAS_OCORRENCIA, ocorrenciasFiltradas, render } from '../../lib/dados';
import { E } from '../../lib/estado';
import { nomesMotivos, pillMotivo } from '../../lib/motivos';
import { supabase } from '../../lib/supabase';
import type { Loja, MultiEanItem, Ocorrencia, Separador } from '../../lib/tipos';
import { ICONE, brl, confirmarDownload, dataLocal, esc, estadoVazio, listaVirtual, showToast } from '../../lib/ui';
import { irPara } from '../../roteador';

export async function lancarOcorrencia(): Promise<void> {
    const sepInput = document.getElementById('ocSeparador') as HTMLInputElement;
    const sepId    = sepInput.dataset.selectedId || '';
    const motivo   = (document.getElementById('ocMotivo')    as HTMLSelectElement).value;
    const lojaId   = (document.getElementById('ocLoja')      as HTMLInputElement).dataset.selectedId || '';
    const nfe      = (document.getElementById('ocNFe')       as HTMLInputElement).value.trim();
    const chamado  = (document.getElementById('ocChamado')   as HTMLInputElement).value.trim();
    const eanInput = document.getElementById('ocEan') as HTMLInputElement;
    const multiEanRaw = eanInput.dataset.multiEan;
    const ean = multiEanRaw ? multiEanRaw : (eanInput.value.trim() || null);
    const data     = (document.getElementById('ocData')      as HTMLInputElement).value;

    const volumeRaw = (document.getElementById('ocVolume') as HTMLInputElement).value.trim();
    const volume = volumeRaw !== '' ? parseInt(volumeRaw, 10) : null;

    const valorRaw = (document.getElementById('ocValor') as HTMLInputElement).value.trim();
    const valor = valorRaw !== '' ? parseFloat(valorRaw) : null;

    const campos = [
        { id: 'ocSeparador', valido: !!sepId },
        { id: 'ocMotivo', valido: !!motivo },
        { id: 'ocLoja', valido: !!lojaId },
        { id: 'ocData', valido: !!data },
    ];
    let invalido = false;
    campos.forEach(c => {
        const el = document.getElementById(c.id) as HTMLElement;
        el.classList.remove('field-error');
        if (!c.valido) {
            el.classList.add('field-error');
            invalido = true;
            setTimeout(() => el.classList.remove('field-error'), 600);
        }
    });
    if (invalido) return showToast('Preencha os campos obrigatórios!');

    const sep      = E.separadores.find(s => s.id === sepId);
    if (!sep) return showToast('Colaborador não encontrado!');

    const lojaObj  = E.lojas.find(l => l.numero === lojaId);
    const lojaFull = lojaObj ? `${lojaId} - ${lojaObj.nome}` : lojaId;

    const duplicado = !E.editOccId && nfe !== '' && E.ocorrencias.some(o => o.nfe === nfe && o.motivo === motivo);

    const payload: Omit<Ocorrencia, 'id' | 'created_at'> = {
        user: sep.user, nome: sep.nome, setor: sep.setor || 'GERAL',
        motivo, loja: lojaFull, nfe, chamado, ean, data, volume, valor
    };

    if (duplicado) {
        E.pendenciaDuplicidade = payload;
        (document.getElementById('modalMsg') as HTMLElement).textContent =
            `A NFe ${nfe} já possui um registro de ${motivo}. Deseja registrar novamente?`;
        (document.getElementById('modalOverlay') as HTMLElement).style.display = 'block';
        return;
    }
    await executarLancamento(payload);
}

async function executarLancamento(dados: Omit<Ocorrencia, 'id' | 'created_at'>): Promise<void> {
    // volta só a linha gravada, em vez de recarregar o período inteiro
    const { data: salva, error } = E.editOccId
        ? await supabase.from('ocorrencias').update(dados).eq('id', E.editOccId).select(COLUNAS_OCORRENCIA).single()
        : await supabase.from('ocorrencias').insert([dados]).select(COLUNAS_OCORRENCIA).single();
    if (!error) {
        showToast(E.editOccId ? 'Atualizado com sucesso!' : 'Registrado com sucesso!');
        const linha = salva as unknown as Ocorrencia;
        E.ocorrencias = E.editOccId ? E.ocorrencias.map(o => (o.id === linha.id ? linha : o)) : [linha, ...E.ocorrencias];
        cancelarEdicaoOcorrencia();
        render();
    } else showToast(E.editOccId ? 'Erro ao atualizar: ' + error.message : 'Erro ao registrar: ' + error.message);
}

function limparFormularioOcorrencia(): void {
    (document.getElementById('ocNFe')     as HTMLInputElement).value = '';
    (document.getElementById('ocChamado') as HTMLInputElement).value = '';
    const eanInput = document.getElementById('ocEan') as HTMLInputElement;
    eanInput.value = '';
    eanInput.removeAttribute('data-multi-ean');
    atualizarVisibilidadeLimparMultiEan();
    (document.getElementById('ocVolume')  as HTMLInputElement).value = '';
    (document.getElementById('ocValor')   as HTMLInputElement).value = '';
    ['ocSeparador', 'ocLoja'].forEach(id => { const inp = document.getElementById(id) as HTMLInputElement; inp.value = ''; inp.dataset.selectedId = ''; });
    fecharSugestoes();
    (document.getElementById('ocMotivo') as HTMLSelectElement).value = '';
    // a data volta para hoje: vazia, o próximo lançamento seria barrado como campo obrigatório
    (document.getElementById('ocData') as HTMLInputElement).value = dataLocal();
}

export function editarOcorrencia(id: string): void {
    const o = E.ocorrencias.find(item => item.id === id);
    if (!o) return;
    E.editOccId = o.id;
    (document.getElementById('btnRegistrar') as HTMLElement).textContent = 'Atualizar ocorrência';
    (document.getElementById('btnCancelarEditOcc') as HTMLElement).classList.remove('hidden');

    const sep = E.separadores.find(s => s.user === o.user);
    const inp = document.getElementById('ocSeparador') as HTMLInputElement;
    inp.value = sep ? `${sep.user} - ${sep.nome}` : `${o.user} - ${o.nome}`;
    inp.dataset.selectedId = sep?.id || '';
    const selMotivo = document.getElementById('ocMotivo') as HTMLSelectElement;
    if (![...selMotivo.options].some(op => op.value === o.motivo)) selMotivo.add(new Option(o.motivo, o.motivo));
    selMotivo.value = o.motivo;
    const lojaInp = document.getElementById('ocLoja') as HTMLInputElement;
    lojaInp.value = o.loja;
    lojaInp.dataset.selectedId = o.loja.split(' - ')[0];
    (document.getElementById('ocNFe') as HTMLInputElement).value = o.nfe || '';
    (document.getElementById('ocChamado') as HTMLInputElement).value = o.chamado || '';
    const eanInput = document.getElementById('ocEan') as HTMLInputElement;
    // vários EANs ficam guardados como JSON: volta para o modal, não para o campo
    const multi = o.ean?.startsWith('[') ? o.ean : '';
    eanInput.value = multi ? 'Múltiplos EANs' : o.ean || '';
    if (multi) eanInput.dataset.multiEan = multi; else eanInput.removeAttribute('data-multi-ean');
    atualizarVisibilidadeLimparMultiEan();
    (document.getElementById('ocVolume') as HTMLInputElement).value = o.volume != null ? String(o.volume) : '';
    (document.getElementById('ocValor') as HTMLInputElement).value = o.valor != null ? String(o.valor) : '';
    (document.getElementById('ocData') as HTMLInputElement).value = o.data;

    irPara('lancamento');
    inp.focus();
}

export function cancelarEdicaoOcorrencia(): void {
    E.editOccId = null;
    (document.getElementById('btnRegistrar') as HTMLElement).textContent = 'Registrar ocorrência';
    (document.getElementById('btnCancelarEditOcc') as HTMLElement).classList.add('hidden');
    limparFormularioOcorrencia();
}

export function fecharModal(conf: boolean): void {
    (document.getElementById('modalOverlay') as HTMLElement).style.display = 'none';
    if (conf && E.pendenciaDuplicidade) executarLancamento(E.pendenciaDuplicidade);
    E.pendenciaDuplicidade = null;
}

// volume e valor de cada colaborador, separados por motivo
function somaPorMotivo(lista: Ocorrencia[]): Record<string, Record<string, { volume: number; valor: number }>> {
    const soma: Record<string, Record<string, { volume: number; valor: number }>> = {};
    lista.forEach(o => {
        const d = ((soma[o.nome] ??= {})[o.motivo] ??= { volume: 0, valor: 0 });
        d.volume += o.volume || 0;
        d.valor += o.valor || 0;
    });
    return soma;
}

export function renderRanking(filtradas: Ocorrencia[]): void {
    const rankS: Record<string, number> = {};
    const rankL: Record<string, number> = {};
    filtradas.forEach(o => {
        rankS[o.nome] = (rankS[o.nome] || 0) + 1;
        rankL[o.loja] = (rankL[o.loja] || 0) + 1;
    });

    // barra proporcional ao 1º colocado: mostra de relance quanto cada um pesa no total
    const mountRank = (data: Record<string, number>, elementId: string, vazio = estadoVazio('Sem ocorrências no período'), extra?: Record<string, string>) => {
        const sorted = Object.entries(data).sort((a, b) => b[1] - a[1]);
        const max = sorted[0]?.[1] || 1;
        listaVirtual(document.getElementById(elementId) as HTMLElement, sorted.length, 46, i => {
            const [k, v] = sorted[i];
            return `<div class="h-full border-b border-zinc-100 pt-2 dark:border-zinc-800">
                    <div class="flex items-baseline gap-3">
                        <span class="w-7 shrink-0 text-right text-xs font-semibold tabular-nums text-zinc-400">${i + 1}</span>
                        <span class="min-w-0 flex-1 truncate text-sm font-medium text-zinc-800 dark:text-zinc-100">${esc(k)}</span>
                        ${extra ? `<span class="shrink-0 text-xs tabular-nums text-zinc-500 dark:text-zinc-400">${extra[k]}</span>` : ''}
                        <span class="shrink-0 text-sm font-semibold tabular-nums text-zinc-900 dark:text-zinc-50">${v}</span>
                    </div>
                    <div class="ml-10 mt-1.5 h-1 rounded-full bg-zinc-100 dark:bg-zinc-800"><div class="h-1 rounded-full ${i === 0 ? 'bg-accent' : 'bg-zinc-300 dark:bg-zinc-600'}" style="width:${(v / max) * 100}%"></div></div>
                </div>`;
        }, { vazio });
    };
    mountRank(rankS, 'rankSeparadores');
    mountRank(rankL, 'rankLojas');

    // produtos: o filtro de motivo mantém a escolha quando o período muda, se o motivo ainda existir
    const selMotivo = document.getElementById('rankProdutosMotivo') as HTMLSelectElement;
    const motivoAtual = selMotivo.value;
    const motivosPeriodo = nomesMotivos(filtradas);
    selMotivo.innerHTML = '<option value="">Geral</option>' + motivosPeriodo.map(m => `<option value="${esc(m)}">${esc(m)}</option>`).join('');
    selMotivo.value = motivosPeriodo.includes(motivoAtual) ? motivoAtual : '';
    const produtos = rankingProdutos(filtradas, selMotivo.value);
    mountRank(Object.fromEntries(produtos.map(p => [p.ean, p.qtd])), 'rankProdutos',
        estadoVazio('Nenhum EAN no período', 'Ocorrências com EAN aparecem aqui.'),
        Object.fromEntries(produtos.map(p => [p.ean, brl(p.valor)])));

    const nomesMot = nomesMotivos(filtradas);
    const sortedRankValor = Object.entries(somaPorMotivo(filtradas))
        .map(([nome, motivosData]) => ({
            nome,
            motivos: motivosData,
            totalValor: Object.values(motivosData).reduce((s, m) => s + m.valor, 0)
        }))
        .sort((a, b) => b.totalValor - a.totalValor);

    // tabela em grade: linhas de altura fixa para a virtualização
    const colValor = `grid-template-columns:2rem minmax(10rem,1fr) repeat(${nomesMot.length},7rem) 7.5rem`;
    const cabeca = 'grid h-9 items-center gap-x-4 border-b border-zinc-200 bg-zinc-50 text-xs font-semibold text-zinc-500 dark:border-zinc-800 dark:bg-zinc-800 dark:text-zinc-400';
    listaVirtual(document.getElementById('rankValor') as HTMLElement, sortedRankValor.length, 50, i => {
        const item = sortedRankValor[i];
        return `<div class="grid h-full items-center gap-x-4 border-b border-zinc-100 text-sm hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-800/50" style="${colValor}">
            <span class="text-right text-xs font-semibold tabular-nums text-zinc-400">${i + 1}</span>
            <span class="truncate font-semibold text-zinc-900 dark:text-zinc-100">${esc(item.nome)}</span>
            ${nomesMot.map(m => {
                const d = item.motivos[m];
                return d
                    ? `<span class="whitespace-nowrap text-right tabular-nums text-zinc-600 dark:text-zinc-300">${brl(d.valor)}${d.volume > 0 ? `<span class="block text-xs text-zinc-400">${d.volume} un.</span>` : ''}</span>`
                    : '<span class="text-right text-zinc-300 dark:text-zinc-600">—</span>';
            }).join('')}
            <span class="whitespace-nowrap text-right font-semibold tabular-nums text-zinc-900 dark:text-zinc-50">${brl(item.totalValor)}</span>
        </div>`;
    }, {
        cabecalho: `<div class="${cabeca}" style="${colValor}"><span class="text-right">#</span><span>Colaborador</span>${nomesMot.map(m => `<span class="truncate text-right">${esc(m)}</span>`).join('')}<span class="text-right">Total</span></div>`,
        larguraMin: `${2 + 10 + nomesMot.length * 7 + 7.5 + (nomesMot.length + 2) * 1}rem`,
        vazio: estadoVazio('Sem ocorrências no período'),
    });

    // uma linha por ocorrência; o número do chamado só na primeira do grupo
    const chamadosAgrupados = filtradas
        .filter(o => o.chamado)
        .reduce<Record<string, Ocorrencia[]>>((acc, o) => {
            if (!acc[o.chamado!]) acc[o.chamado!] = [];
            acc[o.chamado!].push(o);
            return acc;
        }, {});
    const linhasChamado = Object.entries(chamadosAgrupados)
        .sort((a, b) => b[1].length - a[1].length)
        .flatMap(([chamado, lista]) => lista.map((o, i) => ({ chamado: i === 0 ? chamado : '', o, ultima: i === lista.length - 1 })));
    const colChamado = 'grid-template-columns:8rem 8rem minmax(12rem,1fr) 6rem 7.5rem';
    listaVirtual(document.getElementById('rankChamados') as HTMLElement, linhasChamado.length, 40, i => {
        const { chamado, o, ultima } = linhasChamado[i];
        return `<div class="grid h-full items-center gap-x-4 text-sm hover:bg-zinc-50 dark:hover:bg-zinc-800/50 ${ultima ? 'border-b border-zinc-200 dark:border-zinc-700' : ''}" style="${colChamado}">
            <span class="truncate font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">${esc(chamado)}</span>
            <span>${pillMotivo(o.motivo)}</span>
            <span class="truncate text-zinc-700 dark:text-zinc-200">${esc(o.nome)} <span class="text-xs tabular-nums text-zinc-400">${esc(o.user)}</span></span>
            <span class="text-right tabular-nums text-zinc-600 dark:text-zinc-300">${o.volume != null ? `${o.volume} un.` : '—'}</span>
            <span class="text-right tabular-nums text-zinc-600 dark:text-zinc-300">${o.valor != null ? brl(o.valor) : '—'}</span>
        </div>`;
    }, {
        cabecalho: `<div class="${cabeca}" style="${colChamado}"><span>Chamado</span><span>Motivo</span><span>Separador</span><span class="text-right">Volume</span><span class="text-right">Valor</span></div>`,
        larguraMin: '47.5rem',
        vazio: estadoVazio('Nenhum chamado no período', 'Ocorrências com número de chamado aparecem aqui.'),
    });

}

export function exportarAbaAtiva(): void {
    const filtradas = ocorrenciasFiltradas();

    confirmarDownload(`Deseja baixar a aba "${E.abaAtiva === 'ocorrencias' ? 'Ranking de Ocorrências' : E.abaAtiva === 'valor' ? 'Ranking por Valor' : E.abaAtiva === 'produtos' ? 'Produtos com mais ocorrências' : 'Valor por Chamado'}"?`, () => {
        if (E.abaAtiva === 'ocorrencias') {
            baixarPlanilha(rankingOcorrencias(filtradas), 'Ranking', 'Ranking_Ocorrencias.xlsx');
        } else if (E.abaAtiva === 'valor') {
            const nomesMot = nomesMotivos(filtradas);
            const sorted = Object.entries(somaPorMotivo(filtradas))
                .map(([nome, motivosData]) => {
                    const row: Record<string, string | number> = { Colaborador: nome };
                    let totalValor = 0;
                    nomesMot.forEach(m => {
                        const d = motivosData[m];
                        row[`${m} Volume`] = d?.volume || 0;
                        row[`${m} Valor`] = d?.valor || 0;
                        if (d) totalValor += d.valor;
                    });
                    row['Total R$'] = totalValor;
                    return row;
                })
                .sort((a, b) => Number(b['Total R$']) - Number(a['Total R$']));
            baixarPlanilha(sorted, 'Ranking por Valor', 'Ranking_Valor.xlsx', [25, ...nomesMot.flatMap(() => [10, 12]), 12]);
        } else if (E.abaAtiva === 'produtos') {
            const motivo = (document.getElementById('rankProdutosMotivo') as HTMLSelectElement).value;
            const linhas = rankingProdutos(filtradas, motivo).map(p => ({ EAN: p.ean, Motivo: motivo || 'Geral', Ocorrências: p.qtd, 'Valor total': Math.round(p.valor * 100) / 100 }));
            baixarPlanilha(linhas, 'Produtos', 'Ranking_Produtos.xlsx', [18, 14, 12, 14]);
        } else {
            const data = filtradas
                .filter(o => o.chamado)
                .map(o => ({ Chamado: o.chamado, Motivo: o.motivo, Separador: `${o.user} - ${o.nome}`, Volume: o.volume || 0, Valor: o.valor || 0 }));
            baixarPlanilha(data, 'Valor por Chamado', 'Valor_por_Chamado.xlsx', [15, 12, 25, 8, 12]);
        }
    });
}

// Campo com lista de sugestões (colaborador e loja): setas, Enter, Esc e clique
function autocompletar<T>(inputId: string, proximoId: string, itens: () => T[], texto: (x: T) => string, chave: (x: T) => string): void {
    const input = document.getElementById(inputId) as HTMLInputElement;
    const dd = document.getElementById(`${inputId}Dropdown`) as HTMLElement;
    let lista: T[] = [];
    let marcado = -1;
    const fechar = () => { dd.classList.add('hidden'); dd.innerHTML = ''; marcado = -1; };
    const selecionar = (x: T) => {
        input.value = texto(x);
        input.dataset.selectedId = chave(x);
        fechar();
        (document.getElementById(proximoId) as HTMLElement).focus();
    };
    const marcar = (i: number) => {
        marcado = i;
        dd.querySelectorAll('[data-index]').forEach((el, k) => {
            el.classList.toggle('bg-zinc-100', k === i);
            el.classList.toggle('dark:bg-zinc-800', k === i);
        });
    };

    input.addEventListener('input', () => {
        input.dataset.selectedId = '';
        const termo = input.value.toLowerCase();
        lista = termo ? itens().filter(x => texto(x).toLowerCase().includes(termo)) : [];
        if (!lista.length) return fechar();
        dd.innerHTML = lista.map((x, i) =>
            `<div class="cursor-pointer px-3 py-2 text-sm text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800" data-index="${i}">${esc(texto(x))}</div>`
        ).join('');
        dd.classList.remove('hidden');
        marcado = -1;
    });

    input.addEventListener('keydown', (e: KeyboardEvent) => {
        if (dd.classList.contains('hidden')) return;
        if (e.key === 'ArrowDown') { e.preventDefault(); marcar(Math.min(marcado + 1, lista.length - 1)); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); marcar(Math.max(marcado - 1, -1)); }
        else if (e.key === 'Enter' && marcado >= 0) { e.preventDefault(); e.stopImmediatePropagation(); selecionar(lista[marcado]); }
        else if (e.key === 'Escape') fechar();
    });

    input.addEventListener('blur', () => setTimeout(fechar, 200));

    dd.addEventListener('mousedown', (e: MouseEvent) => {
        const el = (e.target as HTMLElement).closest<HTMLElement>('[data-index]');
        if (!el) return;
        e.preventDefault(); // mantém o foco sob controle: vai para o próximo campo
        selecionar(lista[Number(el.dataset.index)]);
    });
}

export const setupOcAutocomplete = () =>
    autocompletar<Separador>('ocSeparador', 'ocMotivo', () => E.separadores, s => `${s.user} - ${s.nome}`, s => s.id);

export const setupOcLojaAutocomplete = () =>
    autocompletar<Loja>('ocLoja', 'ocNFe', () => E.lojas, l => `${l.numero} - ${l.nome}`, l => l.numero);

function fecharSugestoes(): void {
    document.querySelectorAll('#ocSeparadorDropdown, #ocLojaDropdown').forEach(dd => { dd.classList.add('hidden'); dd.innerHTML = ''; });
}

export function setupEnterNavigation(): void {
    const fields = ['ocMotivo', 'ocLoja', 'ocNFe', 'ocChamado', 'ocEan', 'ocVolume', 'ocValor', 'ocData'];
    fields.forEach((id, index) => {
        const element = document.getElementById(id);
        if (element) {
            element.addEventListener('keydown', (e: Event) => {
                const ke = e as KeyboardEvent;
                if (ke.key === 'Enter') {
                    ke.preventDefault();
                    if (id === 'ocData') lancarOcorrencia();
                    else {
                        const nextField = document.getElementById(fields[index + 1]);
                        if (nextField) nextField.focus();
                    }
                }
            });
        }
    });
}

export function configurarAutoPrecoEan(): void {
    const eanInput = document.getElementById('ocEan') as HTMLInputElement;
    const volInput = document.getElementById('ocVolume') as HTMLInputElement;
    const valInput = document.getElementById('ocValor') as HTMLInputElement;
    function recalcularValor(): void {
        const ean = eanInput.value.trim();
        const vol = volInput.value.trim();
        const unitario = E.precosEan[ean];
        // EAN sem preço importado: não apaga o valor digitado à mão
        if (unitario != null) valInput.value = (vol !== '' ? unitario * (parseInt(vol, 10) || 0) : unitario).toFixed(2);
    }

    eanInput.addEventListener('input', () => {
        if (eanInput.dataset.multiEan) {
            eanInput.removeAttribute('data-multi-ean');
            atualizarVisibilidadeLimparMultiEan();
        }
        recalcularValor();
    });
    eanInput.addEventListener('blur', recalcularValor);
    volInput.addEventListener('input', recalcularValor);
}

export function abrirModalMultiEan(): void {
    (document.getElementById('multiEanModalOverlay') as HTMLElement).style.display = 'block';
    renderMultiEanList();
}

export function fecharModalMultiEan(): void {
    (document.getElementById('multiEanModalOverlay') as HTMLElement).style.display = 'none';
}

function renderMultiEanList(): void {
    const container = document.getElementById('multiEanList') as HTMLElement;
    const items = obterMultiEanItems();
    if (items.length === 0) {
        container.innerHTML = '<p class="py-8 text-center text-sm text-zinc-500 dark:text-zinc-400">Nenhum EAN ainda. Use “Adicionar EAN” para incluir o primeiro.</p>';
        return;
    }
    container.innerHTML = items.map((item, index) => `
        <div class="grid grid-cols-[1.25rem_1fr_4.5rem_6rem_2rem] items-end gap-2">
            <span class="pb-2.5 text-right text-xs font-semibold tabular-nums text-zinc-400">${index + 1}</span>
            <div>
                <label for="multiEan${index}" class="field-label">EAN</label>
                <input id="multiEan${index}" type="text" value="${esc(item.ean)}" data-idx="${index}" data-field="ean" class="multi-ean-input field">
            </div>
            <div>
                <label for="multiVol${index}" class="field-label">Vol.</label>
                <input id="multiVol${index}" type="number" value="${item.volume}" data-idx="${index}" data-field="volume" placeholder="0" min="0" class="multi-ean-vol field">
            </div>
            <div>
                <label for="multiValor${index}" class="field-label">Valor</label>
                <input id="multiValor${index}" type="number" value="${item.valor}" data-idx="${index}" data-field="valor" placeholder="0,00" min="0" step="0.01" class="multi-ean-valor field">
            </div>
            <button type="button" onclick="removerItemMultiEan(${index})" class="btn-icon is-danger mb-1" title="Remover" aria-label="Remover EAN ${index + 1}">${ICONE.fechar}</button>
        </div>
    `).join('');

    function recalcularEan(idx: number): void {
        const items = obterMultiEanItems();
        const eanInput = container.querySelector<HTMLInputElement>(`.multi-ean-input[data-idx="${idx}"]`);
        const volInput = container.querySelector<HTMLInputElement>(`.multi-ean-vol[data-idx="${idx}"]`);
        const valInput = container.querySelector<HTMLInputElement>(`.multi-ean-valor[data-idx="${idx}"]`);
        if (!eanInput || !valInput) return;
        const ean = eanInput.value.trim();
        const vol = parseFloat(volInput?.value || '0') || 0;
        items[idx].ean = ean;
        items[idx].volume = vol;
        const unitario = E.precosEan[ean];
        // com preço importado calcula; sem ele vale o que foi digitado no campo Valor
        if (unitario != null) valInput.value = (vol > 0 ? unitario * vol : unitario).toFixed(2);
        items[idx].valor = parseFloat(valInput.value) || 0;
        salvarMultiEanItems(items);
    }

    container.querySelectorAll<HTMLInputElement>('.multi-ean-input, .multi-ean-vol, .multi-ean-valor').forEach(input => {
        input.addEventListener('input', () => recalcularEan(Number(input.dataset.idx)));
    });
}

function obterMultiEanItems(): MultiEanItem[] {
    try {
        const raw = (document.getElementById('ocEan') as HTMLInputElement).dataset.multiEan;
        return raw ? JSON.parse(raw) : [];
    } catch { return []; }
}

function salvarMultiEanItems(items: MultiEanItem[]): void {
    (document.getElementById('ocEan') as HTMLInputElement).dataset.multiEan = JSON.stringify(items);
}

export function adicionarItemMultiEan(): void {
    const items = obterMultiEanItems();
    items.push({ ean: '', volume: 0, valor: 0 });
    salvarMultiEanItems(items);
    renderMultiEanList();
    const inputs = document.querySelectorAll<HTMLInputElement>('#multiEanList input[data-field="ean"]');
    if (inputs.length) setTimeout(() => inputs[inputs.length - 1].focus(), 50);
}

export function removerItemMultiEan(index: number): void {
    const items = obterMultiEanItems();
    items.splice(index, 1);
    salvarMultiEanItems(items);
    renderMultiEanList();
}

export function atualizarVisibilidadeLimparMultiEan(): void {
    const btn = document.getElementById('btnLimparMultiEan') as HTMLElement;
    const eanInput = document.getElementById('ocEan') as HTMLInputElement;
    btn.classList.toggle('hidden', !eanInput.dataset.multiEan);
}

export function limparMultiEan(): void {
    const eanInput = document.getElementById('ocEan') as HTMLInputElement;
    delete eanInput.dataset.multiEan;
    eanInput.value = '';
    (document.getElementById('ocVolume') as HTMLInputElement).value = '';
    (document.getElementById('ocValor') as HTMLInputElement).value = '';
    atualizarVisibilidadeLimparMultiEan();
    eanInput.focus();
}

export function confirmarMultiEan(): void {
    const items = obterMultiEanItems().filter(item => item.ean.trim() !== '');
    if (items.length === 0) {
        showToast('Adicione pelo menos um EAN válido!');
        return;
    }
    const totalValor = items.reduce((sum, item) => sum + item.valor, 0);
    const totalVolume = items.reduce((sum, item) => sum + item.volume, 0);
    (document.getElementById('ocEan') as HTMLInputElement).value = 'Múltiplos EANs';
    (document.getElementById('ocVolume') as HTMLInputElement).value = totalVolume > 0 ? String(totalVolume) : '';
    (document.getElementById('ocValor') as HTMLInputElement).value = totalValor > 0 ? totalValor.toFixed(2) : '';
    salvarMultiEanItems(items);
    fecharModalMultiEan();
    atualizarVisibilidadeLimparMultiEan();
    showToast(`Múltiplos EANs registrados: ${items.length} itens`);
}

export function alternarAbaRanking(aba: typeof E.abaAtiva): void {
    E.abaAtiva = aba;
    const tabOcorr = document.getElementById('tabOcorrencias') as HTMLElement;
    const tabValor = document.getElementById('tabValor') as HTMLElement;
    const tabChamados = document.getElementById('tabChamados') as HTMLElement;
    const contentOcorr = document.getElementById('rankOcorrenciasContent') as HTMLElement;
    const contentValor = document.getElementById('rankValorContent') as HTMLElement;
    const contentChamados = document.getElementById('rankChamadosContent') as HTMLElement;

    tabOcorr.setAttribute('aria-pressed', String(aba === 'ocorrencias'));
    tabValor.setAttribute('aria-pressed', String(aba === 'valor'));
    tabChamados.setAttribute('aria-pressed', String(aba === 'chamados'));

    contentOcorr.classList.toggle('hidden', aba !== 'ocorrencias');
    contentValor.classList.toggle('hidden', aba !== 'valor');
    contentChamados.classList.toggle('hidden', aba !== 'chamados');
    document.getElementById('tabProdutos')!.setAttribute('aria-pressed', String(aba === 'produtos'));
    document.getElementById('rankProdutosContent')!.classList.toggle('hidden', aba !== 'produtos');
}
