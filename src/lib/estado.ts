import { COR } from './cores';
import type { AuthUser, Loja, Motivo, Ocorrencia, Separador } from './tipos';

export const MOTIVOS_PADRAO: Motivo[] = [
    { id: '', nome: 'Avaria', cor: COR.bad },
    { id: '', nome: 'Sobras', cor: COR.good },
    { id: '', nome: 'Faltas', cor: COR.accent },
    { id: '', nome: 'Não definido', cor: COR.zinc400 },
];

// Estado compartilhado entre as páginas (um objeto só: módulos não podem reatribuir `let` importado)
export const E = {
    currentUser: (null) as AuthUser | null,
    abaAtiva: ('ocorrencias') as 'ocorrencias' | 'valor' | 'chamados' | 'produtos',
    voltarAposLogin: '',
    paginasProntas: false,
    usuariosCadastrados: ([]) as AuthUser[],
    separadores: ([]) as Separador[],
    ocorrencias: ([]) as Ocorrencia[],
    lojas: ([]) as Loja[],
    pendenciaDuplicidade: (null) as Omit<Ocorrencia, 'id' | 'created_at'> | null,
    editOccId: (null) as string | null,
    pendenciaDownload: (null) as (() => void) | null,
    pendenciaCancelDownload: (null) as (() => void) | null,
    ultimoFiltroConfirmado: { inicio: '', fim: '' },
    precosEan: ((() => { try { return JSON.parse(localStorage.getItem('precosEan') || '{}'); } catch { return {}; } })()) as Record<string, number>,
    modoSeparadores: ('volume') as 'ocorrencias' | 'volume',
    motivos: (MOTIVOS_PADRAO) as Motivo[],
    tabelaMotivosOk: true,
    periodoCarregado: (null) as { inicio: string; fim: string } | null,
};
