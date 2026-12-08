import { E, MOTIVOS_PADRAO } from './estado';
import { preencherSelectMotivos } from './motivos';
import { supabase } from './supabase';
import type { Loja, Motivo, Ocorrencia, Separador } from './tipos';
import { closeDeleteModal, confirmarDownload, prepararModalExclusao, showToast } from './ui';
import { renderMotivosAjustes } from '../paginas/ajustes/ajustes';
import { renderAnalise, renderCharts } from '../paginas/analise/analise';
import { renderCadastros } from '../paginas/cadastros/cadastros';
import { renderRanking } from '../paginas/lancamento/lancamento';
import { renderRegistros } from '../paginas/registros/registros';

// Egress: só as colunas usadas, e cada linha volta uma vez (o resto é filtrado aqui)
export const COLUNAS_OCORRENCIA = 'id,user,nome,setor,motivo,loja,nfe,chamado,ean,data,volume,valor';

// o Supabase corta cada resposta em 1000 linhas
const LINHAS_POR_PAGINA = 1000;

export const ordenarSeparadores = () => E.separadores.sort((a, b) => a.user.localeCompare(b.user, 'pt-BR', { numeric: true }));

export const ordenarLojas = () => E.lojas.sort((a, b) => a.numero.localeCompare(b.numero, 'pt-BR', { numeric: true }));

async function carregarCadastros(): Promise<void> {
    const [sep, lj, mot] = await Promise.all([
        supabase.from('separadores').select('id,user,nome,setor').order('user', { ascending: true }),
        supabase.from('lojas').select('id,numero,nome').order('numero', { ascending: true }),
        supabase.from('motivos').select('id,nome,cor').order('created_at', { ascending: true }),
    ]);
    E.separadores = (sep.data || []) as Separador[];
    E.lojas       = (lj.data  || []) as Loja[];
    // sem a tabela motivos (supabase/motivos.sql não rodou) o site segue com os 4 de sempre
    E.tabelaMotivosOk = !mot.error;
    E.motivos = mot.data?.length ? (mot.data as Motivo[]) : MOTIVOS_PADRAO;
    preencherSelectMotivos();
}

const periodoCobre = (p: { inicio: string; fim: string }, inicio: string, fim: string) =>
    (!p.inicio || (!!inicio && inicio >= p.inicio)) && (!p.fim || (!!fim && fim <= p.fim));

async function carregarOcorrencias(forcar = false): Promise<void> {
    const inicio = (document.getElementById('rankDataInicio') as HTMLInputElement)?.value || '';
    const fim    = (document.getElementById('rankDataFim')    as HTMLInputElement)?.value || '';
    // período dentro do que já veio: filtra na memória, sem nova consulta
    if (!forcar && E.periodoCarregado && periodoCobre(E.periodoCarregado, inicio, fim)) { render(); return; }

    const todas: Ocorrencia[] = [];
    for (let de = 0; ; de += LINHAS_POR_PAGINA) {
        let q = supabase.from('ocorrencias').select(COLUNAS_OCORRENCIA)
            .order('created_at', { ascending: false }).order('id', { ascending: true })
            .range(de, de + LINHAS_POR_PAGINA - 1);
        if (inicio) q = q.gte('data', inicio);
        if (fim)    q = q.lte('data', fim);
        const { data, error } = await q;
        if (error) throw error;
        todas.push(...((data || []) as Ocorrencia[]));
        if (!data || data.length < LINHAS_POR_PAGINA) break;
    }
    E.ocorrencias = todas;
    E.periodoCarregado = { inicio, fim };
    render();
}

export async function carregarDados(): Promise<void> {
    try {
        await carregarCadastros();
        await carregarOcorrencias(true);
    } catch (err) {
        console.error('Erro Supabase:', err);
        showToast('Erro ao carregar os dados.');
    }
}

export function removerItem(tipo: string, id: string): void {
    const overlay = document.getElementById('deleteModalOverlay') as HTMLElement;
    const titulos: Record<string, string> = { sep: 'Excluir colaborador?', oc: 'Excluir ocorrência?', loja: 'Excluir loja?', motivo: 'Excluir motivo?' };
    prepararModalExclusao(titulos[tipo] || 'Excluir registro?', tipo === 'motivo' ? 'Ele sai da lista do lançamento. Ocorrências antigas com esse motivo continuam como estão.' : 'Essa ação não pode ser desfeita.');
    overlay.style.display = 'block';

    const btn = document.getElementById('confirmDeleteBtn') as HTMLButtonElement;
    btn.onclick = async () => {
        const tableMap: Record<string, string> = { sep: 'separadores', oc: 'ocorrencias', loja: 'lojas', motivo: 'motivos' };
        const { error } = await supabase.from(tableMap[tipo]).delete().eq('id', id);
        if (error) return showToast('Erro ao remover: ' + error.message);
        showToast('Removido com sucesso!');
        closeDeleteModal();
        if (tipo === 'sep') E.separadores = E.separadores.filter(s => s.id !== id);
        else if (tipo === 'loja') E.lojas = E.lojas.filter(l => l.id !== id);
        else if (tipo === 'motivo') { E.motivos = E.motivos.filter(m => m.id !== id); preencherSelectMotivos(); }
        else E.ocorrencias = E.ocorrencias.filter(o => o.id !== id);
        render();
    };
}

export function ocorrenciasFiltradas(): Ocorrencia[] {
    const dtInicio = (document.getElementById('rankDataInicio') as HTMLInputElement).value;
    const dtFim    = (document.getElementById('rankDataFim')    as HTMLInputElement).value;
    return E.ocorrencias.filter(o =>
        (dtInicio ? o.data >= dtInicio : true) &&
        (dtFim    ? o.data <= dtFim    : true)
    );
}

// Redesenha tudo a partir do estado (cada página cuida da sua parte)
export function render(): void {
    const filtradas = ocorrenciasFiltradas();
    renderCadastros();
    renderRegistros(filtradas);
    renderRanking(filtradas);
    renderAnalise(filtradas);
    renderCharts(filtradas);
    renderMotivosAjustes();
}

export function aplicarFiltroData(): void {
    const inicio = (document.getElementById('rankDataInicio') as HTMLInputElement).value;
    const fim = (document.getElementById('rankDataFim') as HTMLInputElement).value;
    if (inicio && fim && inicio > fim) return showToast('A data inicial não pode ser depois da final.');
    if (inicio && fim) {
        const dias = Math.ceil((new Date(fim).getTime() - new Date(inicio).getTime()) / (1000 * 60 * 60 * 24));
        if (!isNaN(dias) && dias > 60) {
            confirmarDownload(
                'O período selecionado tem mais de 2 meses. Carregar e exportar muitos dados repetidamente pode consumir todo o plano gratuito do banco. Deseja continuar?',
                () => {
                    E.ultimoFiltroConfirmado = { inicio, fim };
                    recarregarPeriodo(inicio, fim);
                },
                true,
                () => {
                    (document.getElementById('rankDataInicio') as HTMLInputElement).value = E.ultimoFiltroConfirmado.inicio;
                    (document.getElementById('rankDataFim') as HTMLInputElement).value = E.ultimoFiltroConfirmado.fim;
                }
            );
            return;
        }
    }
    E.ultimoFiltroConfirmado = { inicio, fim };
    recarregarPeriodo(inicio, fim);
}

// Filtrar no mesmo período = atualizar; período menor que o carregado = só filtra na memória
function recarregarPeriodo(inicio: string, fim: string): void {
    const mesmo = E.periodoCarregado?.inicio === inicio && E.periodoCarregado?.fim === fim;
    carregarOcorrencias(mesmo).catch(err => { console.error('Erro Supabase:', err); showToast('Erro ao carregar ocorrências.'); });
}
