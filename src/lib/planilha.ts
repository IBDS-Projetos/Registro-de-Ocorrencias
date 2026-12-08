import type { MultiEanItem, Ocorrencia } from './tipos';

// XLSX é pesado (~400 kB): só baixa quando alguém exporta ou importa planilha
export const carregarXlsx = () => import('xlsx');

export type Mescla = { s: { r: number; c: number }; e: { r: number; c: number } };

// Uma aba só, com largura opcional por coluna e células mescladas
export async function baixarPlanilha(linhas: object[], aba: string, arquivo: string, larguras?: number[], mesclas?: Mescla[]): Promise<void> {
    const XLSX = await carregarXlsx();
    const ws = XLSX.utils.json_to_sheet(linhas);
    if (larguras) ws['!cols'] = larguras.map(wch => ({ wch }));
    if (mesclas?.length) ws['!merges'] = mesclas;
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, aba);
    XLSX.writeFile(wb, arquivo);
}

export function rankingOcorrencias(lista: Ocorrencia[]) {
    const rank: Record<string, { qtd: number; setor: string }> = {};
    lista.forEach(o => {
        rank[o.nome] ??= { qtd: 0, setor: o.setor || 'N/A' };
        rank[o.nome].qtd++;
    });
    return Object.entries(rank)
        .map(([nome, info]) => ({ Colaborador: nome, Setor: info.setor, Ocorrências: info.qtd }))
        .sort((a, b) => b.Ocorrências - a.Ocorrências);
}

// O campo ean guarda um EAN simples ou um JSON com vários; null quando não é lista
export function listaEans(ean?: string | null): MultiEanItem[] | null {
    if (!ean?.startsWith('[')) return null;
    try {
        const lista = JSON.parse(ean);
        return Array.isArray(lista) ? lista : null;
    } catch {
        return null;
    }
}

// Produtos (EAN) com mais ocorrências; motivo vazio = geral. Um EAN conta uma vez por lançamento;
// o valor vem de cada item nos lançamentos com vários EANs, e do lançamento quando o EAN é único.
export function rankingProdutos(lista: Ocorrencia[], motivo = ''): { ean: string; qtd: number; valor: number }[] {
    const rank: Record<string, { qtd: number; valor: number }> = {};
    for (const o of lista) {
        if (motivo && o.motivo !== motivo) continue;
        const itens = listaEans(o.ean)?.map(i => ({ ean: String(i.ean ?? '').trim(), valor: Number(i.valor) || 0 }))
            ?? [{ ean: o.ean?.trim() ?? '', valor: o.valor || 0 }];
        const vistos = new Set<string>();
        for (const { ean, valor } of itens) {
            if (!ean) continue;
            rank[ean] ??= { qtd: 0, valor: 0 };
            rank[ean].valor += valor;
            if (!vistos.has(ean)) { vistos.add(ean); rank[ean].qtd++; }
        }
    }
    return Object.entries(rank).map(([ean, r]) => ({ ean, ...r })).sort((a, b) => b.qtd - a.qtd || b.valor - a.valor);
}
