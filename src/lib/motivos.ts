import { COR } from './cores';
import { E } from './estado';
import type { Ocorrencia } from './tipos';
import { esc } from './ui';

// Motivos cadastrados + algum antigo que ainda aparece nas ocorrências
export function nomesMotivos(lista: Ocorrencia[] = []): string[] {
    const nomes = E.motivos.map(m => m.nome);
    lista.forEach(o => { if (o.motivo && !nomes.includes(o.motivo)) nomes.push(o.motivo); });
    return nomes;
}

// só cor hexadecimal: o valor vai para um atributo style, e texto livre ali vira CSS injetado
const COR_VALIDA = /^#[0-9a-f]{3,8}$/i;

export const corMotivo = (nome: string) => { const cor = E.motivos.find(m => m.nome === nome)?.cor || ''; return COR_VALIDA.test(cor) ? cor : COR.zinc400; };

export const pillMotivo = (nome: string) => `<span class="status-pill" style="--c:${esc(corMotivo(nome))}">${esc(nome)}</span>`;

export function preencherSelectMotivos(): void {
    const sel = document.getElementById('ocMotivo') as HTMLSelectElement;
    const atual = sel.value;
    sel.replaceChildren(new Option('Selecione', ''), ...E.motivos.map(m => new Option(m.nome, m.nome)));
    // ocorrência em edição com motivo que saiu do cadastro continua selecionável
    if (atual && !E.motivos.some(m => m.nome === atual)) sel.add(new Option(atual, atual));
    sel.value = atual;
}
