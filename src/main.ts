import './styles.css';
import { createClient } from '@supabase/supabase-js';
import * as XLSX from 'xlsx';
import PptxGenJS from 'pptxgenjs';
import { Chart, BarController, BarElement, CategoryScale, LinearScale, Tooltip, Legend, ArcElement, DoughnutController } from 'chart.js';

Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip, Legend, ArcElement, DoughnutController);

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

if (!supabaseUrl || !supabaseKey) {
    const missing: string[] = [];
    if (!supabaseUrl) missing.push('VITE_SUPABASE_URL');
    if (!supabaseKey) missing.push('VITE_SUPABASE_ANON_KEY');
    document.body.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:center;height:100vh;font-family:sans-serif;flex-direction:column;gap:1.2rem;background:#0f172a;color:#f8fafc;padding:2rem">
        <h2 style="font-size:1.4rem;font-weight:bold;margin:0">⚙️ Variável(is) de ambiente não encontrada(s)</h2>
        <div style="background:#1e293b;border:1px solid #334155;border-radius:8px;padding:1.2rem;max-width:520px;width:100%">
            <p style="color:#f87171;margin:0 0 .8rem;font-size:.95rem">Faltando: <strong>${missing.join(', ')}</strong></p>
            <ol style="color:#cbd5e1;font-size:.88rem;line-height:1.8;margin:0;padding-left:1.2rem">
                <li>O arquivo <code style="background:#0f172a;padding:1px 5px;border-radius:3px">.env</code> deve existir na raiz do projeto</li>
                <li>Conteúdo esperado:<br><pre style="background:#0f172a;padding:.6rem;border-radius:4px;margin:.4rem 0 0;font-size:.82rem">VITE_SUPABASE_URL=https://xxx.supabase.co\nVITE_SUPABASE_ANON_KEY=eyJhbGci...</pre></li>
                <li>Após salvar o <code style="background:#0f172a;padding:1px 5px;border-radius:3px">.env</code>, reinicie o servidor com <code style="background:#0f172a;padding:1px 5px;border-radius:3px">npm run dev</code></li>
            </ol>
        </div>
    </div>`;
    throw new Error(`Variáveis de ambiente faltando: ${missing.join(', ')}`);
}

const supabase = createClient(supabaseUrl, supabaseKey);

interface Separador {
    id: string;
    user: string;
    nome: string;
    setor?: string;
}

interface Loja {
    id: string;
    numero: string;
    nome: string;
}

interface Ocorrencia {
    id: string;
    user: string;
    nome: string;
    setor?: string;
    motivo: string;
    loja: string;
    nfe?: string;
    chamado?: string;
    data: string;
    volume?: number | null;
    created_at?: string;
}

let separadores: Separador[] = [];
let ocorrencias: Ocorrencia[] = [];
let lojas: Loja[] = [];
let pendenciaDuplicidade: Omit<Ocorrencia, 'id' | 'created_at'> | null = null;
let pendenciaDownload: (() => void) | null = null;
let pendenciaCancelDownload: (() => void) | null = null;
let ultimoFiltroConfirmado = { inicio: '', fim: '' };
let chartSeparadores: Chart | null = null;
let chartLojas: Chart | null = null;
let chartMotivos: Chart | null = null;
let exibirNumerosGraficos = false;
let modoSeparadores: 'ocorrencias' | 'volume' = 'volume';

async function carregarDados(): Promise<void> {
    try {
        const [sep, lj] = await Promise.all([
            supabase.from('separadores').select('*').order('user', { ascending: true }),
            supabase.from('lojas').select('*').order('numero', { ascending: true }),
        ]);

        separadores = (sep.data || []) as Separador[];
        lojas       = (lj.data  || []) as Loja[];

        const dtInicio = (document.getElementById('rankDataInicio') as HTMLInputElement)?.value || '';
        const dtFim    = (document.getElementById('rankDataFim')    as HTMLInputElement)?.value || '';

        let query = supabase.from('ocorrencias').select('*').order('created_at', { ascending: false });
        if (dtInicio) query = query.gte('data', dtInicio);
        if (dtFim)    query = query.lte('data', dtFim);
        const { data: ocorr } = await query;

        ocorrencias = (ocorr || []) as Ocorrencia[];
        render();
    } catch (err) {
        console.error('Erro Supabase:', err);
    }
}

function showToast(msg: string): void {
    const toast = document.getElementById('toast') as HTMLElement;
    const toastMsg = document.getElementById('toastMsg') as HTMLElement;
    toastMsg.textContent = msg;
    toast.style.display = 'block';
    setTimeout(() => { toast.style.display = 'none'; }, 4000);
}

function toggleDrawer(): void {
    const dr = document.getElementById('adminDrawer') as HTMLElement;
    const ov = document.getElementById('drawerOverlay') as HTMLElement;
    dr.classList.toggle('open');
    ov.style.display = dr.classList.contains('open') ? 'block' : 'none';
}

function removerItem(tipo: string, id: string): void {
    const overlay = document.getElementById('deleteModalOverlay') as HTMLElement;
    overlay.style.display = 'block';

    const btn = document.getElementById('confirmDeleteBtn') as HTMLButtonElement;
    btn.onclick = async () => {
        const tableMap: Record<string, string> = { sep: 'separadores', oc: 'ocorrencias', loja: 'lojas' };
        const { error } = await supabase.from(tableMap[tipo]).delete().eq('id', id);
        if (!error) {
            showToast('Removido com sucesso!');
            closeDeleteModal();
            await carregarDados();
        }
    };
}

function closeDeleteModal(): void {
    (document.getElementById('deleteModalOverlay') as HTMLElement).style.display = 'none';
}

function confirmarDownload(msg: string, fn: () => void, isWarning = false, onCancel?: () => void): void {
    pendenciaDownload = fn;
    pendenciaCancelDownload = onCancel || null;
    (document.getElementById('downloadModalMsg') as HTMLElement).textContent = msg;
    const icon = document.getElementById('downloadModalIcon') as HTMLElement;
    const title = document.getElementById('downloadModalTitle') as HTMLElement;
    if (isWarning) {
        if (icon) { icon.textContent = '⚠️'; icon.className = 'w-16 h-16 bg-amber-50 dark:bg-amber-900/30 text-amber-500 rounded-full flex items-center justify-center mx-auto mb-6 text-2xl'; }
        if (title) title.textContent = 'Atenção';
    } else {
        if (icon) { icon.textContent = '⬇️'; icon.className = 'w-16 h-16 bg-blue-50 dark:bg-blue-900/30 text-blue-500 rounded-full flex items-center justify-center mx-auto mb-6 text-2xl'; }
        if (title) title.textContent = 'Exportar Planilha';
    }
    (document.getElementById('downloadModalOverlay') as HTMLElement).style.display = 'block';
}

function closeDownloadModal(): void {
    (document.getElementById('downloadModalOverlay') as HTMLElement).style.display = 'none';
    if (pendenciaCancelDownload) pendenciaCancelDownload();
    pendenciaDownload = null;
    pendenciaCancelDownload = null;
}

function setupConfirmDownload(): void {
    document.getElementById('confirmDownloadBtn')?.addEventListener('click', () => {
        if (pendenciaDownload) pendenciaDownload();
        closeDownloadModal();
    });
}

function prepararEdicaoSep(id: string): void {
    const s = separadores.find(item => item.id === id);
    if (!s) return;
    const dr = document.getElementById('adminDrawer') as HTMLElement;
    if (!dr.classList.contains('open')) toggleDrawer();
    (document.getElementById('editSepId') as HTMLInputElement).value  = s.id;
    (document.getElementById('sepUser')   as HTMLInputElement).value  = s.user;
    (document.getElementById('sepNome')   as HTMLInputElement).value  = s.nome;
    (document.getElementById('sepSetor')  as HTMLInputElement).value  = s.setor || '';
    (document.getElementById('tituloSep') as HTMLElement).textContent = 'Editando Separador';
    (document.getElementById('btnSalvarSep') as HTMLElement).textContent = 'Atualizar Dados';
    dr.scrollTo({ top: 0, behavior: 'smooth' });
}

async function cadastrarSeparador(): Promise<void> {
    const id    = (document.getElementById('editSepId') as HTMLInputElement).value;
    const user  = (document.getElementById('sepUser')   as HTMLInputElement).value.trim();
    const nome  = (document.getElementById('sepNome')   as HTMLInputElement).value.trim().toUpperCase();
    const setor = (document.getElementById('sepSetor')  as HTMLInputElement).value.trim().toUpperCase();
    if (!user || !nome) return showToast('Usuário e Nome são obrigatórios!');

    const res = id
        ? await supabase.from('separadores').update({ user, nome, setor }).eq('id', id)
        : await supabase.from('separadores').insert([{ user, nome, setor }]);

    if (res.error) showToast('Erro ao processar.');
    else {
        showToast(id ? 'Dados atualizados!' : 'Usuário salvo!');
        (document.getElementById('editSepId') as HTMLInputElement).value  = '';
        (document.getElementById('sepUser')   as HTMLInputElement).value  = '';
        (document.getElementById('sepNome')   as HTMLInputElement).value  = '';
        (document.getElementById('sepSetor')  as HTMLInputElement).value  = '';
        (document.getElementById('tituloSep')    as HTMLElement).textContent = 'Cadastro de Equipe';
        (document.getElementById('btnSalvarSep') as HTMLElement).textContent = 'Salvar Separador';
        await carregarDados();
    }
}

function prepararEdicaoLoja(id: string): void {
    const l = lojas.find(item => item.id === id);
    if (!l) return;
    const dr = document.getElementById('adminDrawer') as HTMLElement;
    if (!dr.classList.contains('open')) toggleDrawer();
    (document.getElementById('editLojaId') as HTMLInputElement).value = l.id;
    (document.getElementById('lojaNum')    as HTMLInputElement).value = l.numero;
    (document.getElementById('lojaNome')   as HTMLInputElement).value = l.nome;
    (document.getElementById('tituloLoja')    as HTMLElement).textContent = 'Editando Loja';
    (document.getElementById('btnSalvarLoja') as HTMLElement).textContent = 'Atualizar Loja';
}

async function cadastrarLoja(): Promise<void> {
    const id     = (document.getElementById('editLojaId') as HTMLInputElement).value;
    const numero = (document.getElementById('lojaNum')    as HTMLInputElement).value.trim();
    const nome   = (document.getElementById('lojaNome')   as HTMLInputElement).value.trim().toUpperCase();
    if (!numero || !nome) return showToast('Número e Nome da loja são obrigatórios!');

    const res = id
        ? await supabase.from('lojas').update({ numero, nome }).eq('id', id)
        : await supabase.from('lojas').insert([{ numero, nome }]);

    if (res.error) showToast('Erro ao processar loja.');
    else {
        showToast(id ? 'Loja atualizada!' : 'Loja salva!');
        (document.getElementById('editLojaId') as HTMLInputElement).value = '';
        (document.getElementById('lojaNum')    as HTMLInputElement).value = '';
        (document.getElementById('lojaNome')   as HTMLInputElement).value = '';
        (document.getElementById('tituloLoja')    as HTMLElement).textContent = 'Cadastro de Lojas';
        (document.getElementById('btnSalvarLoja') as HTMLElement).textContent = 'Salvar Loja';
        await carregarDados();
    }
}

async function lancarOcorrencia(): Promise<void> {
    const sepInput = document.getElementById('ocSeparador') as HTMLInputElement;
    const sepId    = sepInput.dataset.selectedId || '';
    const motivo   = (document.getElementById('ocMotivo')    as HTMLSelectElement).value;
    const lojaId   = (document.getElementById('ocLoja')      as HTMLInputElement).dataset.selectedId || '';
    const nfe      = (document.getElementById('ocNFe')       as HTMLInputElement).value.trim();
    const chamado  = (document.getElementById('ocChamado')   as HTMLInputElement).value.trim();
    const data     = (document.getElementById('ocData')      as HTMLInputElement).value;

    const volumeRaw = (document.getElementById('ocVolume') as HTMLInputElement).value.trim();
    const volume = volumeRaw !== '' ? parseInt(volumeRaw, 10) : null;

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

    const sep      = separadores.find(s => s.id === sepId);
    if (!sep) return showToast('Colaborador não encontrado!');

    const lojaObj  = lojas.find(l => l.numero === lojaId);
    const lojaFull = lojaObj ? `${lojaId} - ${lojaObj.nome}` : lojaId;

    const duplicado = ocorrencias.find(o => o.nfe === nfe && nfe !== '' && o.motivo === motivo);

    const payload: Omit<Ocorrencia, 'id' | 'created_at'> = {
        user: sep.user, nome: sep.nome, setor: sep.setor || 'GERAL',
        motivo, loja: lojaFull, nfe, chamado, data, volume
    };

    if (duplicado) {
        pendenciaDuplicidade = payload;
        (document.getElementById('modalMsg') as HTMLElement).textContent =
            `A NFe ${nfe} já possui um registro de ${motivo}. Deseja registrar novamente?`;
        (document.getElementById('modalOverlay') as HTMLElement).style.display = 'block';
        return;
    }
    await executarLancamento(payload);
}

async function executarLancamento(dados: Omit<Ocorrencia, 'id' | 'created_at'>): Promise<void> {
    const { error } = await supabase.from('ocorrencias').insert([dados]);
    if (!error) {
        showToast('Registrado com sucesso!');
        (document.getElementById('ocNFe')     as HTMLInputElement).value = '';
        (document.getElementById('ocChamado') as HTMLInputElement).value = '';
        (document.getElementById('ocVolume')  as HTMLInputElement).value = '';
        const inp = document.getElementById('ocSeparador') as HTMLInputElement;
        inp.value = '';
        inp.dataset.selectedId = '';
        fecharDropdown();
        const lojaInp = document.getElementById('ocLoja') as HTMLInputElement;
        lojaInp.value = '';
        lojaInp.dataset.selectedId = '';
        fecharLojaDropdown();
        inp.focus();
        await carregarDados();
    } else showToast('Erro ao registrar.');
}

function fecharModal(conf: boolean): void {
    (document.getElementById('modalOverlay') as HTMLElement).style.display = 'none';
    if (conf && pendenciaDuplicidade) executarLancamento(pendenciaDuplicidade);
    pendenciaDuplicidade = null;
}

function ocorrenciasFiltradas(): Ocorrencia[] {
    const dtInicio = (document.getElementById('rankDataInicio') as HTMLInputElement).value;
    const dtFim    = (document.getElementById('rankDataFim')    as HTMLInputElement).value;
    return ocorrencias.filter(o =>
        (dtInicio ? o.data >= dtInicio : true) &&
        (dtFim    ? o.data <= dtFim    : true)
    );
}

function render(): void {
    const filtradas = ocorrenciasFiltradas();

    (document.getElementById('contagemEquipe') as HTMLElement).innerText = String(separadores.length);
    (document.getElementById('contagemLojas') as HTMLElement).innerText = String(lojas.length);

    (document.getElementById('listaSeparadores') as HTMLElement).innerHTML = separadores.map(s => `
        <li class="flex justify-between items-center p-3 bg-white/5 border border-white/5 rounded-xl text-[10px] group">
            <div class="flex flex-col">
                <span class="text-blue-400 font-bold">${s.user}</span>
                <span class="uppercase text-white font-medium">${s.nome}</span>
                <span class="text-[8px] text-slate-400">${s.setor || ''}</span>
            </div>
            <div class="flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                <button onclick="prepararEdicaoSep('${s.id}')" class="btn-edit-min" title="Editar">
                    <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"/></svg>
                </button>
                <button onclick="removerItem('sep', '${s.id}')" class="text-slate-500 dark:text-slate-400 hover:text-red-400">✕</button>
            </div>
        </li>`).join('');

    (document.getElementById('listaLojasSidebar') as HTMLElement).innerHTML = lojas.map(l => `
        <li class="flex justify-between items-center p-3 bg-white/5 border border-white/5 rounded-xl text-[10px] group">
            <div class="flex flex-col">
                <span class="text-emerald-400 font-bold">${l.numero}</span>
                <span class="uppercase text-white font-medium">${l.nome}</span>
            </div>
            <div class="flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                <button onclick="prepararEdicaoLoja('${l.id}')" class="btn-edit-min" title="Editar">
                    <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"/></svg>
                </button>
                <button onclick="removerItem('loja', '${l.id}')" class="text-slate-500 dark:text-slate-400 hover:text-red-400">✕</button>
            </div>
        </li>`).join('');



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

    (document.getElementById('tabelaHistorico') as HTMLElement).innerHTML = filtradasTabela.map(o => `
        <tr class="hover:bg-slate-50 dark:hover:bg-slate-700/50">
            <td class="p-4 text-slate-400 dark:text-slate-300 font-mono text-[10px]">${o.data.split('-').reverse().join('/')}</td>
            <td class="p-4">
                <div class="font-bold text-slate-700 dark:text-slate-200 uppercase">${o.user} - ${o.nome}</div>
                <div class="text-[9px] text-slate-400 dark:text-slate-300">${o.setor || 'GERAL'}</div>
            </td>
            <td class="p-4">
                <div class="flex gap-3 text-[10px]">
                    <span class="text-slate-500 dark:text-slate-400">NFe: <b>${o.nfe || '—'}</b></span>
                    <span class="text-slate-500 dark:text-slate-400">CH: <b>${o.chamado || '—'}</b></span>
                </div>
            </td>
            <td class="p-4 text-center">
                ${o.volume != null
                    ? `<span class="inline-block bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold px-2 py-0.5 rounded text-[10px]">${o.volume} un.</span>`
                    : `<span class="text-slate-300 dark:text-slate-500 text-[10px]">—</span>`
                }
            </td>
            <td class="p-4 text-center"><span class="status-pill ${o.motivo.toLowerCase().replace(/s$/,'')}">${o.motivo}</span></td>
            <td class="p-4"><span class="text-blue-600 font-bold uppercase text-[10px]">${o.loja}</span></td>
            <td class="p-4 text-center"><button onclick="removerItem('oc', '${o.id}')" class="text-slate-300 dark:text-slate-500 hover:text-red-500 transition-colors"><svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg></button></td>
        </tr>`).join('');

    const rankS: Record<string, number> = {};
    const rankL: Record<string, number> = {};
    filtradas.forEach(o => {
        rankS[o.nome] = (rankS[o.nome] || 0) + 1;
        rankL[o.loja] = (rankL[o.loja] || 0) + 1;
    });

    const mountRank = (data: Record<string, number>, elementId: string) => {
        const sorted = Object.entries(data).sort((a, b) => b[1] - a[1]);
        (document.getElementById(elementId) as HTMLElement).innerHTML =
            `<div class="max-h-[280px] overflow-y-auto custom-scroll space-y-3">` +
            sorted.map(([k, v], i) => `
            <div class="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-700">
                <div class="flex items-center gap-2 truncate w-3/4">
                    <span class="text-[9px] font-bold text-slate-400 dark:text-slate-500 w-5 text-right shrink-0">${i + 1}°</span>
                    <span class="text-[10px] font-bold text-slate-700 dark:text-slate-200 uppercase truncate">${k}</span>
                </div>
                <span class="text-[10px] bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 px-2 py-1 rounded-lg font-bold text-blue-600 shrink-0">${v}</span>
            </div>`).join('') +
            `</div>`;
    };
    mountRank(rankS, 'rankSeparadores');
    mountRank(rankL, 'rankLojas');
    renderCharts(filtradas);
}

function renderCharts(filtradas: Ocorrencia[]): void {
    if (chartSeparadores) { chartSeparadores.destroy(); chartSeparadores = null; }
    if (chartLojas) { chartLojas.destroy(); chartLojas = null; }
    if (chartMotivos) { chartMotivos.destroy(); chartMotivos = null; }

    const isDark = document.documentElement.classList.contains('dark');
    const textColor = isDark ? '#94a3b8' : '#64748b';
    const gridColor = isDark ? 'rgba(148,163,184,0.08)' : 'rgba(148,163,184,0.15)';

    const contar = (campo: keyof Ocorrencia): Record<string, number> => {
        const acc: Record<string, number> = {};
        filtradas.forEach(o => { const k = String(o[campo]); acc[k] = (acc[k] || 0) + 1; });
        return acc;
    };

    const canvas = (id: string): HTMLCanvasElement | null => document.getElementById(id) as HTMLCanvasElement | null;

    const afterDraw = (chart: Chart<'bar' | 'doughnut'>): void => {
        if (!exibirNumerosGraficos) return;
        const ctx = chart.ctx;
        ctx.save();
        ctx.font = 'bold 10px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';

        chart.data.datasets.forEach((dataset, i) => {
            const meta = chart.getDatasetMeta(i);
            if (chart.config.type === 'doughnut') {
                meta.data.forEach((arc, idx) => {
                    const val = dataset.data[idx] as number;
                    const total = (dataset.data as number[]).reduce((a, b) => a + b, 0);
                    const pct = ((val / total) * 100).toFixed(1);
                    const angle = (arc as ArcElement).startAngle + ((arc as ArcElement).endAngle - (arc as ArcElement).startAngle) / 2;
                    const radius = ((arc as ArcElement).outerRadius + (arc as ArcElement).innerRadius) / 2;
                    const x = (arc as ArcElement).x + Math.cos(angle - Math.PI / 2) * radius;
                    const y = (arc as ArcElement).y + Math.sin(angle - Math.PI / 2) * radius;
                    ctx.fillStyle = '#fff';
                    ctx.font = 'bold 11px Inter, sans-serif';
                    ctx.fillText(`${pct}%`, x, y + 4);
                });
            } else {
                meta.data.forEach((bar, idx) => {
                    const val = dataset.data[idx] as number;
                    if (val === 0) return;
                    ctx.fillStyle = textColor;
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'bottom';
                    ctx.fillText(String(val), (bar as BarElement).x, (bar as BarElement).y - 4);
                });
            }
        });
        ctx.restore();
    };

    const ctxSep = canvas('chartBarrasSeparadores');
    if (ctxSep && filtradas.length) {
        let labels: string[];
        let values: number[];
        let datasetLabel: string;
        let bgColor: string;
        let borderColor: string;

        if (modoSeparadores === 'volume') {
            const acc: Record<string, number> = {};
            filtradas.forEach(o => {
                acc[o.nome] = (acc[o.nome] || 0) + (o.volume || 0);
            });
            const entries = Object.entries(acc).sort((a, b) => b[1] - a[1]);
            labels = entries.map(e => e[0]);
            values = entries.map(e => e[1]);
            datasetLabel = 'Volume (un.)';
            bgColor = 'rgba(139, 92, 246, 0.7)';
            borderColor = 'rgba(139, 92, 246, 1)';
        } else {
            const dadosSep = contar('nome');
            labels = Object.keys(dadosSep).sort((a, b) => dadosSep[b] - dadosSep[a]);
            values = labels.map(l => dadosSep[l]);
            datasetLabel = 'Ocorrências';
            bgColor = 'rgba(59, 130, 246, 0.7)';
            borderColor = 'rgba(59, 130, 246, 1)';
        }

        if (labels.length) {
            const yOpts: Record<string, unknown> = {
                beginAtZero: true,
                ticks: { color: textColor, font: { size: 11 } },
                grid: { color: gridColor, drawBorder: false }
            };
            if (modoSeparadores === 'ocorrencias') {
                (yOpts.ticks as Record<string, unknown>).stepSize = 1;
            }
            chartSeparadores = new Chart(ctxSep, {
                type: 'bar',
                data: {
                    labels,
                    datasets: [{
                        label: datasetLabel,
                        data: values,
                        backgroundColor: bgColor,
                        borderColor: borderColor,
                        borderWidth: 1,
                        borderRadius: 4,
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { display: false }, tooltip: { backgroundColor: isDark ? '#1e293b' : '#fff', titleColor: textColor, bodyColor: textColor } },
                    scales: {
                        y: yOpts,
                        x: { ticks: { color: textColor, font: { size: 8 }, maxRotation: 90, minRotation: 90, autoSkip: false }, grid: { display: false } }
                    }
                },
                plugins: [{ afterDraw }]
            });
        }
    }

    const ctxLoja = canvas('chartBarrasLojas');
    if (ctxLoja && filtradas.length) {
        const dadosLoja = contar('loja');
        const lojaLabels = Object.keys(dadosLoja).sort((a, b) => dadosLoja[b] - dadosLoja[a]);
        const lojaValues = lojaLabels.map(l => dadosLoja[l]);
        if (lojaLabels.length) {
            chartLojas = new Chart(ctxLoja, {
                type: 'bar',
                data: {
                    labels: lojaLabels,
                    datasets: [{
                        label: 'Erros',
                        data: lojaValues,
                        backgroundColor: 'rgba(16, 185, 129, 0.7)',
                        borderColor: 'rgba(16, 185, 129, 1)',
                        borderWidth: 1,
                        borderRadius: 4,
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { display: false }, tooltip: { backgroundColor: isDark ? '#1e293b' : '#fff', titleColor: textColor, bodyColor: textColor } },
                    scales: {
                        y: { beginAtZero: true, ticks: { stepSize: 1, color: textColor, font: { size: 11 } }, grid: { color: gridColor, drawBorder: false } },
                        x: { ticks: { color: textColor, font: { size: 8 }, maxRotation: 90, minRotation: 90, autoSkip: false }, grid: { display: false } }
                    }
                },
                plugins: [{ afterDraw }]
            });
        }
    }

    const ctxPizza = canvas('chartPizzaMotivos');
    if (ctxPizza && filtradas.length) {
        const motivos = contar('motivo');
        const labels = Object.keys(motivos);
        if (labels.length) {
            const cores: Record<string, string> = { 'Avaria': '#ef4444', 'Sobras': '#f59e0b', 'Faltas': '#3b82f6' };
            chartMotivos = new Chart(ctxPizza, {
                type: 'doughnut',
                data: {
                    labels,
                    datasets: [{
                        data: labels.map(l => motivos[l]),
                        backgroundColor: labels.map(l => cores[l] || '#94a3b8'),
                        borderColor: isDark ? '#1e293b' : '#fff',
                        borderWidth: 2,
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            position: 'bottom',
                            labels: { color: textColor, font: { size: 10 }, padding: 12, usePointStyle: true }
                        },
                        tooltip: {
                            backgroundColor: isDark ? '#1e293b' : '#fff',
                            titleColor: textColor,
                            bodyColor: textColor,
                            callbacks: {
                                label: (ctx) => {
                                    const total = (ctx.dataset.data as number[]).reduce((a, b) => a + b, 0);
                                    const val = Number(ctx.parsed);
                                    return ` ${ctx.label}: ${val} (${((val / total) * 100).toFixed(1)}%)`;
                                }
                            }
                        }
                    }
                },
                plugins: [{ afterDraw }]
            });
        }
    }
}

function exportarRankings(): void {
    confirmarDownload('Deseja baixar o ranking de ocorrências?', () => {
        const filtradas = ocorrenciasFiltradas();
        const rankS: Record<string, { qtd: number; setor: string }> = {};
        filtradas.forEach(o => {
            if (!rankS[o.nome]) rankS[o.nome] = { qtd: 0, setor: o.setor || 'N/A' };
            rankS[o.nome].qtd++;
        });
        const dataSep = Object.entries(rankS)
            .map(([nome, info]) => ({ Colaborador: nome, Setor: info.setor, Ocorrências: info.qtd }))
            .sort((a, b) => b.Ocorrências - a.Ocorrências);
        const wsSep = XLSX.utils.json_to_sheet(dataSep);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, wsSep, 'Ranking');
        XLSX.writeFile(wb, 'Ranking.xlsx');
    });
}

function exportarLogsCompletos(): void {
    const dtInicio = (document.getElementById('rankDataInicio') as HTMLInputElement).value;
    const dtFim = (document.getElementById('rankDataFim') as HTMLInputElement).value;
    const dias = dtInicio && dtFim ? Math.ceil((new Date(dtFim).getTime() - new Date(dtInicio).getTime()) / (1000 * 60 * 60 * 24)) : 0;

    const baixar = () => {
        const ws = XLSX.utils.json_to_sheet(ocorrenciasFiltradas());
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Histórico');
        XLSX.writeFile(wb, 'Historico.xlsx');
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

function exportarColaboradores(): void {
    if (!separadores.length) return showToast('Nenhum colaborador cadastrado!');
    confirmarDownload('Deseja baixar a lista de colaboradores?', () => {
        const data = separadores.map(s => ({
            Usuário: s.user,
            Nome:    s.nome,
            Setor:   s.setor || 'N/A'
        }));
        const ws = XLSX.utils.json_to_sheet(data);
        ws['!cols'] = [{ wch: 15 }, { wch: 35 }, { wch: 20 }];
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Colaboradores');
        XLSX.writeFile(wb, 'Colaboradores.xlsx');
        showToast('Colaboradores exportados!');
    });
}

function filtrarUsuarios(): void {
    const termo = (document.getElementById('buscaUser') as HTMLInputElement).value.toLowerCase();
    document.querySelectorAll<HTMLElement>('#listaSeparadores li').forEach(item => {
        item.style.display = item.textContent?.toLowerCase().includes(termo) ? 'flex' : 'none';
    });
}

let ocHighlightIndex = -1;
let lojaHighlightIndex = -1;

function fecharDropdown(): void {
    const dd = document.getElementById('ocSeparadorDropdown') as HTMLElement;
    dd.classList.add('hidden');
    dd.innerHTML = '';
    ocHighlightIndex = -1;
}

function fecharLojaDropdown(): void {
    const dd = document.getElementById('ocLojaDropdown') as HTMLElement;
    dd.classList.add('hidden');
    dd.innerHTML = '';
    lojaHighlightIndex = -1;
}

function setupOcAutocomplete(): void {
    const input = document.getElementById('ocSeparador') as HTMLInputElement;
    const dd = document.getElementById('ocSeparadorDropdown') as HTMLElement;

    function selecionar(sep: Separador): void {
        input.value = `${sep.user} - ${sep.nome}`;
        input.dataset.selectedId = sep.id;
        fecharDropdown();
    }

    function renderDropdown(termo: string): void {
        const filtrados = separadores.filter(s =>
            s.user.toLowerCase().includes(termo) || s.nome.toLowerCase().includes(termo)
        );
        if (!termo || filtrados.length === 0) {
            fecharDropdown();
            return;
        }
        dd.innerHTML = filtrados.map((s, i) =>
            `<div class="px-4 py-2.5 text-sm cursor-pointer hover:bg-blue-50 dark:hover:bg-blue-900/30 hover:text-blue-700 dark:hover:text-blue-300 text-slate-700 dark:text-slate-200 border-b border-slate-100 dark:border-slate-600 last:border-0" data-index="${i}" data-id="${s.id}">${s.user} - ${s.nome}</div>`
        ).join('');
        dd.classList.remove('hidden');
        ocHighlightIndex = -1;
    }

    input.addEventListener('input', () => {
        input.dataset.selectedId = '';
        renderDropdown(input.value.toLowerCase());
    });

    input.addEventListener('keydown', (e: KeyboardEvent) => {
        const items = dd.querySelectorAll<HTMLElement>('[data-index]');
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            ocHighlightIndex = Math.min(ocHighlightIndex + 1, items.length - 1);
            items.forEach((el, i) => {
                el.classList.toggle('bg-blue-50', i === ocHighlightIndex);
                el.classList.toggle('dark:bg-blue-800/60', i === ocHighlightIndex);
            });
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            ocHighlightIndex = Math.max(ocHighlightIndex - 1, -1);
            items.forEach((el, i) => {
                el.classList.toggle('bg-blue-50', i === ocHighlightIndex);
                el.classList.toggle('dark:bg-blue-800/60', i === ocHighlightIndex);
            });
        } else if (e.key === 'Enter') {
            e.preventDefault();
            if (ocHighlightIndex >= 0 && items[ocHighlightIndex]) {
                const id = items[ocHighlightIndex].dataset.id!;
                const sep = separadores.find(s => s.id === id);
                if (sep) selecionar(sep);
                (document.getElementById('ocMotivo') as HTMLSelectElement).focus();
            }
        } else if (e.key === 'Escape') {
            fecharDropdown();
        }
    });

    input.addEventListener('blur', () => setTimeout(fecharDropdown, 200));

    dd.addEventListener('mousedown', (e: MouseEvent) => {
        const target = (e.target as HTMLElement).closest('[data-id]') as HTMLElement;
        if (!target) return;
        const id = target.dataset.id!;
        const sep = separadores.find(s => s.id === id);
        if (sep) selecionar(sep);
        setTimeout(() => (document.getElementById('ocMotivo') as HTMLSelectElement).focus(), 0);
    });
}

function setupOcLojaAutocomplete(): void {
    const input = document.getElementById('ocLoja') as HTMLInputElement;
    const dd = document.getElementById('ocLojaDropdown') as HTMLElement;

    function selecionar(loja: Loja): void {
        input.value = `${loja.numero} - ${loja.nome}`;
        input.dataset.selectedId = loja.numero;
        fecharLojaDropdown();
    }

    function renderDropdown(termo: string): void {
        const filtrados = lojas.filter(l =>
            l.numero.includes(termo) || l.nome.toLowerCase().includes(termo)
        );
        if (!termo || filtrados.length === 0) {
            fecharLojaDropdown();
            return;
        }
        dd.innerHTML = filtrados.map((l, i) =>
            `<div class="px-4 py-2.5 text-sm cursor-pointer hover:bg-blue-50 dark:hover:bg-blue-900/30 hover:text-blue-700 dark:hover:text-blue-300 text-slate-700 dark:text-slate-200 border-b border-slate-100 dark:border-slate-600 last:border-0" data-index="${i}" data-id="${l.numero}">${l.numero} - ${l.nome}</div>`
        ).join('');
        dd.classList.remove('hidden');
        lojaHighlightIndex = -1;
    }

    input.addEventListener('input', () => {
        input.dataset.selectedId = '';
        renderDropdown(input.value.toLowerCase());
    });

    input.addEventListener('keydown', (e: KeyboardEvent) => {
        const items = dd.querySelectorAll<HTMLElement>('[data-index]');
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            lojaHighlightIndex = Math.min(lojaHighlightIndex + 1, items.length - 1);
            items.forEach((el, i) => {
                el.classList.toggle('bg-blue-50', i === lojaHighlightIndex);
                el.classList.toggle('dark:bg-blue-800/60', i === lojaHighlightIndex);
            });
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            lojaHighlightIndex = Math.max(lojaHighlightIndex - 1, -1);
            items.forEach((el, i) => {
                el.classList.toggle('bg-blue-50', i === lojaHighlightIndex);
                el.classList.toggle('dark:bg-blue-800/60', i === lojaHighlightIndex);
            });
        } else if (e.key === 'Enter') {
            e.preventDefault();
            if (lojaHighlightIndex >= 0 && items[lojaHighlightIndex]) {
                const id = items[lojaHighlightIndex].dataset.id!;
                const loja = lojas.find(l => l.numero === id);
                if (loja) selecionar(loja);
                (document.getElementById('ocNFe') as HTMLInputElement).focus();
            }
        } else if (e.key === 'Escape') {
            fecharLojaDropdown();
        }
    });

    input.addEventListener('blur', () => setTimeout(fecharLojaDropdown, 200));

    dd.addEventListener('mousedown', (e: MouseEvent) => {
        const target = (e.target as HTMLElement).closest('[data-id]') as HTMLElement;
        if (!target) return;
        const id = target.dataset.id!;
        const loja = lojas.find(l => l.numero === id);
        if (loja) selecionar(loja);
        setTimeout(() => (document.getElementById('ocNFe') as HTMLInputElement).focus(), 0);
    });
}

function setupEnterNavigation(): void {
    const fields = ['ocMotivo', 'ocLoja', 'ocNFe', 'ocChamado', 'ocVolume', 'ocData'];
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

function setupDrawerEnterNavigation(): void {
    const sepFields = ['sepUser', 'sepNome', 'sepSetor'];
    sepFields.forEach((id, index) => {
        const el = document.getElementById(id);
        if (!el) return;
        el.addEventListener('keydown', (e: Event) => {
            const ke = e as KeyboardEvent;
            if (ke.key === 'Enter') {
                ke.preventDefault();
                if (index === sepFields.length - 1) cadastrarSeparador();
                else document.getElementById(sepFields[index + 1])?.focus();
            }
        });
    });

    const lojaFields = ['lojaNum', 'lojaNome'];
    lojaFields.forEach((id, index) => {
        const el = document.getElementById(id);
        if (!el) return;
        el.addEventListener('keydown', (e: Event) => {
            const ke = e as KeyboardEvent;
            if (ke.key === 'Enter') {
                ke.preventDefault();
                if (index === lojaFields.length - 1) cadastrarLoja();
                else document.getElementById(lojaFields[index + 1])?.focus();
            }
        });
    });
}

function toggleModoNoturno(): void {
    const html = document.documentElement;
    const ativo = html.classList.toggle('dark');
    localStorage.setItem('modoNoturno', ativo ? 'on' : 'off');
    const icon = document.getElementById('modoNoturnoIcon');
    if (icon) {
        icon.innerHTML = ativo
            ? '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"/>'
            : '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"/>';
    }
}

function toggleSidebar(): void {
    const hidden = document.body.classList.toggle('sidebar-hidden');
    localStorage.setItem('sidebarOculta', hidden ? 'on' : 'off');
    const icon = document.getElementById('topbarSidebarIcon');
    if (icon) {
        icon.innerHTML = hidden
            ? '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 5l7 7-7 7M5 5l7 7-7 7"/>'
            : '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 19l-7-7 7-7m8 14l-7-7 7-7"/>';
    }
}

function toggleColaboradores(): void {
    const body = document.getElementById('colabBody') as HTMLElement;
    const chevron = document.getElementById('colabChevron') as HTMLElement;
    if (!body || !chevron) return;
    const opening = !body.classList.contains('open');
    body.classList.toggle('open');
    chevron.textContent = opening ? '▼' : '▶';
}

function toggleLojas(): void {
    const body = document.getElementById('lojasBody') as HTMLElement;
    const chevron = document.getElementById('lojasChevron') as HTMLElement;
    if (!body || !chevron) return;
    const opening = !body.classList.contains('open');
    body.classList.toggle('open');
    chevron.textContent = opening ? '▼' : '▶';
}

function filtrarLojasSidebar(): void {
    const termo = (document.getElementById('buscaLojasSidebar') as HTMLInputElement).value.toLowerCase();
    document.querySelectorAll<HTMLElement>('#listaLojasSidebar li').forEach(item => {
        item.style.display = item.textContent?.toLowerCase().includes(termo) ? 'flex' : 'none';
    });
}

function exportarLojas(): void {
    if (!lojas.length) return showToast('Nenhuma loja cadastrada!');
    confirmarDownload('Deseja baixar a lista de lojas?', () => {
        const data = lojas.map(l => ({ Número: l.numero, Nome: l.nome }));
        const ws = XLSX.utils.json_to_sheet(data);
        ws['!cols'] = [{ wch: 10 }, { wch: 40 }];
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Lojas');
        XLSX.writeFile(wb, 'Lojas.xlsx');
        showToast('Lojas exportadas!');
    });
}

function aplicarSidebar(): void {
    const salvo = localStorage.getItem('sidebarOculta');
    if (salvo === 'off') {
        document.body.classList.remove('sidebar-hidden');
    } else {
        document.body.classList.add('sidebar-hidden');
        if (salvo !== 'on') localStorage.setItem('sidebarOculta', 'on');
    }
    const icon = document.getElementById('topbarSidebarIcon');
    if (icon) {
        icon.innerHTML = document.body.classList.contains('sidebar-hidden')
            ? '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 5l7 7-7 7M5 5l7 7-7 7"/>'
            : '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 19l-7-7 7-7m8 14l-7-7 7-7"/>';
    }
}

function aplicarModoNoturno(): void {
    if (localStorage.getItem('modoNoturno') === 'on') {
        document.documentElement.classList.add('dark');
        const icon = document.getElementById('modoNoturnoIcon');
        if (icon) icon.innerHTML = '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"/>';
    }
}

async function init(): Promise<void> {
    const hoje = new Date().toISOString().split('T')[0];
    const dataInicio    = document.getElementById('rankDataInicio') as HTMLInputElement | null;
    const dataFim       = document.getElementById('rankDataFim')    as HTMLInputElement | null;
    const dataOcorrencia = document.getElementById('ocData')        as HTMLInputElement | null;

    const tresDiasAtras = new Date();
    tresDiasAtras.setDate(tresDiasAtras.getDate() - 3);
    if (dataInicio)     dataInicio.value     = tresDiasAtras.toISOString().split('T')[0];
    if (dataFim)        dataFim.value        = hoje;
    if (dataOcorrencia) dataOcorrencia.value = hoje;

    setupConfirmDownload();
    await carregarDados();
    setupOcAutocomplete();
    setupOcLojaAutocomplete();
    setupEnterNavigation();
    setupDrawerEnterNavigation();
    aplicarModoNoturno();
    aplicarSidebar();

    ultimoFiltroConfirmado = { inicio: dataInicio?.value || '', fim: dataFim?.value || '' };

    function handleDateChange(): void {
        const inicio = (document.getElementById('rankDataInicio') as HTMLInputElement).value;
        const fim = (document.getElementById('rankDataFim') as HTMLInputElement).value;
        if (inicio && fim) {
            const dias = Math.ceil((new Date(fim).getTime() - new Date(inicio).getTime()) / (1000 * 60 * 60 * 24));
            if (dias > 60) {
                confirmarDownload(
                    'O período selecionado tem mais de 2 meses. Carregar e exportar muitos dados repetidamente pode consumir todo o plano gratuito do banco. Deseja continuar?',
                    () => {
                        ultimoFiltroConfirmado = { inicio, fim };
                        carregarDados();
                    },
                    true,
                    () => {
                        (document.getElementById('rankDataInicio') as HTMLInputElement).value = ultimoFiltroConfirmado.inicio;
                        (document.getElementById('rankDataFim') as HTMLInputElement).value = ultimoFiltroConfirmado.fim;
                    }
                );
                return;
            }
        }
        ultimoFiltroConfirmado = { inicio, fim };
        carregarDados();
    }

    if (dataInicio) dataInicio.addEventListener('change', handleDateChange);
    if (dataFim)    dataFim.addEventListener('change', handleDateChange);
}

function downloadChartPptx(canvasId: string): void {
    const canvas = document.getElementById(canvasId) as HTMLCanvasElement;
    if (!canvas) return;
    const imgData = canvas.toDataURL('image/png');
    const pptx = new PptxGenJS();
    pptx.defineLayout({ name: 'WIDE', width: 10, height: 5.625 });
    pptx.layout = 'WIDE';
    const slide = pptx.addSlide();
    slide.addImage({ data: imgData, x: 0.3, y: 0.3, w: 9.4, h: 5.025 });
    pptx.writeFile({ fileName: `${canvasId}.pptx` });
}

function toggleFullscreen(elementId: string): void {
    const el = document.getElementById(elementId);
    if (!el) return;
    el.classList.toggle('fs-open');
    updateFsIcons();
    requestAnimationFrame(() => {
        const m: Record<string, Chart | null> = { fsLojas: chartLojas, fsMotivos: chartMotivos, fsSeparadores: chartSeparadores };
        m[elementId]?.resize();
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

function toggleNumerosGraficos(): void {
    exibirNumerosGraficos = !exibirNumerosGraficos;
    const filtradas = ocorrenciasFiltradas();
    renderCharts(filtradas);
    const btn = document.querySelector('[onclick="toggleNumerosGraficos()"]') as HTMLElement;
    if (btn) btn.textContent = exibirNumerosGraficos ? 'Ocultar Números' : 'Mostrar Números';
}

function toggleModoSeparadores(): void {
    modoSeparadores = modoSeparadores === 'volume' ? 'ocorrencias' : 'volume';
    const btn = document.querySelector('[onclick="toggleModoSeparadores()"]') as HTMLElement;
    if (btn) btn.textContent = modoSeparadores === 'volume' ? 'Volume' : 'Ocorrências';
    const filtradas = ocorrenciasFiltradas();
    renderCharts(filtradas);
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}

(window as Window & typeof globalThis & Record<string, unknown>).toggleModoNoturno   = toggleModoNoturno;
(window as Window & typeof globalThis & Record<string, unknown>).toggleSidebar      = toggleSidebar;
(window as Window & typeof globalThis & Record<string, unknown>).toggleColaboradores = toggleColaboradores;
(window as Window & typeof globalThis & Record<string, unknown>).toggleLojas        = toggleLojas;
(window as Window & typeof globalThis & Record<string, unknown>).filtrarLojasSidebar = filtrarLojasSidebar;
(window as Window & typeof globalThis & Record<string, unknown>).exportarLojas       = exportarLojas;
(window as Window & typeof globalThis & Record<string, unknown>).showToast            = showToast;
(window as Window & typeof globalThis & Record<string, unknown>).toggleDrawer          = toggleDrawer;
(window as Window & typeof globalThis & Record<string, unknown>).removerItem           = removerItem;

(window as Window & typeof globalThis & Record<string, unknown>).closeDeleteModal      = closeDeleteModal;
(window as Window & typeof globalThis & Record<string, unknown>).closeDownloadModal    = closeDownloadModal;
(window as Window & typeof globalThis & Record<string, unknown>).prepararEdicaoSep     = prepararEdicaoSep;
(window as Window & typeof globalThis & Record<string, unknown>).cadastrarSeparador    = cadastrarSeparador;
(window as Window & typeof globalThis & Record<string, unknown>).prepararEdicaoLoja    = prepararEdicaoLoja;
(window as Window & typeof globalThis & Record<string, unknown>).cadastrarLoja         = cadastrarLoja;
(window as Window & typeof globalThis & Record<string, unknown>).lancarOcorrencia      = lancarOcorrencia;
(window as Window & typeof globalThis & Record<string, unknown>).fecharModal           = fecharModal;
(window as Window & typeof globalThis & Record<string, unknown>).render                = render;
(window as Window & typeof globalThis & Record<string, unknown>).exportarRankings      = exportarRankings;
(window as Window & typeof globalThis & Record<string, unknown>).toggleNumerosGraficos = toggleNumerosGraficos;
(window as Window & typeof globalThis & Record<string, unknown>).toggleModoSeparadores = toggleModoSeparadores;
(window as Window & typeof globalThis & Record<string, unknown>).toggleFullscreen = toggleFullscreen;
(window as Window & typeof globalThis & Record<string, unknown>).downloadChartPptx = downloadChartPptx;
(window as Window & typeof globalThis & Record<string, unknown>).exportarLogsCompletos = exportarLogsCompletos;
(window as Window & typeof globalThis & Record<string, unknown>).exportarColaboradores = exportarColaboradores;
(window as Window & typeof globalThis & Record<string, unknown>).filtrarUsuarios       = filtrarUsuarios;
