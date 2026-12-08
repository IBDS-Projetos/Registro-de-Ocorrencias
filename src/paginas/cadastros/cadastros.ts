import { emailDoCodigo, problemaSenha } from '../../layout/conta';
import { baixarPlanilha } from '../../lib/planilha';
import { ordenarLojas, ordenarSeparadores, render } from '../../lib/dados';
import { E } from '../../lib/estado';
import { supabase } from '../../lib/supabase';
import type { AuthUser, Loja, Separador } from '../../lib/tipos';
import { BTN_EDITAR, BTN_EXCLUIR, ICONE, alternarSecao, closeDeleteModal, confirmarDownload, esc, prepararModalExclusao, showToast, svg } from '../../lib/ui';

// ===== CRUD USUÁRIOS (admin) =====

export async function carregarUsuarios(): Promise<void> {
    const { data } = await supabase.from('usuarios').select('id,codigo,nome,funcao,ativo').order('nome');
    E.usuariosCadastrados = (data || []) as AuthUser[];
    renderizarListaUsuarios();
}

function renderizarListaUsuarios(): void {
    const count = document.getElementById('contagemUsers') as HTMLElement;
    if (count) count.textContent = String(E.usuariosCadastrados.length);
    const container = document.getElementById('listaUsuarios') as HTMLElement;
    container.innerHTML = E.usuariosCadastrados.map(u => {
        const inativo = !u.ativo;
        return `
        <li class="flex items-center justify-between gap-2 border-b border-zinc-100 py-2.5 last:border-0 dark:border-zinc-800 ${inativo ? 'opacity-50' : ''}">
            <div class="min-w-0">
                <p class="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100">${esc(u.nome)}</p>
                <p class="text-xs text-zinc-500 dark:text-zinc-400"><span class="tabular-nums">${esc(u.codigo)}</span> · ${u.funcao === 'admin' ? 'Administrador' : 'Usuário'}${inativo ? ' · <span class="text-bad dark:text-bad-light">Inativo</span>' : ''}</p>
            </div>
            ${u.id !== E.currentUser?.id ? `
            <div class="flex shrink-0 items-center">
                ${BTN_EDITAR(`editarUsuario('${u.id}')`, u.nome)}
                <button type="button" onclick="alternarAtivoUsuario('${u.id}')" class="btn-icon" title="${inativo ? 'Reativar' : 'Desativar'}" aria-label="${inativo ? 'Reativar' : 'Desativar'} ${esc(u.nome)}">${inativo
                    ? svg('M21 12a9 9 0 11-3-6.7L21 8M21 3v5h-5', 16)
                    : svg('M12 2v10M18.4 6.6a9 9 0 11-12.8 0', 16)}</button>
                ${BTN_EXCLUIR(`deletarUsuario('${u.id}')`, u.nome)}
            </div>` : `
            <span class="shrink-0 rounded-md bg-accent/20 px-2 py-0.5 text-xs font-semibold text-accent-hover dark:text-accent-light">Você</span>`}
        </li>`;
    }).join('');
}

export async function cadastrarUsuario(): Promise<void> {
    const editId = (document.getElementById('editUserId') as HTMLInputElement).value;
    const codigo = (document.getElementById('userEmail') as HTMLInputElement).value.trim().toLowerCase();
    const nome = (document.getElementById('userNome') as HTMLInputElement).value.trim().toUpperCase();
    const senha = (document.getElementById('userSenha') as HTMLInputElement).value;
    const funcao = (document.getElementById('userFuncao') as HTMLSelectElement).value;

    if (!codigo || !nome) return showToast('Usuário e Nome são obrigatórios!');

    if (editId) {
        const { error } = await supabase.from('usuarios').update({ nome, funcao }).eq('id', editId);
        if (error) return showToast('Erro ao atualizar.');
        showToast('Usuário atualizado!');
    } else {
        if (!senha) return showToast('Senha é obrigatória!');
        const fraca = problemaSenha(senha);
        if (fraca) return showToast(fraca);
        // cadastro pelo servidor (supabase/functions/criar-usuario): o cadastro público fica desligado
        // e só um admin logado consegue criar contas
        const { error } = await supabase.functions.invoke('criar-usuario', { body: { email: emailDoCodigo(codigo), nome, senha, funcao } });
        if (error) {
            // erro HTTP traz a Response em context; falha de rede/CORS (função ausente no preflight) traz outro erro
            const resp = (error as { context?: unknown }).context;
            if (!(resp instanceof Response)) return showToast('Erro: a função criar-usuario não respondeu. Confira se ela foi publicada no Supabase.');
            if (resp.status === 404) return showToast('Erro: a função criar-usuario ainda não foi publicada no Supabase.');
            const msg = await resp.json().then((j: { erro?: string }) => j.erro).catch(() => '') || error.message;
            return showToast('Erro: ' + msg);
        }
        showToast('Usuário cadastrado!');
    }

    cancelarEdicaoUser();
    await carregarUsuarios();
}

export async function alternarAtivoUsuario(id: string): Promise<void> {
    const u = E.usuariosCadastrados.find(item => item.id === id);
    if (!u) return;
    const { error } = await supabase.from('usuarios').update({ ativo: !u.ativo }).eq('id', id);
    if (error) return showToast('Erro ao alterar.');
    showToast(u.ativo ? 'Usuário desativado!' : 'Usuário reativado!');
    await carregarUsuarios();
}

export async function deletarUsuario(id: string): Promise<void> {
    const u = E.usuariosCadastrados.find(item => item.id === id);
    if (!u) return;
    if (u.id === E.currentUser?.id) return showToast('Você não pode excluir a si mesmo!');

    const overlay = document.getElementById('deleteModalOverlay') as HTMLElement;
    const icon = document.getElementById('deleteModalIcon') as HTMLElement;
    prepararModalExclusao('Excluir usuário?', `${u.codigo} - ${u.nome} não poderá mais entrar no sistema. Essa ação não pode ser desfeita.`);
    overlay.style.display = 'block';

    const btn = document.getElementById('confirmDeleteBtn') as HTMLButtonElement;
    btn.onclick = async () => {
        btn.onclick = null;
        const { error } = await supabase.rpc('deletar_usuario', { p_user_id: id });
        if (error) {
            icon.innerHTML = ICONE.alerta;
            icon.className = 'flex h-12 w-12 items-center justify-center rounded-full bg-accent/20 text-accent-hover dark:text-accent-light';
            (document.getElementById('deleteModalTitle') as HTMLElement).textContent = 'Não foi possível excluir';
            (document.getElementById('deleteModalMsg') as HTMLElement).textContent = error.message;
            return;
        }
        closeDeleteModal();
        showToast('Usuário excluído permanentemente!');
        await carregarUsuarios();
    };
}

export function editarUsuario(id: string): void {
    const u = E.usuariosCadastrados.find(item => item.id === id);
    if (!u) return;
    (document.getElementById('editUserId') as HTMLInputElement).value = u.id;
    (document.getElementById('userEmail') as HTMLInputElement).value = u.codigo;
    (document.getElementById('userNome') as HTMLInputElement).value = u.nome;
    (document.getElementById('userSenha') as HTMLInputElement).value = '';
    (document.getElementById('userSenha') as HTMLInputElement).placeholder = 'A senha não muda na edição';
    (document.getElementById('userFuncao') as HTMLSelectElement).value = u.funcao;
    (document.getElementById('btnSalvarUser') as HTMLElement).textContent = 'Atualizar';
    (document.getElementById('btnCancelarUser') as HTMLElement).classList.remove('hidden');
    (document.getElementById('userNome') as HTMLInputElement).focus();
}

export function cancelarEdicaoUser(): void {
    (document.getElementById('editUserId') as HTMLInputElement).value = '';
    (document.getElementById('userEmail') as HTMLInputElement).value = '';
    (document.getElementById('userNome') as HTMLInputElement).value = '';
    const senhaInput = document.getElementById('userSenha') as HTMLInputElement;
    senhaInput.value = '';
    senhaInput.placeholder = '8+ caracteres, letras e números';
    (document.getElementById('userFuncao') as HTMLSelectElement).value = 'user';
    (document.getElementById('btnSalvarUser') as HTMLElement).textContent = 'Salvar usuário';
    (document.getElementById('btnCancelarUser') as HTMLElement).classList.add('hidden');
}

export function prepararEdicaoSep(id: string): void {
    const s = E.separadores.find(item => item.id === id);
    if (!s) return;
    (document.getElementById('editSepId') as HTMLInputElement).value  = s.id;
    (document.getElementById('sepUser')   as HTMLInputElement).value  = s.user;
    (document.getElementById('sepNome')   as HTMLInputElement).value  = s.nome;
    (document.getElementById('sepSetor')  as HTMLInputElement).value  = s.setor || '';
    (document.getElementById('tituloSep') as HTMLElement).textContent = 'Editando colaborador';
    (document.getElementById('btnSalvarSep') as HTMLElement).textContent = 'Atualizar colaborador';
    (document.getElementById('sepNome') as HTMLInputElement).focus();
}

export async function cadastrarSeparador(): Promise<void> {
    const id    = (document.getElementById('editSepId') as HTMLInputElement).value;
    const user  = (document.getElementById('sepUser')   as HTMLInputElement).value.trim();
    const nome  = (document.getElementById('sepNome')   as HTMLInputElement).value.trim().toUpperCase();
    const setor = (document.getElementById('sepSetor')  as HTMLInputElement).value.trim().toUpperCase();
    if (!user || !nome) return showToast('Usuário e Nome são obrigatórios!');

    const res = id
        ? await supabase.from('separadores').update({ user, nome, setor }).eq('id', id).select('id,user,nome,setor').single()
        : await supabase.from('separadores').insert([{ user, nome, setor }]).select('id,user,nome,setor').single();

    if (res.error) showToast('Erro ao processar.');
    else {
        showToast(id ? 'Dados atualizados!' : 'Usuário salvo!');
        (document.getElementById('editSepId') as HTMLInputElement).value  = '';
        (document.getElementById('sepUser')   as HTMLInputElement).value  = '';
        (document.getElementById('sepNome')   as HTMLInputElement).value  = '';
        (document.getElementById('sepSetor')  as HTMLInputElement).value  = '';
        (document.getElementById('tituloSep')    as HTMLElement).textContent = 'Novo colaborador';
        (document.getElementById('btnSalvarSep') as HTMLElement).textContent = 'Salvar colaborador';
        const salvo = res.data as Separador;
        E.separadores = [...E.separadores.filter(s => s.id !== salvo.id), salvo];
        ordenarSeparadores();
        render();
    }
}

export function prepararEdicaoLoja(id: string): void {
    const l = E.lojas.find(item => item.id === id);
    if (!l) return;
    (document.getElementById('editLojaId') as HTMLInputElement).value = l.id;
    (document.getElementById('lojaNum')    as HTMLInputElement).value = l.numero;
    (document.getElementById('lojaNome')   as HTMLInputElement).value = l.nome;
    (document.getElementById('tituloLoja')    as HTMLElement).textContent = 'Editando loja';
    (document.getElementById('btnSalvarLoja') as HTMLElement).textContent = 'Atualizar loja';
    (document.getElementById('lojaNome') as HTMLInputElement).focus();
}

export async function cadastrarLoja(): Promise<void> {
    const id     = (document.getElementById('editLojaId') as HTMLInputElement).value;
    const numero = (document.getElementById('lojaNum')    as HTMLInputElement).value.trim();
    const nome   = (document.getElementById('lojaNome')   as HTMLInputElement).value.trim().toUpperCase();
    if (!numero || !nome) return showToast('Número e Nome da loja são obrigatórios!');

    const res = id
        ? await supabase.from('lojas').update({ numero, nome }).eq('id', id).select('id,numero,nome').single()
        : await supabase.from('lojas').insert([{ numero, nome }]).select('id,numero,nome').single();

    if (res.error) showToast('Erro ao processar loja.');
    else {
        showToast(id ? 'Loja atualizada!' : 'Loja salva!');
        (document.getElementById('editLojaId') as HTMLInputElement).value = '';
        (document.getElementById('lojaNum')    as HTMLInputElement).value = '';
        (document.getElementById('lojaNome')   as HTMLInputElement).value = '';
        (document.getElementById('tituloLoja')    as HTMLElement).textContent = 'Nova loja';
        (document.getElementById('btnSalvarLoja') as HTMLElement).textContent = 'Salvar loja';
        const salva = res.data as Loja;
        E.lojas = [...E.lojas.filter(l => l.id !== salva.id), salva];
        ordenarLojas();
        render();
    }
}

export function renderCadastros(): void {

    (document.getElementById('contagemEquipe') as HTMLElement).innerText = String(E.separadores.length);
    (document.getElementById('contagemLojas') as HTMLElement).innerText = String(E.lojas.length);

    (document.getElementById('listaSeparadores') as HTMLElement).innerHTML = E.separadores.map(s => `
        <li class="flex items-center justify-between gap-2 border-b border-zinc-100 py-2.5 last:border-0 dark:border-zinc-800">
            <div class="min-w-0">
                <p class="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100">${esc(s.nome)}</p>
                <p class="text-xs text-zinc-500 dark:text-zinc-400"><span class="tabular-nums">${esc(s.user)}</span>${s.setor ? ` · ${esc(s.setor)}` : ''}</p>
            </div>
            <div class="flex shrink-0 items-center">
                ${BTN_EDITAR(`prepararEdicaoSep('${s.id}')`, s.nome)}
                ${BTN_EXCLUIR(`removerItem('sep', '${s.id}')`, s.nome)}
            </div>
        </li>`).join('');

    (document.getElementById('listaLojasSidebar') as HTMLElement).innerHTML = E.lojas.map(l => `
        <li class="flex items-center justify-between gap-2 border-b border-zinc-100 py-2.5 last:border-0 dark:border-zinc-800">
            <div class="flex min-w-0 items-baseline gap-2">
                <span class="w-10 shrink-0 text-sm font-semibold tabular-nums text-zinc-500 dark:text-zinc-400">${esc(l.numero)}</span>
                <span class="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100">${esc(l.nome)}</span>
            </div>
            <div class="flex shrink-0 items-center">
                ${BTN_EDITAR(`prepararEdicaoLoja('${l.id}')`, l.nome)}
                ${BTN_EXCLUIR(`removerItem('loja', '${l.id}')`, l.nome)}
            </div>
        </li>`).join('');
    // a lista foi refeita: mantém a pesquisa que estava digitada
    filtrarUsuarios();
    filtrarLojasSidebar();
}

export function exportarColaboradores(): void {
    if (!E.separadores.length) return showToast('Nenhum colaborador cadastrado!');
    confirmarDownload('Deseja baixar a lista de colaboradores?', () => {
        baixarPlanilha(E.separadores.map(s => ({ Usuário: s.user, Nome: s.nome, Setor: s.setor || 'N/A' })), 'Colaboradores', 'Colaboradores.xlsx', [15, 35, 20]);
        showToast('Colaboradores exportados!');
    });
}

function filtrarLista(buscaId: string, listaId: string): void {
    const termo = (document.getElementById(buscaId) as HTMLInputElement).value.toLowerCase();
    document.querySelectorAll<HTMLElement>(`#${listaId} li`).forEach(item => {
        item.style.display = item.textContent?.toLowerCase().includes(termo) ? '' : 'none';
    });
}

export const filtrarUsuarios = () => filtrarLista('buscaUser', 'listaSeparadores');

export function setupDrawerEnterNavigation(): void {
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

export function toggleColaboradores(): void {
    alternarSecao('colabBody', 'colabChevron');
}

export function toggleLojas(): void {
    alternarSecao('lojasBody', 'lojasChevron');
}

export function toggleUsers(): void {
    alternarSecao('usersBody', 'usersChevron');
}

export const filtrarLojasSidebar = () => filtrarLista('buscaLojasSidebar', 'listaLojasSidebar');

export function exportarLojas(): void {
    if (!E.lojas.length) return showToast('Nenhuma loja cadastrada!');
    confirmarDownload('Deseja baixar a lista de lojas?', () => {
        baixarPlanilha(E.lojas.map(l => ({ Número: l.numero, Nome: l.nome })), 'Lojas', 'Lojas.xlsx', [10, 40]);
        showToast('Lojas exportadas!');
    });
}
