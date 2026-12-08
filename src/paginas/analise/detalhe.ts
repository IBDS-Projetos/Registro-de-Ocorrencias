import { ocorrenciasFiltradas } from '../../lib/dados';
import { pillMotivo } from '../../lib/motivos';
import type { Ocorrencia } from '../../lib/tipos';
import { ICONE, brl, ehCelular, esc, inteiro } from '../../lib/ui';
import { irPara } from '../../roteador';
import { renderRegistros } from '../registros/registros';

// ===== Card de detalhes: abre ao clicar numa barra ou fatia da Análise =====
export type Dimensao = 'loja' | 'colaborador' | 'motivo' | 'periodo';

interface Detalhe {
    titulo: string;
    rotulo: string;         // o que foi clicado: Loja, Colaborador...
    lista: Ocorrencia[];    // ocorrências do item clicado
    total: number;          // ocorrências do período, para a participação
    dimensao: Dimensao;
    busca?: string;         // termo para abrir em Registros
}

let buscaAtual = '';
let pronto = false;

const card = () => document.getElementById('detalheAnalise') as HTMLElement;

function maiores(lista: Ocorrencia[], chave: (o: Ocorrencia) => string, n: number): [string, number][] {
    const cont: Record<string, number> = {};
    lista.forEach(o => { cont[chave(o)] = (cont[chave(o)] || 0) + 1; });
    return Object.entries(cont).sort((a, b) => b[1] - a[1]).slice(0, n);
}

export function fecharDetalhe(): void {
    card()?.classList.add('hidden');
}

function prepararFechamento(): void {
    if (pronto) return;
    pronto = true;
    const fora = (e: Event) => {
        const alvo = e.target as Node;
        // clique no gráfico é decidido pelo próprio gráfico (abre outro item ou fecha)
        if (card().contains(alvo) || (alvo instanceof HTMLCanvasElement && alvo.closest('#secAnalise'))) return;
        fecharDetalhe();
    };
    document.addEventListener('click', fora);
    document.addEventListener('scroll', fora, true);
    window.addEventListener('resize', fecharDetalhe);
    document.addEventListener('keydown', e => { if (e.key === 'Escape') fecharDetalhe(); });
}

export function abrirDetalhe(evento: MouseEvent, d: Detalhe): void {
    prepararFechamento();
    buscaAtual = d.busca || '';
    const { lista } = d;
    const valor = lista.reduce((s, o) => s + (o.valor || 0), 0);
    const volume = lista.reduce((s, o) => s + (o.volume || 0), 0);
    const parte = d.total ? Math.round((lista.length / d.total) * 100) : 0;
    const outra = d.dimensao === 'colaborador'
        ? { titulo: 'Lojas com mais ocorrências', chave: (o: Ocorrencia) => o.loja }
        : { titulo: 'Colaboradores com mais ocorrências', chave: (o: Ocorrencia) => o.nome };
    const titulo = 'text-xs font-semibold text-zinc-500 dark:text-zinc-400';

    const el = card();
    el.innerHTML = `
        <div class="flex items-start justify-between gap-3 border-b border-zinc-100 px-4 py-3 dark:border-zinc-800">
            <div class="min-w-0">
                <p class="text-xs text-zinc-500 dark:text-zinc-400">${d.rotulo} · ${parte}% das ocorrências do período</p>
                <h4 class="mt-0.5 truncate text-sm font-bold text-zinc-900 dark:text-zinc-100" title="${esc(d.titulo)}">${esc(d.titulo)}</h4>
            </div>
            <button type="button" onclick="fecharDetalhe()" class="btn-icon -mr-1.5 -mt-1 shrink-0" title="Fechar" aria-label="Fechar detalhes">${ICONE.fechar}</button>
        </div>
        <dl class="grid grid-cols-3 divide-x divide-zinc-100 border-b border-zinc-100 dark:divide-zinc-800 dark:border-zinc-800">
            ${[['Ocorrências', inteiro(lista.length)], ['Valor', brl(valor)], ['Volume', `${inteiro(volume)} un.`]].map(([k, v]) => `
            <div class="min-w-0 px-3 py-2.5">
                <dt class="text-xs text-zinc-500 dark:text-zinc-400">${k}</dt>
                <dd class="mt-0.5 truncate text-sm font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">${v}</dd>
            </div>`).join('')}
        </dl>
        <div class="flex flex-col gap-3 px-4 py-3">
            ${d.dimensao === 'motivo' ? '' : `
            <div>
                <p class="${titulo}">Por motivo</p>
                <div class="mt-1.5 flex flex-wrap gap-x-3 gap-y-1.5">${maiores(lista, o => o.motivo, 99).map(([m, q]) =>
                    `<span class="inline-flex items-center gap-1.5">${pillMotivo(m)}<span class="text-xs font-semibold tabular-nums text-zinc-600 dark:text-zinc-300">${inteiro(q)}</span></span>`).join('')}
                </div>
            </div>`}
            <div>
                <p class="${titulo}">${outra.titulo}</p>
                <ol class="mt-1">${maiores(lista, outra.chave, 3).map(([nome, q], i) => `
                    <li class="flex items-baseline gap-2 py-0.5 text-sm">
                        <span class="w-3 shrink-0 text-right text-xs tabular-nums text-zinc-400">${i + 1}</span>
                        <span class="min-w-0 flex-1 truncate text-zinc-700 dark:text-zinc-200">${esc(nome)}</span>
                        <span class="shrink-0 font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">${inteiro(q)}</span>
                    </li>`).join('')}
                </ol>
            </div>
        </div>
        ${d.busca ? `
        <div class="border-t border-zinc-100 px-4 py-2.5 dark:border-zinc-800">
            <button type="button" onclick="verNosRegistros()" class="btn-secondary w-full justify-center">Ver nos registros</button>
        </div>` : ''}`;

    el.classList.remove('hidden');
    if (ehCelular()) {
        // no celular vira uma folha presa embaixo da tela
        Object.assign(el.style, { left: '8px', right: '8px', bottom: '8px', top: '', width: 'auto' });
    } else {
        Object.assign(el.style, { right: '', bottom: '', width: '' });
        const { offsetWidth: w, offsetHeight: h } = el;
        // ao lado do clique; vira para a esquerda quando não cabe
        const x = evento.clientX + 16 + w > innerWidth - 8 ? evento.clientX - w - 16 : evento.clientX + 16;
        const y = Math.min(Math.max(8, evento.clientY - 24), innerHeight - h - 8);
        Object.assign(el.style, { left: `${Math.max(8, x)}px`, top: `${y}px` });
    }
    el.focus({ preventScroll: true });
}

export function verNosRegistros(): void {
    fecharDetalhe();
    (document.getElementById('buscaHistorico') as HTMLInputElement).value = buscaAtual;
    irPara('registros');
    renderRegistros(ocorrenciasFiltradas());
}
