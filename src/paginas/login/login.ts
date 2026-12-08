import { emailDoCodigo, fecharPerfil } from '../../layout/conta';
import { atualizarVisibilidadeAdmin } from '../../layout/layout';
import { carregarDados } from '../../lib/dados';
import { E } from '../../lib/estado';
import { supabase } from '../../lib/supabase';
import type { AuthUser } from '../../lib/tipos';
import { carregarUsuarios } from '../cadastros/cadastros';
import { showApp, showLogin } from '../../roteador';

export async function carregarPerfil(): Promise<boolean> {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) return false;
    const { data } = await supabase
        .from('usuarios')
        .select('id,codigo,nome,funcao,ativo')
        .eq('id', session.user.id)
        .single();
    if (!data || !data.ativo) {
        await supabase.auth.signOut();
        return false;
    }
    E.currentUser = data as AuthUser;
    return true;
}

// ===== Freio contra adivinhação de senha =====
// A partir da 5ª senha errada, cada nova tentativa espera 30 s, 1 min, 2 min... (até 15 min).
// shortcut: vale só para este navegador; o limite de verdade fica no Supabase (Auth > Rate Limits e CAPTCHA)
const CHAVE_BLOQUEIO = 'loginBloqueio';
const LIVRES = 5;

function lerBloqueio(): { falhas: number; ate: number } {
    try { return { falhas: 0, ate: 0, ...JSON.parse(localStorage.getItem(CHAVE_BLOQUEIO) || '{}') }; } catch { return { falhas: 0, ate: 0 }; }
}

function registrarFalha(): string {
    const b = lerBloqueio();
    b.falhas++;
    if (b.falhas >= LIVRES) b.ate = Date.now() + Math.min(30_000 * 2 ** (b.falhas - LIVRES), 15 * 60_000);
    localStorage.setItem(CHAVE_BLOQUEIO, JSON.stringify(b));
    return b.ate > Date.now() ? mensagemBloqueio(b.ate) : 'Código ou senha inválidos!';
}

function mensagemBloqueio(ate: number): string {
    const s = Math.ceil((ate - Date.now()) / 1000);
    return `Muitas tentativas erradas. Tente de novo em ${s >= 60 ? `${Math.ceil(s / 60)} min` : `${s} s`}.`;
}

async function fazerLogin(codigo: string, senha: string): Promise<string | null> {
    const email = emailDoCodigo(codigo);
    const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
    if (error) {
        if (error.status === 429) return 'Muitas tentativas. Aguarde alguns minutos e tente de novo.';
        if (error.message.includes('Invalid login credentials')) return registrarFalha();
        return 'Erro: ' + error.message;
    }
    localStorage.removeItem(CHAVE_BLOQUEIO);
    // carregarPerfil já encerra a sessão de quem está inativo
    if (!(await carregarPerfil())) return 'Usuário desativado ou não encontrado!';
    atualizarVisibilidadeAdmin();
    showApp();
    if (E.currentUser?.funcao === 'admin') await carregarUsuarios();
    await carregarDados();
    return null;
}

export async function fazerLogout(): Promise<void> {
    fecharPerfil();
    await supabase.auth.signOut();
    // sai sem deixar dados do período na memória para o próximo login
    Object.assign(E, { currentUser: null, ocorrencias: [], usuariosCadastrados: [], periodoCarregado: null, editOccId: null });
    showLogin(false);
}

export function setupLoginForm(): void {
    const form = document.getElementById('loginForm') as HTMLFormElement;
    const errorEl = document.getElementById('loginError') as HTMLElement;
    const btn = document.getElementById('loginBtn') as HTMLButtonElement;

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        // bloqueado: nem chega a perguntar ao servidor
        const { ate } = lerBloqueio();
        if (ate > Date.now()) {
            errorEl.textContent = mensagemBloqueio(ate);
            errorEl.classList.remove('hidden');
            return;
        }
        errorEl.classList.add('hidden');
        btn.disabled = true;
        btn.textContent = 'Entrando...';
        const codigo = (document.getElementById('loginCodigo') as HTMLInputElement).value.trim();
        const senha = (document.getElementById('loginSenha') as HTMLInputElement).value;
        const err = await fazerLogin(codigo, senha);
        if (err) {
            errorEl.textContent = err;
            errorEl.classList.remove('hidden');
        }
        btn.disabled = false;
        btn.textContent = 'Entrar';
    });
}
