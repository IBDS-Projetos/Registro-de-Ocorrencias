import { Chart, BarController, BarElement, CategoryScale, LinearScale, Tooltip, Legend, ArcElement, DoughnutController, type ActiveElement, type ChartEvent } from 'chart.js';
import { abrirDetalhe, fecharDetalhe, type Dimensao } from './detalhe';
import { COR } from '../../lib/cores';
import { ocorrenciasFiltradas } from '../../lib/dados';
import { E } from '../../lib/estado';
import { corMotivo, nomesMotivos } from '../../lib/motivos';
import type { Ocorrencia } from '../../lib/tipos';
import { brl, curto, esc, estadoVazio, inteiro, observadores, observarTamanho } from '../../lib/ui';
import { paginaAtual } from '../../roteador';

Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip, Legend, ArcElement, DoughnutController);

Chart.defaults.font.family = '"IBM Plex Sans", system-ui, sans-serif';

// ===== ANÁLISE: KPIs e gráficos no estilo do Dashboard (src/lib/charts.js de lá) =====
const graficos = new Map<string, Chart>();

const formatoRotulo = new WeakMap<Chart, (v: number) => string>();

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

function paleta() {
    const dark = document.documentElement.classList.contains('dark');
    return { grade: dark ? '#222f3c' : '#e9eef3', texto: dark ? COR.zinc400 : COR.zinc500, valor: dark ? '#e9eef3' : '#172431', borda: dark ? '#172431' : '#fff' };
}

// valores escritos nas barras e fatias, como no Dashboard
const rotulosValor = {
    id: 'rotulosValor',
    afterDatasetsDraw(chart: Chart) {
        const fmt = formatoRotulo.get(chart);
        if (!fmt) return;
        const { ctx } = chart;
        ctx.save();
        ctx.font = '600 11px "IBM Plex Sans", sans-serif';
        chart.data.datasets.forEach((ds, di) => {
            const meta = chart.getDatasetMeta(di);
            const dados = ds.data as number[];
            if (meta.type === 'doughnut') {
                const total = dados.reduce((a, b) => a + b, 0);
                ctx.fillStyle = '#fff';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                meta.data.forEach((el, i) => {
                    if (!total || dados[i] / total < 0.06) return;
                    const arc = el as unknown as ArcElement;
                    const ang = (arc.startAngle + arc.endAngle) / 2;
                    const r = (arc.innerRadius + arc.outerRadius) / 2;
                    ctx.fillText(`${Math.round((dados[i] / total) * 100)}%`, arc.x + Math.cos(ang) * r, arc.y + Math.sin(ang) * r);
                });
                return;
            }
            const horizontal = chart.options.indexAxis === 'y';
            // muitas barras em pé: os números se sobrepõem, fica só o tooltip
            if (!horizontal && meta.data.length > 31) return;
            ctx.fillStyle = paleta().valor;
            meta.data.forEach((el, i) => {
                const v = dados[i];
                if (!v) return;
                const bar = el as unknown as BarElement;
                if (horizontal) {
                    ctx.textAlign = 'left';
                    ctx.textBaseline = 'middle';
                    ctx.fillText(fmt(v), bar.x + 6, bar.y);
                } else {
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'bottom';
                    ctx.fillText(fmt(v), bar.x, bar.y - 4);
                }
            });
        });
        ctx.restore();
    },
};

Chart.register(rotulosValor);

const dicaGrafico = {
    backgroundColor: '#0e151c', titleColor: '#fff', bodyColor: '#fff', padding: 12, cornerRadius: 8, displayColors: false,
};

type AoClicar = (i: number, e: MouseEvent) => void;

// clique numa barra/fatia abre o card de detalhes; no vazio, fecha
const cliques = (aoClicar?: AoClicar) => aoClicar ? {
    onClick: (evt: ChartEvent, els: ActiveElement[]) => (els.length ? aoClicar(els[0].index, evt.native as MouseEvent) : fecharDetalhe()),
    onHover: (evt: ChartEvent, els: ActiveElement[]) => { (evt.native?.target as HTMLElement).style.cursor = els.length ? 'pointer' : ''; },
} : {};

function graficoBarras(id: string, labels: string[], valores: number[], o: { horizontal?: boolean; cor?: string; fmt?: (v: number) => string; max?: number; aoClicar?: AoClicar } = {}): Chart | null {
    const canvas = document.getElementById(id) as HTMLCanvasElement | null;
    if (!canvas) return null;
    const p = paleta();
    const fmt = o.fmt || inteiro;
    const h = !!o.horizontal;
    const cor = o.cor || COR.accent;
    const eixoCategoria = { grid: { display: false }, border: { display: false }, ticks: { color: p.texto, font: { size: 11 }, autoSkip: !h, maxRotation: 0 } };
    const eixoValor = { beginAtZero: true, grace: '12%', max: o.max, grid: { color: p.grade }, border: { display: false }, ticks: { display: false } };
    const chart = new Chart(canvas, {
        type: 'bar',
        data: {
            labels,
            datasets: [{ data: valores, backgroundColor: cor, hoverBackgroundColor: cor === COR.accent ? COR.accentHover : cor, borderRadius: 6, barPercentage: 0.65, maxBarThickness: 32 }],
        },
        options: {
            indexAxis: h ? 'y' : 'x',
            // a linha inteira responde (tooltip e clique), não só a barra
            interaction: { mode: 'index', intersect: false, axis: h ? 'y' : 'x' },
            ...cliques(o.aoClicar),
            responsive: true,
            maintainAspectRatio: false,
            layout: { padding: h ? { right: 84 } : { top: 22 } },
            plugins: {
                legend: { display: false },
                tooltip: { ...dicaGrafico, callbacks: { label: (c) => fmt(Number(h ? c.parsed.x : c.parsed.y)) } },
            },
            scales: h ? { y: eixoCategoria, x: eixoValor } : { x: eixoCategoria, y: eixoValor },
        },
    });
    formatoRotulo.set(chart, fmt);
    graficos.set(id, chart);
    return chart;
}

// Ranking em barras com todos os itens do período: o canvas fica parado (sticky) e só
// desenha as barras da janela visível; o espaçador dá a altura de rolagem da lista inteira
const ALTURA_BARRA = 30;

function barrasVirtuais(id: string, pares: [string, number][], o: { cor?: string; fmt?: (v: number) => string; aoClicar?: (chave: string, e: MouseEvent) => void } = {}): void {
    const canvas = document.getElementById(id) as HTMLCanvasElement | null;
    const box = canvas?.closest('.chart-box') as HTMLElement | null;
    const espaco = box?.querySelector('.chart-spacer') as HTMLElement | null;
    if (!canvas || !box || !espaco) return;
    const visiveis = () => Math.max(1, Math.floor(box.clientHeight / ALTURA_BARRA));
    let ini = 0; // primeiro item desenhado: o índice da barra clicada conta a partir dele
    const janela = () => {
        const n = visiveis();
        ini = Math.min(Math.round(box.scrollTop / ALTURA_BARRA), Math.max(0, pares.length - n));
        return pares.slice(ini, ini + n).map(([nome, v], k) => [`${ini + k + 1}. ${curto(nome)}`, v] as [string, number]);
    };
    box.scrollTop = 0;
    espaco.style.height = `${Math.max(0, pares.length * ALTURA_BARRA - box.clientHeight)}px`;
    const inicio = janela();
    // eixo fixo no maior valor: as barras não mudam de escala ao rolar
    const chart = graficoBarras(id, inicio.map(p => p[0]), inicio.map(p => p[1]), {
        ...o, horizontal: true, max: (pares[0]?.[1] || 1) * 1.02,
        aoClicar: o.aoClicar && ((i, e) => o.aoClicar!(pares[ini + i][0], e)),
    });
    if (!chart) return;
    let quadro = 0;
    const atualizar = () => {
        quadro = 0;
        espaco.style.height = `${Math.max(0, pares.length * ALTURA_BARRA - box.clientHeight)}px`;
        const j = janela();
        chart.data.labels = j.map(p => p[0]);
        chart.data.datasets[0].data = j.map(p => p[1]);
        chart.update('none');
    };
    box.onscroll = () => { if (!quadro) quadro = requestAnimationFrame(atualizar); };
    observarTamanho(box, atualizar);
}

function somarPor(lista: Ocorrencia[], chave: (o: Ocorrencia) => string, valor: (o: Ocorrencia) => number = () => 1): [string, number][] {
    const acc: Record<string, number> = {};
    lista.forEach(o => { const k = chave(o); acc[k] = (acc[k] || 0) + valor(o); });
    return Object.entries(acc).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
}

// Dias do período (ou meses, acima de 2 meses), com zero nos dias sem ocorrência
function serieTemporal(lista: Ocorrencia[]): { labels: string[]; valores: number[]; chaves: string[] } {
    const datas = lista.map(o => o.data).sort();
    let ini = (document.getElementById('rankDataInicio') as HTMLInputElement).value || datas[0];
    let fim = (document.getElementById('rankDataFim') as HTMLInputElement).value || datas[datas.length - 1];
    if (!ini || !fim) return { labels: [], valores: [], chaves: [] };
    if (ini > fim) [ini, fim] = [fim, ini];
    const d0 = new Date(`${ini}T00:00:00`);
    const d1 = new Date(`${fim}T00:00:00`);
    const porMes = (d1.getTime() - d0.getTime()) / 86400000 > 62;
    const chave = (iso: string) => (porMes ? iso.slice(0, 7) : iso);
    const cont: Record<string, number> = {};
    lista.forEach(o => { cont[chave(o.data)] = (cont[chave(o.data)] || 0) + 1; });
    const labels: string[] = [];
    const valores: number[] = [];
    const chaves: string[] = [];
    const c = new Date(d0);
    if (porMes) c.setDate(1);
    for (let i = 0; c <= d1 && i < 400; i++) {
        const iso = `${c.getFullYear()}-${String(c.getMonth() + 1).padStart(2, '0')}-${String(c.getDate()).padStart(2, '0')}`;
        labels.push(porMes ? `${MESES[c.getMonth()]}/${String(c.getFullYear()).slice(2)}` : `${iso.slice(8)}/${iso.slice(5, 7)}`);
        valores.push(cont[chave(iso)] || 0);
        chaves.push(chave(iso));
        if (porMes) c.setMonth(c.getMonth() + 1); else c.setDate(c.getDate() + 1);
    }
    return { labels, valores, chaves };
}

export function renderAnalise(lista: Ocorrencia[]): void {
    const total = lista.length;
    const comValor = lista.filter(o => o.valor != null);
    const valorTotal = comValor.reduce((s, o) => s + (o.valor || 0), 0);
    const volume = lista.reduce((s, o) => s + (o.volume || 0), 0);
    const colabs = new Set(lista.map(o => o.user)).size;
    const lojasAfetadas = new Set(lista.map(o => o.loja)).size;
    const chamados = new Set(lista.filter(o => o.chamado).map(o => o.chamado)).size;
    const kpis = [
        { label: 'Ocorrências', valor: inteiro(total), sub: 'No período filtrado' },
        { label: 'Valor total', valor: brl(valorTotal), sub: comValor.length ? `Média de ${brl(valorTotal / comValor.length)} por ocorrência` : 'Nenhuma com valor informado' },
        { label: 'Volume', valor: `${inteiro(volume)} un.`, sub: 'Itens afetados' },
        { label: 'Colaboradores', valor: inteiro(colabs), sub: `De ${inteiro(E.separadores.length)} cadastrados` },
        { label: 'Lojas', valor: inteiro(lojasAfetadas), sub: `De ${inteiro(E.lojas.length)} cadastradas` },
        { label: 'Chamados', valor: inteiro(chamados), sub: 'Números de chamado distintos' },
    ];
    (document.getElementById('kpisAnalise') as HTMLElement).innerHTML = kpis.map(k => `
        <div class="flex min-h-[96px] flex-col items-start justify-between px-4 py-3">
            <span class="text-sm font-medium leading-tight text-zinc-500 dark:text-zinc-400">${k.label}</span>
            <strong class="mt-2.5 block text-[1.375rem] font-medium leading-tight tabular-nums text-zinc-900 dark:text-zinc-100">${k.valor}</strong>
            <small class="mt-0.5 block text-xs text-zinc-500 dark:text-zinc-400">${k.sub}</small>
        </div>`).join('');

    const vazia = document.getElementById('analiseVazia') as HTMLElement;
    vazia.classList.toggle('hidden', total > 0);
    vazia.innerHTML = total ? '' : estadoVazio('Nenhuma ocorrência no período', 'Mude as datas no topo da página para ver a análise.');
    (document.getElementById('analiseGraficos') as HTMLElement).classList.toggle('hidden', !total);

    const somas: Record<string, { qtd: number; valor: number }> = {};
    lista.forEach(o => { const s = (somas[o.motivo] ??= { qtd: 0, valor: 0 }); s.qtd++; s.valor += o.valor || 0; });
    const porMotivo = nomesMotivos(lista).map(m => ({ m, qtd: somas[m]?.qtd || 0, valor: somas[m]?.valor || 0 }));
    (document.getElementById('listaMotivos') as HTMLElement).innerHTML = porMotivo.map(x => `
        <li class="grid grid-cols-[0.625rem_minmax(0,1fr)_auto_2.25rem_minmax(5.5rem,auto)] items-center gap-x-2.5 border-b border-zinc-100 py-1.5 text-sm last:border-0 dark:border-zinc-800">
            <span class="h-2.5 w-2.5 rounded-full" style="background:${esc(corMotivo(x.m))}" aria-hidden="true"></span>
            <span class="truncate font-medium text-zinc-700 dark:text-zinc-200" title="${esc(x.m)}">${esc(x.m)}</span>
            <span class="text-right font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">${inteiro(x.qtd)}</span>
            <span class="text-right text-xs tabular-nums text-zinc-400">${total ? Math.round((x.qtd / total) * 100) : 0}%</span>
            <span class="text-right tabular-nums text-zinc-600 dark:text-zinc-300">${brl(x.valor)}</span>
        </li>`).join('');
}

export function renderCharts(filtradas: Ocorrencia[]): void {
    fecharDetalhe();
    graficos.forEach(g => g.destroy());
    graficos.clear();
    document.querySelectorAll<HTMLElement>('.chart-box.is-virtual').forEach(b => { b.onscroll = null; observadores.get(b)?.disconnect(); });
    // o Chart.js não mede canvas escondido: só desenha com a página Análise aberta
    if (paginaAtual() !== 'analise' || !filtradas.length) return;
    const p = paleta();

    const total = filtradas.length;
    const detalhe = (e: MouseEvent, dimensao: Dimensao, rotulo: string, titulo: string, lista: Ocorrencia[], busca?: string) =>
        abrirDetalhe(e, { dimensao, rotulo, titulo, lista, total, busca });
    const porLoja = (loja: string, e: MouseEvent) => detalhe(e, 'loja', 'Loja', loja, filtradas.filter(o => o.loja === loja), loja);
    const porColaborador = (nome: string, e: MouseEvent) => detalhe(e, 'colaborador', 'Colaborador', nome, filtradas.filter(o => o.nome === nome), nome);

    const serie = serieTemporal(filtradas);
    graficoBarras('chartEvolucao', serie.labels, serie.valores, {
        fmt: inteiro,
        aoClicar: (i, e) => {
            const [a, m, d] = serie.chaves[i].split('-');
            detalhe(e, 'periodo', d ? 'Dia' : 'Mês', d ? `${d}/${m}/${a}` : `${MESES[Number(m) - 1]}/${a}`, filtradas.filter(o => o.data.startsWith(serie.chaves[i])));
        },
    });

    const pizza = document.getElementById('chartPizzaMotivos') as HTMLCanvasElement | null;
    const mot = somarPor(filtradas, o => o.motivo);
    if (pizza && mot.length) {
        const chart = new Chart(pizza, {
            type: 'doughnut',
            data: {
                labels: mot.map(m => m[0]),
                datasets: [{ data: mot.map(m => m[1]), backgroundColor: mot.map(m => corMotivo(m[0])), borderColor: p.borda, borderWidth: 2, hoverOffset: 4 }],
            },
            options: {
                cutout: '58%',
                ...cliques((i, e) => detalhe(e, 'motivo', 'Motivo', mot[i][0], filtradas.filter(o => o.motivo === mot[i][0]), mot[i][0])),
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        ...dicaGrafico,
                        callbacks: {
                            label: (c) => {
                                const soma = (c.dataset.data as number[]).reduce((a, b) => a + b, 0);
                                return `${c.label}: ${inteiro(Number(c.parsed))} (${Math.round((Number(c.parsed) / soma) * 100)}%)`;
                            },
                        },
                    },
                },
            },
        });
        formatoRotulo.set(chart, inteiro);
        graficos.set('chartPizzaMotivos', chart);
    }

    // todos os itens que tiveram ocorrência no período do filtro
    barrasVirtuais('chartBarrasLojas', somarPor(filtradas, o => o.loja), { aoClicar: porLoja });

    const porVolume = E.modoSeparadores === 'volume';
    barrasVirtuais('chartBarrasSeparadores', somarPor(filtradas, o => o.nome, porVolume ? o => o.volume || 0 : undefined), {
        cor: porVolume ? COR.accent : COR.zinc600, fmt: porVolume ? v => `${inteiro(v)} un.` : inteiro, aoClicar: porColaborador,
    });

    barrasVirtuais('chartBarrasValorSeparadores', somarPor(filtradas, o => o.nome, o => o.valor || 0), { cor: COR.good, fmt: brl, aoClicar: porColaborador });
    barrasVirtuais('chartValorLojas', somarPor(filtradas, o => o.loja, o => o.valor || 0), { cor: COR.good, fmt: brl, aoClicar: porLoja });
}

export async function downloadChartPptx(canvasId: string): Promise<void> {
    const canvas = document.getElementById(canvasId) as HTMLCanvasElement;
    if (!canvas) return;
    const imgData = canvas.toDataURL('image/png');
    // PptxGenJS só é baixado quando alguém exporta um gráfico
    const { default: PptxGenJS } = await import('pptxgenjs');
    const pptx = new PptxGenJS();
    pptx.defineLayout({ name: 'WIDE', width: 10, height: 5.625 });
    pptx.layout = 'WIDE';
    const slide = pptx.addSlide();
    slide.addImage({ data: imgData, x: 0.3, y: 0.3, w: 9.4, h: 5.025 });
    pptx.writeFile({ fileName: `${canvasId}.pptx` });
}

export function toggleFullscreen(elementId: string): void {
    const el = document.getElementById(elementId);
    if (!el) return;
    el.classList.toggle('fs-open');
    updateFsIcons();
    requestAnimationFrame(() => {
        const canvas = el.querySelector('canvas');
        if (canvas) Chart.getChart(canvas)?.resize();
    });
}

function updateFsIcons(): void {
    document.querySelectorAll<HTMLElement>('[data-fs-btn]').forEach(btn => {
        const w = btn.closest('.chart-wrapper');
        btn.innerHTML = w?.classList.contains('fs-open')
            ? '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>'
            : '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 3H5a2 2 0 00-2 2v3m18 0V5a2 2 0 00-2-2h-3m0 18h3a2 2 0 002-2v-3M3 16v3a2 2 0 002 2h3"/></svg>';
    });
}

export function toggleModoSeparadores(): void {
    E.modoSeparadores = E.modoSeparadores === 'volume' ? 'ocorrencias' : 'volume';
    const btn = document.querySelector('[onclick="toggleModoSeparadores()"]') as HTMLElement;
    if (btn) btn.textContent = E.modoSeparadores === 'volume' ? 'Volume' : 'Ocorrências';
    renderCharts(ocorrenciasFiltradas());
}
