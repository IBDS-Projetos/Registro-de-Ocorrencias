import { render } from '../../lib/dados';
import { E } from '../../lib/estado';
import { corMotivo, pillMotivo, preencherSelectMotivos } from '../../lib/motivos';
import { supabase } from '../../lib/supabase';
import type { Motivo } from '../../lib/tipos';
import { baixarPlanilha, carregarXlsx } from '../../lib/planilha';
import { BTN_EDITAR, BTN_EXCLUIR, brl, closeDeleteModal, esc, estadoVazio, inteiro, listaVirtual, prepararModalExclusao, showToast } from '../../lib/ui';

export function abrirSeletorArquivoEan(): void {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.xlsx,.xls';
    input.onchange = async () => {
        const file = input.files?.[0];
        if (!file) return;
        const map: Record<string, number> = {};
        try {
            const XLSX = await carregarXlsx();
            const workbook = XLSX.read(await file.arrayBuffer(), { type: 'array' });
            const json = XLSX.utils.sheet_to_json<Record<string, unknown>>(workbook.Sheets[workbook.SheetNames[0]]);
            json.forEach(row => {
                const ean = String(row['EAN'] ?? row['ean'] ?? '').trim();
                const bruto = row['Valor'] ?? row['valor'];
                // número da célula vem pronto; texto aceita 1.234,56 e 1234.56
                const valor = typeof bruto === 'number' ? bruto : parseFloat(String(bruto ?? '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'));
                if (ean && !isNaN(valor)) map[ean] = valor;
            });
        } catch {
            return showToast('Erro: não foi possível ler a planilha.');
        }
        // planilha errada não apaga os preços que já estavam importados
        if (!Object.keys(map).length) return showToast('Nenhum preço encontrado. A planilha precisa das colunas EAN e Valor.');
        E.precosEan = map;
        localStorage.setItem('precosEan', JSON.stringify(map));
        showToast(`Importados ${Object.keys(map).length} preços de EAN`);
        renderPrecosEan();
    };
    input.click();
}

export function limparPrecosEan(): void {
    if (!Object.keys(E.precosEan).length) return showToast('Nenhum preço importado.');
    prepararModalExclusao('Apagar preços importados?', 'Os preços saem deste navegador. Para voltar a usar, importe a planilha de novo.');
    (document.getElementById('deleteModalOverlay') as HTMLElement).style.display = 'block';
    (document.getElementById('confirmDeleteBtn') as HTMLButtonElement).onclick = () => {
        E.precosEan = {};
        localStorage.removeItem('precosEan');
        closeDeleteModal();
        showToast('Preços EAN removidos!');
        renderPrecosEan();
    };
}

export function renderPrecosEan(): void {
    const termo = ((document.getElementById('buscaPrecos') as HTMLInputElement)?.value || '').trim();
    const todos = Object.entries(E.precosEan);
    const lista = termo ? todos.filter(([ean]) => ean.includes(termo)) : todos;
    (document.getElementById('contagemPrecos') as HTMLElement).textContent = inteiro(todos.length);
    listaVirtual(document.getElementById('listaPrecos') as HTMLElement, lista.length, 38, i => `
        <div class="flex h-full items-center justify-between border-b border-zinc-100 text-sm dark:border-zinc-800">
            <span class="tabular-nums text-zinc-700 dark:text-zinc-200">${esc(lista[i][0])}</span>
            <span class="font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">${brl(lista[i][1])}</span>
        </div>`, {
        vazio: todos.length ? estadoVazio('Nenhum EAN com essa pesquisa') : estadoVazio('Nenhum preço importado', 'Importe a planilha com as colunas EAN e Valor.'),
    });
}

// ===== MOTIVOS (tabela motivos; renomear também corrige as ocorrências antigas) =====
export function renderMotivosAjustes(): void {
    (document.getElementById('avisoMotivos') as HTMLElement).classList.toggle('hidden', E.tabelaMotivosOk);
    (document.getElementById('btnSalvarMotivo') as HTMLButtonElement).disabled = !E.tabelaMotivosOk;
    (document.getElementById('listaMotivosAjustes') as HTMLElement).innerHTML = E.motivos.map(m => `
        <li class="flex items-center gap-3 border-b border-zinc-100 py-2.5 last:border-0 dark:border-zinc-800">
            <span class="h-3 w-3 shrink-0 rounded-full" style="background:${esc(corMotivo(m.nome))}" aria-hidden="true"></span>
            <span class="min-w-0 flex-1 truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100">${esc(m.nome)}</span>
            ${pillMotivo(m.nome)}
            ${m.id ? `<div class="flex shrink-0 items-center">${BTN_EDITAR(`prepararEdicaoMotivo('${m.id}')`, m.nome)}${BTN_EXCLUIR(`removerItem('motivo', '${m.id}')`, m.nome)}</div>` : ''}
        </li>`).join('');
}

export function prepararEdicaoMotivo(id: string): void {
    const m = E.motivos.find(x => x.id === id);
    if (!m) return;
    (document.getElementById('editMotivoId') as HTMLInputElement).value = m.id;
    (document.getElementById('motivoNome') as HTMLInputElement).value = m.nome;
    (document.getElementById('motivoCor') as HTMLInputElement).value = m.cor;
    (document.getElementById('btnSalvarMotivo') as HTMLElement).textContent = 'Salvar';
    (document.getElementById('btnCancelarMotivo') as HTMLElement).classList.remove('hidden');
    (document.getElementById('motivoNome') as HTMLInputElement).focus();
}

export function cancelarEdicaoMotivo(): void {
    (document.getElementById('editMotivoId') as HTMLInputElement).value = '';
    (document.getElementById('motivoNome') as HTMLInputElement).value = '';
    (document.getElementById('motivoCor') as HTMLInputElement).value = '#64768a';
    (document.getElementById('btnSalvarMotivo') as HTMLElement).textContent = 'Adicionar';
    (document.getElementById('btnCancelarMotivo') as HTMLElement).classList.add('hidden');
}

export async function cadastrarMotivo(): Promise<void> {
    const id   = (document.getElementById('editMotivoId') as HTMLInputElement).value;
    const nome = (document.getElementById('motivoNome') as HTMLInputElement).value.trim();
    const cor  = (document.getElementById('motivoCor') as HTMLInputElement).value;
    if (!nome) return showToast('Nome do motivo é obrigatório!');
    if (E.motivos.some(m => m.id !== id && m.nome.toLowerCase() === nome.toLowerCase())) return showToast('Motivo já cadastrado!');
    const antigo = E.motivos.find(m => m.id === id);

    const res = id
        ? await supabase.from('motivos').update({ nome, cor }).eq('id', id).select('id,nome,cor').single()
        : await supabase.from('motivos').insert([{ nome, cor }]).select('id,nome,cor').single();
    if (res.error) return showToast('Erro ao salvar motivo: ' + res.error.message);

    // renomeou: as ocorrências guardam o nome, então seguem junto (sem trazer linhas de volta)
    if (antigo && antigo.nome !== nome) {
        const { error } = await supabase.from('ocorrencias').update({ motivo: nome }).eq('motivo', antigo.nome);
        if (error) showToast('Erro ao renomear nas ocorrências: ' + error.message);
        else E.ocorrencias.forEach(o => { if (o.motivo === antigo.nome) o.motivo = nome; });
    }
    const salvo = res.data as Motivo;
    E.motivos = id ? E.motivos.map(m => (m.id === id ? salvo : m)) : [...E.motivos.filter(m => m.id), salvo];
    showToast(id ? 'Motivo atualizado!' : 'Motivo salvo!');
    cancelarEdicaoMotivo();
    preencherSelectMotivos();
    render();
}

export function baixarTemplatePrecos(): void {
    baixarPlanilha([{ EAN: '', Valor: '' }], 'Preços', 'Template_Precos_EAN.xlsx', [20, 15]);
}
