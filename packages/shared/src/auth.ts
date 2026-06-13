import type { AuthUser } from './types';
import { supabase } from './supabase';

export let currentUser: AuthUser | null = null;

export async function carregarPerfil(): Promise<boolean> {
    try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.user) return false;
        const { data, error } = await supabase
            .from('usuarios')
            .select('*')
            .eq('id', session.user.id)
            .single();
        if (error || !data || !data.ativo) {
            if (!data || !data.ativo) await supabase.auth.signOut();
            return false;
        }
        currentUser = data as AuthUser;
        return true;
    } catch (err) {
        console.error('carregarPerfil error:', err);
        return false;
    }
}

export async function fazerLogin(codigo: string, senha: string): Promise<string | null> {
    const email = codigo.includes('@') ? codigo : codigo + '@usuario.ocorrencias';
    const { data, error } = await supabase.auth.signInWithPassword({ email, password: senha });
    if (error) {
        if (error.message.includes('Invalid login credentials')) return 'Código ou senha inválidos!';
        return 'Erro: ' + error.message;
    }
    const ok = await carregarPerfil();
    if (!ok) {
        await supabase.auth.signOut();
        return 'Usuário desativado ou não encontrado!';
    }
    return null;
}

export async function fazerLogout(): Promise<void> {
    await supabase.auth.signOut();
    currentUser = null;
}
