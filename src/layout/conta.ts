import { atualizarVisibilidadeAdmin } from './layout';
import { E } from '../lib/estado';
import { supabase } from '../lib/supabase';
import { comBotaoOcupado, showToast } from '../lib/ui';

// ===== MENU DA CONTA (mesmo do UserMenu da Dashboard) =====
export const emailDoCodigo = (codigo: string) => (codigo.includes('@') ? codigo : codigo + '@usuario.ocorrencias');

// Senha de 6 números cai em minutos num ataque de adivinhação: pede 8+ com letra e número
export function problemaSenha(senha: string): string {
    if (senha.length < 8) return 'A senha precisa ter no mínimo 8 caracteres.';
    if (!/[a-z]/i.test(senha) || !/\d/.test(senha)) return 'A senha precisa ter letras e números.';
    return '';
}

export function alternarMenuPerfil(e?: Event): void {
    e?.stopPropagation();
    const menu = document.getElementById('menuPerfil') as HTMLElement;
    if (!menu.classList.contains('hidden')) return fecharPerfil();
    if (!E.currentUser) return;
    (document.getElementById('perfilAvatar') as HTMLElement).textContent = E.currentUser.nome.trim().charAt(0).toUpperCase();
    (document.getElementById('perfilNome') as HTMLElement).textContent = E.currentUser.nome;
    (document.getElementById('perfilCodigo') as HTMLElement).textContent = `@${E.currentUser.codigo}`;
    (document.getElementById('perfilFuncaoTexto') as HTMLElement).textContent = E.currentUser.funcao === 'admin' ? 'Administrador' : 'Usuário';
    // fixo na tela: abre acima do botão, encostado à esquerda dele, sem sair da janela
    const btn = document.getElementById('btnLogout') as HTMLElement;
    const r = btn.getBoundingClientRect();
    menu.style.left = `${Math.max(8, Math.min(r.left, window.innerWidth - 288 - 8))}px`;
    menu.style.bottom = `${window.innerHeight - r.top + 8}px`;
    menu.classList.remove('hidden');
    btn.setAttribute('aria-expanded', 'true');
    (menu.querySelector('.menu-item') as HTMLElement)?.focus();
}

export function fecharPerfil(): void {
    document.getElementById('menuPerfil')?.classList.add('hidden');
    document.getElementById('btnLogout')?.setAttribute('aria-expanded', 'false');
}

export function setupMenuPerfil(): void {
    const menu = document.getElementById('menuPerfil') as HTMLElement;
    menu.addEventListener('click', e => e.stopPropagation());
    document.addEventListener('click', fecharPerfil);
    window.addEventListener('resize', fecharPerfil);
    document.addEventListener('keydown', e => {
        if (e.key !== 'Escape') return;
        if (!menu.classList.contains('hidden')) { fecharPerfil(); (document.getElementById('btnLogout') as HTMLElement).focus(); }
        else fecharModalConta();
    });
}

function erroConta(modal: 'nome' | 'senha', msg: string): void {
    const el = document.getElementById(`${modal}ModalErro`) as HTMLElement;
    el.textContent = msg;
    el.classList.toggle('hidden', !msg);
}

export function abrirModalConta(modal: 'nome' | 'senha'): void {
    if (!E.currentUser) return;
    fecharPerfil();
    erroConta(modal, '');
    if (modal === 'nome') (document.getElementById('perfilNomeInput') as HTMLInputElement).value = E.currentUser.nome;
    else ['perfilSenhaAtual', 'perfilSenhaNova', 'perfilSenhaConfirma'].forEach(id => { (document.getElementById(id) as HTMLInputElement).value = ''; });
    (document.getElementById(`${modal}ModalOverlay`) as HTMLElement).style.display = 'block';
    (document.getElementById(modal === 'nome' ? 'perfilNomeInput' : 'perfilSenhaAtual') as HTMLInputElement).focus();
}

export function fecharModalConta(): void {
    ['nomeModalOverlay', 'senhaModalOverlay'].forEach(id => { (document.getElementById(id) as HTMLElement).style.display = 'none'; });
}

export async function salvarNomeConta(): Promise<void> {
    const nome = (document.getElementById('perfilNomeInput') as HTMLInputElement).value.trim().toUpperCase();
    if (!nome) return erroConta('nome', 'Informe o nome.');
    if (!E.currentUser) return;
    if (nome === E.currentUser.nome) return fecharModalConta();
    await comBotaoOcupado('nomeModalBtn', 'Salvando...', async () => {
        const { error } = await supabase.from('usuarios').update({ nome }).eq('id', E.currentUser!.id);
        if (error) return erroConta('nome', error.message);
        E.currentUser!.nome = nome;
        atualizarVisibilidadeAdmin();
        fecharModalConta();
        showToast('Nome atualizado com sucesso!');
    });
}

export async function salvarSenhaConta(): Promise<void> {
    const atual = (document.getElementById('perfilSenhaAtual') as HTMLInputElement).value;
    const nova = (document.getElementById('perfilSenhaNova') as HTMLInputElement).value;
    const confirma = (document.getElementById('perfilSenhaConfirma') as HTMLInputElement).value;
    if (!atual || !nova || !confirma) return erroConta('senha', 'Preencha todos os campos.');
    const fraca = problemaSenha(nova);
    if (fraca) return erroConta('senha', fraca);
    if (nova === atual) return erroConta('senha', 'A nova senha precisa ser diferente da atual.');
    if (nova !== confirma) return erroConta('senha', 'As senhas não conferem.');
    if (!E.currentUser) return;
    await comBotaoOcupado('senhaModalBtn', 'Salvando...', async () => {
        // confere a senha atual entrando de novo com ela antes de trocar
        const { error: errAtual } = await supabase.auth.signInWithPassword({ email: emailDoCodigo(E.currentUser!.codigo), password: atual });
        if (errAtual) return erroConta('senha', 'Senha atual incorreta.');
        const { error } = await supabase.auth.updateUser({ password: nova });
        if (error) return erroConta('senha', error.message);
        fecharModalConta();
        showToast('Senha alterada com sucesso!');
    });
}
