// ===== AUTH COM SUPABASE AUTH + RLS =====

export interface AuthUser {
    id: string;
    codigo: string;
    nome: string;
    funcao: 'admin' | 'user';
    ativo: boolean;
}

export interface Separador {
    id: string;
    user: string;
    nome: string;
    setor?: string;
}

export interface Loja {
    id: string;
    numero: string;
    nome: string;
}

export interface MultiEanItem {
    ean: string;
    volume: number;
    valor: number;
}

export interface Ocorrencia {
    id: string;
    user: string;
    nome: string;
    setor?: string;
    motivo: string;
    loja: string;
    nfe?: string;
    chamado?: string;
    ean?: string | null;
    data: string;
    volume?: number | null;
    valor?: number | null;
    created_at?: string;
}

export interface Motivo { id: string; nome: string; cor: string; }
