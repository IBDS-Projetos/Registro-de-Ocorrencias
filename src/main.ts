import './styles.css';
import { createClient } from '@supabase/supabase-js';
import * as XLSX from 'xlsx';
import PptxGenJS from 'pptxgenjs';
import { Chart, BarController, BarElement, CategoryScale, LinearScale, Tooltip, Legend, ArcElement, DoughnutController } from 'chart.js';

Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip, Legend, ArcElement, DoughnutController);

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

if (!supabaseUrl || !supabaseKey) {
    const missing: string[] = [];
    if (!supabaseUrl) missing.push('VITE_SUPABASE_URL');
    if (!supabaseKey) missing.push('VITE_SUPABASE_ANON_KEY');
    document.body.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:center;height:100vh;font-family:sans-serif;flex-direction:column;gap:1.2rem;background:#0f172a;color:#f8fafc;padding:2rem">
        <h2 style="font-size:1.4rem;font-weight:bold;margin:0">⚙️ Variável(is) de ambiente não encontrada(s)</h2>
        <div style="background:#1e293b;border:1px solid #334155;border-radius:8px;padding:1.2rem;max-width:520px;width:100%">
            <p style="color:#f87171;margin:0 0 .8rem;font-size:.95rem">Faltando: <strong>${missing.join(', ')}</strong></p>
            <ol style="color:#cbd5e1;font-size:.88rem;line-height:1.8;margin:0;padding-left:1.2rem">
                <li>O arquivo <code style="background:#0f172a;padding:1px 5px;border-radius:3px">.env</code> deve existir na raiz do projeto</li>
                <li>Conteúdo esperado:<br><pre style="background:#0f172a;padding:.6rem;border-radius:4px;margin:.4rem 0 0;font-size:.82rem">VITE_SUPABASE_URL=https://xxx.supabase.co\nVITE_SUPABASE_ANON_KEY=eyJhbGci...</pre></li>
                <li>Após salvar o <code style="background:#0f172a;padding:1px 5px;border-radius:3px">.env</code>, reinicie o servidor com <code style="background:#0f172a;padding:1px 5px;border-radius:3px">npm run dev</code></li>
            </ol>
        </div>
    </div>`;
    throw new Error(`Variáveis de ambiente faltando: ${missing.join(', ')}`);
}

const supabase = createClient(supabaseUrl, supabaseKey);

// ===== AUTH COM SUPABASE AUTH + RLS =====

interface AuthUser {
    id: string;
    codigo: string;
    nome: string;
    funcao: 'admin' | 'user';
    ativo: boolean;
}

let currentUser: AuthUser | null = null;
let abaAtiva: 'ocorrencias' | 'valor' | 'chamados' = 'ocorrencias';

function showApp(): void {
    const loginScreen = document.getElementById('loginScreen');
    const appContent = document.getElementById('appContent');
    if (loginScreen) loginScreen.style.display = 'none';
    if (appContent) appContent.style.display = 'block';
}

function showLogin(): void {
    const loginScreen = document.getElementById('loginScreen');
    const appContent = document.getElementById('appContent');
    const logoutBtn = document.getElementById('btnLogout') as HTMLElement;
    if (loginScreen) loginScreen.style.display = 'flex';
    if (appContent) appContent.style.display = 'none';
    if (logoutBtn) logoutBtn.style.display = 'none';
    (document.getElementById('loginCodigo') as HTMLInputElement).value = '';
    (document.getElementById('loginSenha') as HTMLInputElement).value = '';
}

function atualizarVisibilidadeAdmin(): void {
    const sidebarSection = document.getElementById('adminUserSection') as HTMLElement;
    const drawerSection = document.getElementById('adminUserDrawerSection') as HTMLElement;
    const logoutBtn = document.getElementById('btnLogout') as HTMLElement;
    const isAdmin = currentUser?.funcao === 'admin';
    sidebarSection?.classList.toggle('hidden', !isAdmin);
    drawerSection?.classList.toggle('hidden', !isAdmin);
    if (logoutBtn) logoutBtn.style.display = currentUser ? '' : 'none';
}

async function carregarPerfil(): Promise<boolean> {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) return false;
    const { data } = await supabase
        .from('usuarios')
        .select('*')
        .eq('id', session.user.id)
        .single();
    if (!data || !data.ativo) {
        await supabase.auth.signOut();
        return false;
    }
    currentUser = data as AuthUser;
    return true;
}

async function fazerLogin(codigo: string, senha: string): Promise<string | null> {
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
    atualizarVisibilidadeAdmin();
    showApp();
    if (currentUser?.funcao === 'admin') await carregarUsuarios();
    await carregarDados();
    return null;
}

async function fazerLogout(): Promise<void> {
    fecharPerfil();
    await supabase.auth.signOut();
    currentUser = null;
    showLogin();
}

function abrirPerfil(): void {
    if (!currentUser) return;
    const overlay = document.getElementById('perfilModalOverlay') as HTMLElement;
    (document.getElementById('perfilNome') as HTMLElement).textContent = currentUser.nome;
    (document.getElementById('perfilEmail') as HTMLElement).textContent = currentUser.codigo;
    (document.getElementById('perfilNomeInput') as HTMLInputElement).value = currentUser.nome;
    (document.getElementById('perfilSenhaInput') as HTMLInputElement).value = '';
    (document.getElementById('perfilAvatar') as HTMLElement).textContent = currentUser.nome.charAt(0);
    overlay.style.display = 'block';
}

function fecharPerfil(): void {
    (document.getElementById('perfilModalOverlay') as HTMLElement).style.display = 'none';
}

async function salvarPerfil(): Promise<void> {
    const nome = (document.getElementById('perfilNomeInput') as HTMLInputElement).value.trim().toUpperCase();
    const senha = (document.getElementById('perfilSenhaInput') as HTMLInputElement).value;
    if (!nome) return showToast('Nome não pode ficar vazio!');
    let erros: string[] = [];
    if (nome !== currentUser?.nome) {
        const { error } = await supabase.from('usuarios').update({ nome }).eq('id', currentUser!.id);
        if (error) erros.push('nome');
    }
    if (senha) {
        if (senha.length < 6) return showToast('Senha deve ter no mínimo 6 caracteres!');
        const { error } = await supabase.auth.updateUser({ password: senha });
        if (error) erros.push('senha');
    }
    if (nome === currentUser?.nome && !senha) {
        fecharPerfil();
        return showToast('Nenhuma alteração.');
    }
    if (erros.length) return showToast('Erro ao salvar: ' + erros.join(' e ') + '.');
    if (currentUser) currentUser.nome = nome;
    (document.getElementById('perfilNome') as HTMLElement).textContent = nome;
    showToast('Dados atualizados!');
    fecharPerfil();
}

function setupLoginForm(): void {
    const form = document.getElementById('loginForm') as HTMLFormElement;
    const errorEl = document.getElementById('loginError') as HTMLElement;
    const btn = document.getElementById('loginBtn') as HTMLButtonElement;

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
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

// ===== CRUD USUÁRIOS (admin) =====
let usuariosCadastrados: AuthUser[] = [];

async function carregarUsuarios(): Promise<void> {
    const { data } = await supabase.from('usuarios').select('*').order('nome');
    usuariosCadastrados = (data || []) as AuthUser[];
    renderizarListaUsuarios();
}

function renderizarListaUsuarios(): void {
    const count = document.getElementById('contagemUsers') as HTMLElement;
    if (count) count.textContent = String(usuariosCadastrados.length);
    const container = document.getElementById('listaUsuarios') as HTMLElement;
    container.innerHTML = usuariosCadastrados.map(u => {
        const inativo = !u.ativo;
        return `
        <li class="flex justify-between items-center p-3 bg-white/5 border border-white/5 rounded-xl text-[10px] group ${inativo ? 'opacity-50' : ''}">
            <div class="flex flex-col min-w-0">
                <span class="text-rose-400 font-bold">${u.codigo}</span>
                <span class="uppercase text-white font-medium truncate">${u.nome}</span>
                <div class="flex gap-2 text-[8px]">
                    <span class="${u.funcao === 'admin' ? 'text-rose-500' : 'text-blue-400'} font-bold">${u.funcao === 'admin' ? 'Admin' : 'Usuário'}</span>
                    ${inativo ? '<span class="text-red-400">Inativo</span>' : ''}
                </div>
            </div>
            ${u.id !== currentUser?.id ? `
            <div class="flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                <button onclick="editarUsuario('${u.id}')" class="btn-edit-min" title="Editar">
                    <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"/></svg>
                </button>
                <button onclick="alternarAtivoUsuario('${u.id}')" class="text-slate-500 dark:text-slate-400 hover:text-${inativo ? 'green' : 'red'}-400 transition-colors" title="${inativo ? 'Reativar' : 'Desativar'}">${inativo ? '↻' : '✕'}</button>
                <button onclick="deletarUsuario('${u.id}')" class="text-slate-500 dark:text-slate-400 hover:text-red-400 transition-colors" title="Excluir permanentemente">
                    <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
                </button>
            </div>` : `
            <span class="text-[9px] text-rose-400 font-bold shrink-0">Você</span>`}
        </li>`;
    }).join('');
}

async function cadastrarUsuario(): Promise<void> {
    const editId = (document.getElementById('editUserId') as HTMLInputElement).value;
    let email = (document.getElementById('userEmail') as HTMLInputElement).value.trim().toLowerCase();
    const nome = (document.getElementById('userNome') as HTMLInputElement).value.trim().toUpperCase();
    const senha = (document.getElementById('userSenha') as HTMLInputElement).value;
    const funcao = (document.getElementById('userFuncao') as HTMLSelectElement).value;

    if (!email || !nome) return showToast('Usuário e Nome são obrigatórios!');
    if (!email.includes('@')) email += '@usuario.ocorrencias';

    if (editId) {
        const { error } = await supabase.from('usuarios').update({ nome, funcao }).eq('id', editId);
        if (error) return showToast('Erro ao atualizar.');
        showToast('Usuário atualizado!');
    } else {
        if (!senha) return showToast('Senha é obrigatória!');
        if (senha.length < 6) return showToast('Senha deve ter no mínimo 6 caracteres!');
        const { data: { session: adminSession } } = await supabase.auth.getSession();
        const { error: signUpError } = await supabase.auth.signUp({
            email,
            password: senha,
            options: { data: { nome, funcao } }
        });
        if (signUpError) {
            if (signUpError.message.includes('already exists')) return showToast('Email já cadastrado!');
            if (signUpError.message.includes('Password should be at least')) return showToast('Senha muito curta! Mínimo de 6 caracteres exigido pelo sistema.');
            return showToast('Erro: ' + signUpError.message);
        }
        if (adminSession) {
            await supabase.auth.setSession({ access_token: adminSession.access_token, refresh_token: adminSession.refresh_token });
        }
        showToast('Usuário cadastrado!');
    }

    limparFormularioUser();
    await carregarUsuarios();
}

async function alternarAtivoUsuario(id: string): Promise<void> {
    const u = usuariosCadastrados.find(item => item.id === id);
    if (!u) return;
    const { error } = await supabase.from('usuarios').update({ ativo: !u.ativo }).eq('id', id);
    if (error) return showToast('Erro ao alterar.');
    showToast(u.ativo ? 'Usuário desativado!' : 'Usuário reativado!');
    await carregarUsuarios();
}

async function deletarUsuario(id: string): Promise<void> {
    const u = usuariosCadastrados.find(item => item.id === id);
    if (!u) return;
    if (u.id === currentUser?.id) return showToast('Você não pode excluir a si mesmo!');

    const overlay = document.getElementById('deleteModalOverlay') as HTMLElement;
    const icon = document.getElementById('deleteModalIcon') as HTMLElement;
    icon.textContent = '🗑️';
    icon.className = 'w-16 h-16 bg-red-50 dark:bg-red-900/30 text-red-500 rounded-full flex items-center justify-center mx-auto mb-6 text-2xl';
    (document.getElementById('deleteModalTitle') as HTMLElement).textContent = 'Excluir usuário?';
    (document.getElementById('deleteModalMsg') as HTMLElement).textContent = `Tem certeza que deseja excluir permanentemente "${u.codigo} - ${u.nome}"? Ele será removido do sistema de login.`;
    overlay.style.display = 'block';

    const btn = document.getElementById('confirmDeleteBtn') as HTMLButtonElement;
    btn.onclick = async () => {
        btn.onclick = null;
        const { error } = await supabase.rpc('deletar_usuario', { p_user_id: id });
        if (error) {
            icon.textContent = '⚠️';
            icon.className = 'w-16 h-16 bg-amber-50 dark:bg-amber-900/30 text-amber-500 rounded-full flex items-center justify-center mx-auto mb-6 text-2xl';
            (document.getElementById('deleteModalTitle') as HTMLElement).textContent = 'Erro';
            (document.getElementById('deleteModalMsg') as HTMLElement).textContent = error.message;
            return;
        }
        closeDeleteModal();
        showToast('Usuário excluído permanentemente!');
        await carregarUsuarios();
    };
}

function editarUsuario(id: string): void {
    const u = usuariosCadastrados.find(item => item.id === id);
    if (!u) return;
    const dr = document.getElementById('adminDrawer') as HTMLElement;
    if (!dr.classList.contains('open')) toggleDrawer();
    (document.getElementById('editUserId') as HTMLInputElement).value = u.id;
    (document.getElementById('userEmail') as HTMLInputElement).value = u.codigo;
    (document.getElementById('userNome') as HTMLInputElement).value = u.nome;
    (document.getElementById('userSenha') as HTMLInputElement).value = '';
    (document.getElementById('userSenha') as HTMLInputElement).placeholder = 'Deixe vazio para manter';
    (document.getElementById('userFuncao') as HTMLSelectElement).value = u.funcao;
    (document.getElementById('btnSalvarUser') as HTMLElement).textContent = 'Atualizar';
    (document.getElementById('btnCancelarUser') as HTMLElement).classList.remove('hidden');
    dr.scrollTo({ top: 0, behavior: 'smooth' });
}

function cancelarEdicaoUser(): void {
    limparFormularioUser();
}

function limparFormularioUser(): void {
    (document.getElementById('editUserId') as HTMLInputElement).value = '';
    (document.getElementById('userEmail') as HTMLInputElement).value = '';
    (document.getElementById('userNome') as HTMLInputElement).value = '';
    const senhaInput = document.getElementById('userSenha') as HTMLInputElement;
    senhaInput.value = '';
    senhaInput.placeholder = 'Senha';
    (document.getElementById('userFuncao') as HTMLSelectElement).value = 'user';
    (document.getElementById('btnSalvarUser') as HTMLElement).textContent = 'Salvar Usuário';
    (document.getElementById('btnCancelarUser') as HTMLElement).classList.add('hidden');
}

interface Separador {
    id: string;
    user: string;
    nome: string;
    setor?: string;
}

interface Loja {
    id: string;
    numero: string;
    nome: string;
}

interface MultiEanItem {
    ean: string;
    volume: number;
    valor: number;
}

interface Ocorrencia {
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

let separadores: Separador[] = [];
let ocorrencias: Ocorrencia[] = [];
let lojas: Loja[] = [];
let pendenciaDuplicidade: Omit<Ocorrencia, 'id' | 'created_at'> | null = null;
let editOccId: string | null = null;
let pendenciaDownload: (() => void) | null = null;
let pendenciaCancelDownload: (() => void) | null = null;
let ultimoFiltroConfirmado = { inicio: '', fim: '' };
let chartSeparadores: Chart | null = null;
let chartLojas: Chart | null = null;
let chartMotivos: Chart | null = null;
let chartValorSeparadores: Chart | null = null;
let exibirNumerosGraficos = false;
let precosEan: Record<string, number> = {};
try {
    const saved = localStorage.getItem('precosEan');
    if (saved) precosEan = JSON.parse(saved);
} catch { /* ignore */ }
let modoSeparadores: 'ocorrencias' | 'volume' = 'volume';

async function carregarDados(): Promise<void> {
    try {
        const [sep, lj] = await Promise.all([
            supabase.from('separadores').select('*').order('user', { ascending: true }),
            supabase.from('lojas').select('*').order('numero', { ascending: true }),
        ]);

        separadores = (sep.data || []) as Separador[];
        lojas       = (lj.data  || []) as Loja[];

        const dtInicio = (document.getElementById('rankDataInicio') as HTMLInputElement)?.value || '';
        const dtFim    = (document.getElementById('rankDataFim')    as HTMLInputElement)?.value || '';

        let query = supabase.from('ocorrencias').select('*').order('created_at', { ascending: false });
        if (dtInicio) query = query.gte('data', dtInicio);
        if (dtFim)    query = query.lte('data', dtFim);
        const { data: ocorr } = await query;

        ocorrencias = (ocorr || []) as Ocorrencia[];
        render();
    } catch (err) {
        console.error('Erro Supabase:', err);
    }
}

function showToast(msg: string): void {
    const toast = document.getElementById('toast') as HTMLElement;
    const toastMsg = document.getElementById('toastMsg') as HTMLElement;
    toastMsg.textContent = msg;
    toast.classList.remove('hiding');
    toast.style.display = 'block';
    setTimeout(() => {
        toast.classList.add('hiding');
        setTimeout(() => { toast.style.display = 'none'; }, 250);
    }, 3500);
}

function toggleDrawer(): void {
    const dr = document.getElementById('adminDrawer') as HTMLElement;
    const ov = document.getElementById('drawerOverlay') as HTMLElement;
    dr.classList.toggle('open');
    ov.style.display = dr.classList.contains('open') ? 'block' : 'none';
}

function removerItem(tipo: string, id: string): void {
    const overlay = document.getElementById('deleteModalOverlay') as HTMLElement;
    overlay.style.display = 'block';

    const btn = document.getElementById('confirmDeleteBtn') as HTMLButtonElement;
    btn.onclick = async () => {
        const tableMap: Record<string, string> = { sep: 'separadores', oc: 'ocorrencias', loja: 'lojas' };
        const { error } = await supabase.from(tableMap[tipo]).delete().eq('id', id);
        if (!error) {
            showToast('Removido com sucesso!');
            closeDeleteModal();
            await carregarDados();
        }
    };
}

function closeDeleteModal(): void {
    (document.getElementById('deleteModalOverlay') as HTMLElement).style.display = 'none';
}

function confirmarDownload(msg: string, fn: () => void, isWarning = false, onCancel?: () => void): void {
    pendenciaDownload = fn;
    pendenciaCancelDownload = onCancel || null;
    (document.getElementById('downloadModalMsg') as HTMLElement).textContent = msg;
    const icon = document.getElementById('downloadModalIcon') as HTMLElement;
    const title = document.getElementById('downloadModalTitle') as HTMLElement;
    if (isWarning) {
        if (icon) { icon.textContent = '⚠️'; icon.className = 'w-16 h-16 bg-amber-50 dark:bg-amber-900/30 text-amber-500 rounded-full flex items-center justify-center mx-auto mb-6 text-2xl'; }
        if (title) title.textContent = 'Atenção';
    } else {
        if (icon) { icon.textContent = '⬇️'; icon.className = 'w-16 h-16 bg-blue-50 dark:bg-blue-900/30 text-blue-500 rounded-full flex items-center justify-center mx-auto mb-6 text-2xl'; }
        if (title) title.textContent = 'Exportar Planilha';
    }
    (document.getElementById('downloadModalOverlay') as HTMLElement).style.display = 'block';
}

function closeDownloadModal(): void {
    (document.getElementById('downloadModalOverlay') as HTMLElement).style.display = 'none';
    if (pendenciaCancelDownload) pendenciaCancelDownload();
    pendenciaDownload = null;
    pendenciaCancelDownload = null;
}

function setupConfirmDownload(): void {
    document.getElementById('confirmDownloadBtn')?.addEventListener('click', () => {
        if (pendenciaDownload) pendenciaDownload();
        closeDownloadModal();
    });
}

function prepararEdicaoSep(id: string): void {
    const s = separadores.find(item => item.id === id);
    if (!s) return;
    const dr = document.getElementById('adminDrawer') as HTMLElement;
    if (!dr.classList.contains('open')) toggleDrawer();
    (document.getElementById('editSepId') as HTMLInputElement).value  = s.id;
    (document.getElementById('sepUser')   as HTMLInputElement).value  = s.user;
    (document.getElementById('sepNome')   as HTMLInputElement).value  = s.nome;
    (document.getElementById('sepSetor')  as HTMLInputElement).value  = s.setor || '';
    (document.getElementById('tituloSep') as HTMLElement).textContent = 'Editando Separador';
    (document.getElementById('btnSalvarSep') as HTMLElement).textContent = 'Atualizar Dados';
    dr.scrollTo({ top: 0, behavior: 'smooth' });
}

async function cadastrarSeparador(): Promise<void> {
    const id    = (document.getElementById('editSepId') as HTMLInputElement).value;
    const user  = (document.getElementById('sepUser')   as HTMLInputElement).value.trim();
    const nome  = (document.getElementById('sepNome')   as HTMLInputElement).value.trim().toUpperCase();
    const setor = (document.getElementById('sepSetor')  as HTMLInputElement).value.trim().toUpperCase();
    if (!user || !nome) return showToast('Usuário e Nome são obrigatórios!');

    const res = id
        ? await supabase.from('separadores').update({ user, nome, setor }).eq('id', id)
        : await supabase.from('separadores').insert([{ user, nome, setor }]);

    if (res.error) showToast('Erro ao processar.');
    else {
        showToast(id ? 'Dados atualizados!' : 'Usuário salvo!');
        (document.getElementById('editSepId') as HTMLInputElement).value  = '';
        (document.getElementById('sepUser')   as HTMLInputElement).value  = '';
        (document.getElementById('sepNome')   as HTMLInputElement).value  = '';
        (document.getElementById('sepSetor')  as HTMLInputElement).value  = '';
        (document.getElementById('tituloSep')    as HTMLElement).textContent = 'Cadastro de Equipe';
        (document.getElementById('btnSalvarSep') as HTMLElement).textContent = 'Salvar Separador';
        await carregarDados();
    }
}

function prepararEdicaoLoja(id: string): void {
    const l = lojas.find(item => item.id === id);
    if (!l) return;
    const dr = document.getElementById('adminDrawer') as HTMLElement;
    if (!dr.classList.contains('open')) toggleDrawer();
    (document.getElementById('editLojaId') as HTMLInputElement).value = l.id;
    (document.getElementById('lojaNum')    as HTMLInputElement).value = l.numero;
    (document.getElementById('lojaNome')   as HTMLInputElement).value = l.nome;
    (document.getElementById('tituloLoja')    as HTMLElement).textContent = 'Editando Loja';
    (document.getElementById('btnSalvarLoja') as HTMLElement).textContent = 'Atualizar Loja';
}

async function cadastrarLoja(): Promise<void> {
    const id     = (document.getElementById('editLojaId') as HTMLInputElement).value;
    const numero = (document.getElementById('lojaNum')    as HTMLInputElement).value.trim();
    const nome   = (document.getElementById('lojaNome')   as HTMLInputElement).value.trim().toUpperCase();
    if (!numero || !nome) return showToast('Número e Nome da loja são obrigatórios!');

    const res = id
        ? await supabase.from('lojas').update({ numero, nome }).eq('id', id)
        : await supabase.from('lojas').insert([{ numero, nome }]);

    if (res.error) showToast('Erro ao processar loja.');
    else {
        showToast(id ? 'Loja atualizada!' : 'Loja salva!');
        (document.getElementById('editLojaId') as HTMLInputElement).value = '';
        (document.getElementById('lojaNum')    as HTMLInputElement).value = '';
        (document.getElementById('lojaNome')   as HTMLInputElement).value = '';
        (document.getElementById('tituloLoja')    as HTMLElement).textContent = 'Cadastro de Lojas';
        (document.getElementById('btnSalvarLoja') as HTMLElement).textContent = 'Salvar Loja';
        await carregarDados();
    }
}

async function lancarOcorrencia(): Promise<void> {
    const sepInput = document.getElementById('ocSeparador') as HTMLInputElement;
    const sepId    = sepInput.dataset.selectedId || '';
    const motivo   = (document.getElementById('ocMotivo')    as HTMLSelectElement).value;
    const lojaId   = (document.getElementById('ocLoja')      as HTMLInputElement).dataset.selectedId || '';
    const nfe      = (document.getElementById('ocNFe')       as HTMLInputElement).value.trim();
    const chamado  = (document.getElementById('ocChamado')   as HTMLInputElement).value.trim();
    const eanInput = document.getElementById('ocEan') as HTMLInputElement;
    const multiEanRaw = eanInput.dataset.multiEan;
    const ean = multiEanRaw ? multiEanRaw : (eanInput.value.trim() || null);
    const data     = (document.getElementById('ocData')      as HTMLInputElement).value;

    const volumeRaw = (document.getElementById('ocVolume') as HTMLInputElement).value.trim();
    const volume = volumeRaw !== '' ? parseInt(volumeRaw, 10) : null;

    const valorRaw = (document.getElementById('ocValor') as HTMLInputElement).value.trim();
    const valor = valorRaw !== '' ? parseFloat(valorRaw) : null;

    const campos = [
        { id: 'ocSeparador', valido: !!sepId },
        { id: 'ocMotivo', valido: !!motivo },
        { id: 'ocLoja', valido: !!lojaId },
        { id: 'ocData', valido: !!data },
    ];
    let invalido = false;
    campos.forEach(c => {
        const el = document.getElementById(c.id) as HTMLElement;
        el.classList.remove('field-error');
        if (!c.valido) {
            el.classList.add('field-error');
            invalido = true;
            setTimeout(() => el.classList.remove('field-error'), 600);
        }
    });
    if (invalido) return showToast('Preencha os campos obrigatórios!');

    const sep      = separadores.find(s => s.id === sepId);
    if (!sep) return showToast('Colaborador não encontrado!');

    const lojaObj  = lojas.find(l => l.numero === lojaId);
    const lojaFull = lojaObj ? `${lojaId} - ${lojaObj.nome}` : lojaId;

    const duplicado = !editOccId && ocorrencias.find(o => o.nfe === nfe && nfe !== '' && o.motivo === motivo && o.id !== editOccId);

    const payload: Omit<Ocorrencia, 'id' | 'created_at'> = {
        user: sep.user, nome: sep.nome, setor: sep.setor || 'GERAL',
        motivo, loja: lojaFull, nfe, chamado, ean, data, volume, valor
    };

    if (duplicado) {
        pendenciaDuplicidade = payload;
        (document.getElementById('modalMsg') as HTMLElement).textContent =
            `A NFe ${nfe} já possui um registro de ${motivo}. Deseja registrar novamente?`;
        (document.getElementById('modalOverlay') as HTMLElement).style.display = 'block';
        return;
    }
    await executarLancamento(payload);
}

async function executarLancamento(dados: Omit<Ocorrencia, 'id' | 'created_at'>): Promise<void> {
    const { error } = editOccId
        ? await supabase.from('ocorrencias').update(dados).eq('id', editOccId)
        : await supabase.from('ocorrencias').insert([dados]);
    if (!error) {
        showToast(editOccId ? 'Atualizado com sucesso!' : 'Registrado com sucesso!');
        cancelarEdicaoOcorrencia();
        await carregarDados();
    } else showToast(editOccId ? 'Erro ao atualizar: ' + error.message : 'Erro ao registrar: ' + error.message);
}

function limparFormularioOcorrencia(): void {
    (document.getElementById('ocNFe')     as HTMLInputElement).value = '';
    (document.getElementById('ocChamado') as HTMLInputElement).value = '';
    const eanInput = document.getElementById('ocEan') as HTMLInputElement;
    eanInput.value = '';
    eanInput.removeAttribute('data-multi-ean');
    atualizarVisibilidadeLimparMultiEan();
    (document.getElementById('ocVolume')  as HTMLInputElement).value = '';
    (document.getElementById('ocValor')   as HTMLInputElement).value = '';
    const inp = document.getElementById('ocSeparador') as HTMLInputElement;
    inp.value = '';
    inp.dataset.selectedId = '';
    fecharDropdown();
    const lojaInp = document.getElementById('ocLoja') as HTMLInputElement;
    lojaInp.value = '';
    lojaInp.dataset.selectedId = '';
    fecharLojaDropdown();
    (document.getElementById('ocMotivo') as HTMLSelectElement).value = '';
    (document.getElementById('ocData') as HTMLInputElement).value = '';
}

function editarOcorrencia(id: string): void {
    const o = ocorrencias.find(item => item.id === id);
    if (!o) return;
    editOccId = o.id;
    (document.getElementById('btnRegistrar') as HTMLElement).textContent = 'Atualizar Ocorrência';
    (document.getElementById('btnCancelarEditOcc') as HTMLElement).classList.remove('hidden');

    const sep = separadores.find(s => s.user === o.user);
    const inp = document.getElementById('ocSeparador') as HTMLInputElement;
    inp.value = sep ? `${sep.user} - ${sep.nome}` : `${o.user} - ${o.nome}`;
    inp.dataset.selectedId = sep?.id || '';
    (document.getElementById('ocMotivo') as HTMLSelectElement).value = o.motivo;
    const lojaInp = document.getElementById('ocLoja') as HTMLInputElement;
    lojaInp.value = o.loja;
    lojaInp.dataset.selectedId = o.loja.split(' - ')[0];
    (document.getElementById('ocNFe') as HTMLInputElement).value = o.nfe || '';
    (document.getElementById('ocChamado') as HTMLInputElement).value = o.chamado || '';
    const eanInput = document.getElementById('ocEan') as HTMLInputElement;
    eanInput.value = o.ean || '';
    eanInput.removeAttribute('data-multi-ean');
    (document.getElementById('ocVolume') as HTMLInputElement).value = o.volume != null ? String(o.volume) : '';
    (document.getElementById('ocValor') as HTMLInputElement).value = o.valor != null ? String(o.valor) : '';
    (document.getElementById('ocData') as HTMLInputElement).value = o.data;

    document.getElementById('formOcorrencia')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    inp.focus();
}

function cancelarEdicaoOcorrencia(): void {
    editOccId = null;
    (document.getElementById('btnRegistrar') as HTMLElement).textContent = 'Registrar Ocorrência';
    (document.getElementById('btnCancelarEditOcc') as HTMLElement).classList.add('hidden');
    limparFormularioOcorrencia();
}

function fecharModal(conf: boolean): void {
    (document.getElementById('modalOverlay') as HTMLElement).style.display = 'none';
    if (conf && pendenciaDuplicidade) executarLancamento(pendenciaDuplicidade);
    pendenciaDuplicidade = null;
}

function ocorrenciasFiltradas(): Ocorrencia[] {
    const dtInicio = (document.getElementById('rankDataInicio') as HTMLInputElement).value;
    const dtFim    = (document.getElementById('rankDataFim')    as HTMLInputElement).value;
    return ocorrencias.filter(o =>
        (dtInicio ? o.data >= dtInicio : true) &&
        (dtFim    ? o.data <= dtFim    : true)
    );
}

function render(): void {
    const filtradas = ocorrenciasFiltradas();

    (document.getElementById('contagemEquipe') as HTMLElement).innerText = String(separadores.length);
    (document.getElementById('contagemLojas') as HTMLElement).innerText = String(lojas.length);

    (document.getElementById('listaSeparadores') as HTMLElement).innerHTML = separadores.map(s => `
        <li class="flex justify-between items-center p-3 bg-white/5 border border-white/5 rounded-xl text-[10px] group">
            <div class="flex flex-col">
                <span class="text-blue-400 font-bold">${s.user}</span>
                <span class="uppercase text-white font-medium">${s.nome}</span>
                <span class="text-[8px] text-slate-400">${s.setor || ''}</span>
            </div>
            <div class="flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                <button onclick="prepararEdicaoSep('${s.id}')" class="btn-edit-min" title="Editar">
                    <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"/></svg>
                </button>
                <button onclick="removerItem('sep', '${s.id}')" class="text-slate-500 dark:text-slate-400 hover:text-red-400">✕</button>
            </div>
        </li>`).join('');

    (document.getElementById('listaLojasSidebar') as HTMLElement).innerHTML = lojas.map(l => `
        <li class="flex justify-between items-center p-3 bg-white/5 border border-white/5 rounded-xl text-[10px] group">
            <div class="flex flex-col">
                <span class="text-emerald-400 font-bold">${l.numero}</span>
                <span class="uppercase text-white font-medium">${l.nome}</span>
            </div>
            <div class="flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                <button onclick="prepararEdicaoLoja('${l.id}')" class="btn-edit-min" title="Editar">
                    <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"/></svg>
                </button>
                <button onclick="removerItem('loja', '${l.id}')" class="text-slate-500 dark:text-slate-400 hover:text-red-400">✕</button>
            </div>
        </li>`).join('');



    const termoBusca = ((document.getElementById('buscaHistorico') as HTMLInputElement)?.value || '').toLowerCase();
    const filtradasTabela = termoBusca
        ? filtradas.filter(o =>
            o.user.toLowerCase().includes(termoBusca) ||
            o.nome.toLowerCase().includes(termoBusca) ||
            o.motivo.toLowerCase().includes(termoBusca) ||
            o.loja.toLowerCase().includes(termoBusca) ||
            (o.nfe || '').toLowerCase().includes(termoBusca) ||
            (o.chamado || '').toLowerCase().includes(termoBusca)
          )
        : filtradas;

    (document.getElementById('tabelaHistorico') as HTMLElement).innerHTML = filtradasTabela.map(o => `
        <tr class="hover:bg-slate-50 dark:hover:bg-slate-700/50">
            <td class="p-4 text-slate-400 dark:text-slate-300 font-mono text-[10px]">${o.data.split('-').reverse().join('/')}</td>
            <td class="p-4">
                <div class="font-bold text-slate-700 dark:text-slate-200 uppercase">${o.user} - ${o.nome}</div>
                <div class="text-[9px] text-slate-400 dark:text-slate-300">${o.setor || 'GERAL'}</div>
            </td>
            <td class="p-4">
                <div class="flex gap-3 text-[10px]">
                    <span class="text-slate-500 dark:text-slate-400">NFe: <b>${o.nfe || '—'}</b></span>
                    <span class="text-slate-500 dark:text-slate-400">CH: <b>${o.chamado || '—'}</b></span>
                    <span class="text-slate-500 dark:text-slate-400">EAN: <b>${(() => {
                        if (!o.ean) return '—';
                        if (!o.ean.startsWith('[')) return o.ean;
                        try {
                            const eans: MultiEanItem[] = JSON.parse(o.ean);
                            const tooltipItems = eans.map(e =>
                                `<div class="flex gap-2 text-[10px] text-slate-600 dark:text-slate-300"><span class="font-bold text-blue-600 dark:text-blue-400 w-32 truncate">${e.ean}</span><span class="w-12 text-center">${e.volume || 0} un.</span><span class="w-16 text-right">R$ ${(e.valor || 0).toFixed(2)}</span></div>`
                            ).join('');
                            const jsonAttr = encodeURIComponent(o.ean);
                            return `<span class="relative group cursor-pointer" onclick="copiarMultiEan('${jsonAttr}')">
                                Múltiplos EANs
                                <div class="absolute left-0 top-full mt-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-xl shadow-2xl z-50 p-3 hidden group-hover:block min-w-[280px]">
                                    <div class="flex gap-2 text-[8px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2 pb-1 border-b border-slate-100 dark:border-slate-700">
                                        <span class="w-32">EAN</span>
                                        <span class="w-12 text-center">Volume</span>
                                        <span class="w-16 text-right">Valor</span>
                                    </div>
                                    ${tooltipItems}
                                </div>
                            </span>`;
                        } catch {
                            return o.ean;
                        }
                    })()}</b></span>
                </div>
            </td>
            <td class="p-4 text-center">
                ${o.volume != null
                    ? `<span class="inline-block bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold px-2 py-0.5 rounded text-[10px]">${o.volume} un.</span>`
                    : `<span class="text-slate-300 dark:text-slate-500 text-[10px]">—</span>`
                }
            </td>
            <td class="p-4 text-center">
                ${o.valor != null
                    ? `<span class="inline-block bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 font-bold px-2 py-0.5 rounded text-[10px]">R$ ${o.valor.toFixed(2)}</span>`
                    : `<span class="text-slate-300 dark:text-slate-500 text-[10px]">—</span>`
                }
            </td>
            <td class="p-4 text-center"><span class="status-pill ${o.motivo.toLowerCase().replace(/s$/,'')}">${o.motivo}</span></td>
            <td class="p-4"><span class="text-blue-600 font-bold uppercase text-[10px]">${o.loja}</span></td>
            <td class="p-4 text-center">
                <div class="flex items-center justify-center gap-1">
                    <button onclick="editarOcorrencia('${o.id}')" class="text-slate-300 dark:text-slate-500 hover:text-blue-500 transition-colors" title="Editar">
                        <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"/></svg>
                    </button>
                    <button onclick="removerItem('oc', '${o.id}')" class="text-slate-300 dark:text-slate-500 hover:text-red-500 transition-colors" title="Excluir">
                        <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
                    </button>
                </div>
            </td>
        </tr>`).join('');

    const rankS: Record<string, number> = {};
    const rankL: Record<string, number> = {};
    filtradas.forEach(o => {
        rankS[o.nome] = (rankS[o.nome] || 0) + 1;
        rankL[o.loja] = (rankL[o.loja] || 0) + 1;
    });

    const mountRank = (data: Record<string, number>, elementId: string) => {
        const sorted = Object.entries(data).sort((a, b) => b[1] - a[1]);
        (document.getElementById(elementId) as HTMLElement).innerHTML =
            `<div class="max-h-[400px] overflow-y-auto custom-scroll space-y-3">` +
            sorted.map(([k, v], i) => `
            <div class="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-700">
                <div class="flex items-center gap-2 truncate w-3/4">
                    <span class="text-[9px] font-bold text-slate-400 dark:text-slate-500 w-5 text-right shrink-0">${i + 1}°</span>
                    <span class="text-[10px] font-bold text-slate-700 dark:text-slate-200 uppercase truncate">${k}</span>
                </div>
                <span class="text-[10px] bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 px-2 py-1 rounded-lg font-bold text-blue-600 shrink-0">${v}</span>
            </div>`).join('') +
            `</div>`;
    };
    mountRank(rankS, 'rankSeparadores');
    mountRank(rankL, 'rankLojas');

    const rankValorData: Record<string, Record<string, { volume: number; valor: number }>> = {};
    filtradas.forEach(o => {
        if (!rankValorData[o.nome]) rankValorData[o.nome] = {};
        if (!rankValorData[o.nome][o.motivo]) rankValorData[o.nome][o.motivo] = { volume: 0, valor: 0 };
        rankValorData[o.nome][o.motivo].volume += o.volume || 0;
        rankValorData[o.nome][o.motivo].valor += o.valor || 0;
    });

    const motivos = ['Avaria', 'Sobras', 'Faltas', 'Não definido'];
    const sortedRankValor = Object.entries(rankValorData)
        .map(([nome, motivosData]) => ({
            nome,
            motivos: motivosData,
            totalValor: Object.values(motivosData).reduce((s, m) => s + m.valor, 0)
        }))
        .sort((a, b) => b.totalValor - a.totalValor);

    (document.getElementById('rankValor') as HTMLElement).innerHTML = `
        <table class="w-full text-left text-[10px]">
            <thead class="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-600 text-slate-400 dark:text-slate-300 sticky top-0 z-10">
                <tr>
                    <th class="p-2 font-semibold">#</th>
                    <th class="p-2 font-semibold">Colaborador</th>
                    ${motivos.map(m => `<th class="p-2 text-center font-semibold">${m}</th>`).join('')}
                    <th class="p-2 text-center font-semibold text-green-600">Total R$</th>
                </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-700">
                ${sortedRankValor.map((item, i) => `
                    <tr class="hover:bg-slate-50 dark:hover:bg-slate-700/50">
                        <td class="p-2 text-slate-400 dark:text-slate-300 font-bold">${i + 1}°</td>
                        <td class="p-2 font-bold text-slate-700 dark:text-slate-200 uppercase">${item.nome}</td>
                        ${motivos.map(m => {
                            const d = item.motivos[m];
                            return d
                                ? `<td class="p-2 text-center text-slate-600 dark:text-slate-300">${d.volume > 0 ? `${d.volume} un. / ` : ''}R$ ${d.valor.toFixed(2)}</td>`
                                : `<td class="p-2 text-center text-slate-300 dark:text-slate-500">—</td>`;
                        }).join('')}
                        <td class="p-2 text-center font-bold text-green-600">R$ ${item.totalValor.toFixed(2)}</td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `;

    const chamadosAgrupados = filtradas
        .filter(o => o.chamado)
        .reduce<Record<string, Ocorrencia[]>>((acc, o) => {
            if (!acc[o.chamado!]) acc[o.chamado!] = [];
            acc[o.chamado!].push(o);
            return acc;
        }, {});
    const sortedChamados = Object.entries(chamadosAgrupados)
        .sort((a, b) => b[1].length - a[1].length);
    const chamadosRows: string[] = [];
    sortedChamados.forEach(([chamado, ocorrencias]) => {
        ocorrencias.forEach((o, i) => {
            const statusClass = o.motivo.toLowerCase().replace(/s$/, '');
            const volDisplay = o.volume != null ? o.volume + ' un.' : '—';
            const valDisplay = o.valor != null ? 'R$ ' + o.valor.toFixed(2) : '—';
            chamadosRows.push('<tr class="hover:bg-slate-50 dark:hover:bg-slate-700/50">' +
                (i === 0
                    ? '<td class="p-2 font-bold text-slate-700 dark:text-slate-200 align-middle" rowspan="' + ocorrencias.length + '">' + chamado + '</td>'
                    : '') +
                '<td class="p-2"><span class="status-pill ' + statusClass + '">' + o.motivo + '</span></td>' +
                '<td class="p-2 text-slate-600 dark:text-slate-300 uppercase">' + o.user + ' - ' + o.nome + '</td>' +
                '<td class="p-2 text-center text-slate-600 dark:text-slate-300">' + volDisplay + '</td>' +
                '<td class="p-2 text-center text-slate-600 dark:text-slate-300">' + valDisplay + '</td>' +
                '</tr>');
        });
    });
    (document.getElementById('rankChamados') as HTMLElement).innerHTML =
        '<table class="w-full text-left text-[10px]">' +
            '<thead class="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-600 text-slate-400 dark:text-slate-300 sticky top-0 z-10">' +
                '<tr>' +
                    '<th class="p-2 font-semibold">Chamado</th>' +
                    '<th class="p-2 font-semibold">Motivo</th>' +
                    '<th class="p-2 font-semibold">Separador</th>' +
                    '<th class="p-2 text-center font-semibold">Volume</th>' +
                    '<th class="p-2 text-center font-semibold">Valor</th>' +
                '</tr>' +
            '</thead>' +
            '<tbody class="divide-y divide-slate-100 dark:divide-slate-700">' +
                chamadosRows.join('') +
            '</tbody>' +
        '</table>';

    renderCharts(filtradas);
}

function renderCharts(filtradas: Ocorrencia[]): void {
    if (chartSeparadores) { chartSeparadores.destroy(); chartSeparadores = null; }
    if (chartLojas) { chartLojas.destroy(); chartLojas = null; }
    if (chartMotivos) { chartMotivos.destroy(); chartMotivos = null; }
    if (chartValorSeparadores) { chartValorSeparadores.destroy(); chartValorSeparadores = null; }

    const isDark = document.documentElement.classList.contains('dark');
    const textColor = isDark ? '#94a3b8' : '#64748b';
    const gridColor = isDark ? 'rgba(148,163,184,0.08)' : 'rgba(148,163,184,0.15)';

    const contar = (campo: keyof Ocorrencia): Record<string, number> => {
        const acc: Record<string, number> = {};
        filtradas.forEach(o => { const k = String(o[campo]); acc[k] = (acc[k] || 0) + 1; });
        return acc;
    };

    const canvas = (id: string): HTMLCanvasElement | null => document.getElementById(id) as HTMLCanvasElement | null;

    const afterDraw = (chart: Chart<'bar' | 'doughnut'>): void => {
        if (!exibirNumerosGraficos) return;
        const ctx = chart.ctx;
        ctx.save();
        ctx.font = 'bold 10px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';

        chart.data.datasets.forEach((dataset, i) => {
            const meta = chart.getDatasetMeta(i);
            if (chart.config.type === 'doughnut') {
                meta.data.forEach((arc, idx) => {
                    const val = dataset.data[idx] as number;
                    const total = (dataset.data as number[]).reduce((a, b) => a + b, 0);
                    const pct = ((val / total) * 100).toFixed(1);
                    const angle = (arc as ArcElement).startAngle + ((arc as ArcElement).endAngle - (arc as ArcElement).startAngle) / 2;
                    const radius = ((arc as ArcElement).outerRadius + (arc as ArcElement).innerRadius) / 2;
                    const x = (arc as ArcElement).x + Math.cos(angle) * radius;
                    const y = (arc as ArcElement).y + Math.sin(angle) * radius;
                    ctx.fillStyle = '#fff';
                    ctx.font = 'bold 11px Inter, sans-serif';
                    ctx.fillText(`${pct}%`, x, y + 4);
                });
            } else {
                meta.data.forEach((bar, idx) => {
                    const val = dataset.data[idx] as number;
                    if (val === 0) return;
                    ctx.fillStyle = '#fff';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText(String(val), (bar as BarElement).x, (bar as BarElement).y + 10);
                });
            }
        });
        ctx.restore();
    };

    const ctxSep = canvas('chartBarrasSeparadores');
    if (ctxSep && filtradas.length) {
        let labels: string[];
        let values: number[];
        let datasetLabel: string;
        let bgColor: string;
        let borderColor: string;

        if (modoSeparadores === 'volume') {
            const acc: Record<string, number> = {};
            filtradas.forEach(o => {
                acc[o.nome] = (acc[o.nome] || 0) + (o.volume || 0);
            });
            const entries = Object.entries(acc).sort((a, b) => b[1] - a[1]);
            labels = entries.map(e => e[0]);
            values = entries.map(e => e[1]);
            datasetLabel = 'Volume (un.)';
            bgColor = 'rgba(139, 92, 246, 0.7)';
            borderColor = 'rgba(139, 92, 246, 1)';
        } else {
            const dadosSep = contar('nome');
            labels = Object.keys(dadosSep).sort((a, b) => dadosSep[b] - dadosSep[a]);
            values = labels.map(l => dadosSep[l]);
            datasetLabel = 'Ocorrências';
            bgColor = 'rgba(59, 130, 246, 0.7)';
            borderColor = 'rgba(59, 130, 246, 1)';
        }

        if (labels.length) {
            const yOpts: Record<string, unknown> = {
                beginAtZero: true,
                ticks: { color: textColor, font: { size: 11 } },
                grid: { color: gridColor, drawBorder: false }
            };
            if (modoSeparadores === 'ocorrencias') {
                (yOpts.ticks as Record<string, unknown>).stepSize = 1;
            }
            chartSeparadores = new Chart(ctxSep, {
                type: 'bar',
                data: {
                    labels,
                    datasets: [{
                        label: datasetLabel,
                        data: values,
                        backgroundColor: bgColor,
                        borderColor: borderColor,
                        borderWidth: 1,
                        borderRadius: 4,
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { display: false }, tooltip: { backgroundColor: isDark ? '#1e293b' : '#fff', titleColor: textColor, bodyColor: textColor } },
                    scales: {
                        y: yOpts,
                        x: { ticks: { color: textColor, font: { size: 8 }, maxRotation: 90, minRotation: 90, autoSkip: false }, grid: { display: false } }
                    }
                },
                plugins: [{ afterDraw }]
            });
        }
    }

    const ctxValorSep = canvas('chartBarrasValorSeparadores');
    if (ctxValorSep && filtradas.length) {
        const acc: Record<string, number> = {};
        filtradas.forEach(o => {
            if (o.valor != null) acc[o.nome] = (acc[o.nome] || 0) + o.valor;
        });
        const entries = Object.entries(acc).sort((a, b) => b[1] - a[1]);
        const labels = entries.map(e => e[0]);
        const values = entries.map(e => e[1]);
        if (labels.length) {
            chartValorSeparadores = new Chart(ctxValorSep, {
                type: 'bar',
                data: {
                    labels,
                    datasets: [{
                        label: 'Valor Total (R$)',
                        data: values,
                        backgroundColor: 'rgba(16, 185, 129, 0.7)',
                        borderColor: 'rgba(16, 185, 129, 1)',
                        borderWidth: 1,
                        borderRadius: 4,
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { display: false }, tooltip: { backgroundColor: isDark ? '#1e293b' : '#fff', titleColor: textColor, bodyColor: textColor, callbacks: { label: (ctx) => `R$ ${Number(ctx.raw).toFixed(2)}` } } },
                    scales: {
                        y: { beginAtZero: true, ticks: { color: textColor, font: { size: 11 }, callback: (v) => `R$${v}` }, grid: { color: gridColor, drawBorder: false } },
                        x: { ticks: { color: textColor, font: { size: 8 }, maxRotation: 90, minRotation: 90, autoSkip: false }, grid: { display: false } }
                    }
                },
                plugins: [{ afterDraw }]
            });
        }
    }

    const ctxLoja = canvas('chartBarrasLojas');
    if (ctxLoja && filtradas.length) {
        const dadosLoja = contar('loja');
        const lojaLabels = Object.keys(dadosLoja).sort((a, b) => dadosLoja[b] - dadosLoja[a]);
        const lojaValues = lojaLabels.map(l => dadosLoja[l]);
        if (lojaLabels.length) {
            chartLojas = new Chart(ctxLoja, {
                type: 'bar',
                data: {
                    labels: lojaLabels,
                    datasets: [{
                        label: 'Erros',
                        data: lojaValues,
                        backgroundColor: 'rgba(16, 185, 129, 0.7)',
                        borderColor: 'rgba(16, 185, 129, 1)',
                        borderWidth: 1,
                        borderRadius: 4,
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { display: false }, tooltip: { backgroundColor: isDark ? '#1e293b' : '#fff', titleColor: textColor, bodyColor: textColor } },
                    scales: {
                        y: { beginAtZero: true, ticks: { stepSize: 1, color: textColor, font: { size: 11 } }, grid: { color: gridColor, drawBorder: false } },
                        x: { ticks: { color: textColor, font: { size: 8 }, maxRotation: 90, minRotation: 90, autoSkip: false }, grid: { display: false } }
                    }
                },
                plugins: [{ afterDraw }]
            });
        }
    }

    const ctxPizza = canvas('chartPizzaMotivos');
    if (ctxPizza && filtradas.length) {
        const motivos = contar('motivo');
        const labels = Object.keys(motivos);
        if (labels.length) {
            const cores: Record<string, string> = { 'Avaria': '#ef4444', 'Sobras': '#f59e0b', 'Faltas': '#3b82f6' };
            chartMotivos = new Chart(ctxPizza, {
                type: 'doughnut',
                data: {
                    labels,
                    datasets: [{
                        data: labels.map(l => motivos[l]),
                        backgroundColor: labels.map(l => cores[l] || '#94a3b8'),
                        borderColor: isDark ? '#1e293b' : '#fff',
                        borderWidth: 2,
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            position: 'bottom',
                            labels: { color: textColor, font: { size: 10 }, padding: 12, usePointStyle: true }
                        },
                        tooltip: {
                            backgroundColor: isDark ? '#1e293b' : '#fff',
                            titleColor: textColor,
                            bodyColor: textColor,
                            callbacks: {
                                label: (ctx) => {
                                    const total = (ctx.dataset.data as number[]).reduce((a, b) => a + b, 0);
                                    const val = Number(ctx.parsed);
                                    return ` ${ctx.label}: ${val} (${((val / total) * 100).toFixed(1)}%)`;
                                }
                            }
                        }
                    }
                },
                plugins: [{ afterDraw }]
            });
        }
    }
}

function exportarRankings(): void {
    confirmarDownload('Deseja baixar o ranking de ocorrências?', () => {
        const filtradas = ocorrenciasFiltradas();
        const rankS: Record<string, { qtd: number; setor: string }> = {};
        filtradas.forEach(o => {
            if (!rankS[o.nome]) rankS[o.nome] = { qtd: 0, setor: o.setor || 'N/A' };
            rankS[o.nome].qtd++;
        });
        const dataSep = Object.entries(rankS)
            .map(([nome, info]) => ({ Colaborador: nome, Setor: info.setor, Ocorrências: info.qtd }))
            .sort((a, b) => b.Ocorrências - a.Ocorrências);
        const wsSep = XLSX.utils.json_to_sheet(dataSep);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, wsSep, 'Ranking');
        XLSX.writeFile(wb, 'Ranking.xlsx');
    });
}

function exportarAbaAtiva(): void {
    const filtradas = ocorrenciasFiltradas();

    confirmarDownload(`Deseja baixar a aba "${abaAtiva === 'ocorrencias' ? 'Ranking de Ocorrências' : abaAtiva === 'valor' ? 'Ranking por Valor' : 'Valor por Chamado'}"?`, () => {
        if (abaAtiva === 'ocorrencias') {
            const rankS: Record<string, { qtd: number; setor: string }> = {};
            filtradas.forEach(o => {
                if (!rankS[o.nome]) rankS[o.nome] = { qtd: 0, setor: o.setor || 'N/A' };
                rankS[o.nome].qtd++;
            });
            const data = Object.entries(rankS)
                .map(([nome, info]) => ({ Colaborador: nome, Setor: info.setor, Ocorrências: info.qtd }))
                .sort((a, b) => b.Ocorrências - a.Ocorrências);
            const ws = XLSX.utils.json_to_sheet(data);
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, 'Ranking');
            XLSX.writeFile(wb, 'Ranking_Ocorrencias.xlsx');
        } else if (abaAtiva === 'valor') {
            const motivos = ['Avaria', 'Sobras', 'Faltas', 'Não definido'];
            const rankData: Record<string, Record<string, { volume: number; valor: number }>> = {};
            filtradas.forEach(o => {
                if (!rankData[o.nome]) rankData[o.nome] = {};
                if (!rankData[o.nome][o.motivo]) rankData[o.nome][o.motivo] = { volume: 0, valor: 0 };
                rankData[o.nome][o.motivo].volume += o.volume || 0;
                rankData[o.nome][o.motivo].valor += o.valor || 0;
            });
            const sorted = Object.entries(rankData)
                .map(([nome, motivosData]) => {
                    const row: Record<string, string | number> = { Colaborador: nome };
                    let totalValor = 0;
                    motivos.forEach(m => {
                        const d = motivosData[m];
                        row[`${m} Volume`] = d?.volume || 0;
                        row[`${m} Valor`] = d?.valor || 0;
                        if (d) totalValor += d.valor;
                    });
                    row['Total R$'] = totalValor;
                    return row;
                })
                .sort((a, b) => Number(b['Total R$']) - Number(a['Total R$']));
            const ws = XLSX.utils.json_to_sheet(sorted);
            ws['!cols'] = [{ wch: 25 }, ...motivos.flatMap(() => [{ wch: 10 }, { wch: 12 }]), { wch: 12 }];
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, 'Ranking por Valor');
            XLSX.writeFile(wb, 'Ranking_Valor.xlsx');
        } else {
            const data = filtradas
                .filter(o => o.chamado)
                .map(o => ({ Chamado: o.chamado, Motivo: o.motivo, Separador: `${o.user} - ${o.nome}`, Volume: o.volume || 0, Valor: o.valor || 0 }));
            const ws = XLSX.utils.json_to_sheet(data);
            ws['!cols'] = [{ wch: 15 }, { wch: 12 }, { wch: 25 }, { wch: 8 }, { wch: 12 }];
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, 'Valor por Chamado');
            XLSX.writeFile(wb, 'Valor_por_Chamado.xlsx');
        }
    });
}

function exportarLogsCompletos(): void {
    const dtInicio = (document.getElementById('rankDataInicio') as HTMLInputElement).value;
    const dtFim = (document.getElementById('rankDataFim') as HTMLInputElement).value;
    const dias = dtInicio && dtFim ? Math.ceil((new Date(dtFim).getTime() - new Date(dtInicio).getTime()) / (1000 * 60 * 60 * 24)) : 0;

    const baixar = () => {
        const ws = XLSX.utils.json_to_sheet(ocorrenciasFiltradas());
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Histórico');
        XLSX.writeFile(wb, 'Historico.xlsx');
    };

    if (dias > 60) {
        confirmarDownload(
            'O período selecionado tem mais de 2 meses. Exportar muitos dados repetidamente pode consumir todo o plano gratuito do banco. Deseja continuar?',
            baixar, true
        );
    } else {
        confirmarDownload('Deseja baixar o histórico completo de registros?', baixar);
    }
}

function exportarColaboradores(): void {
    if (!separadores.length) return showToast('Nenhum colaborador cadastrado!');
    confirmarDownload('Deseja baixar a lista de colaboradores?', () => {
        const data = separadores.map(s => ({
            Usuário: s.user,
            Nome:    s.nome,
            Setor:   s.setor || 'N/A'
        }));
        const ws = XLSX.utils.json_to_sheet(data);
        ws['!cols'] = [{ wch: 15 }, { wch: 35 }, { wch: 20 }];
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Colaboradores');
        XLSX.writeFile(wb, 'Colaboradores.xlsx');
        showToast('Colaboradores exportados!');
    });
}

function filtrarUsuarios(): void {
    const termo = (document.getElementById('buscaUser') as HTMLInputElement).value.toLowerCase();
    document.querySelectorAll<HTMLElement>('#listaSeparadores li').forEach(item => {
        item.style.display = item.textContent?.toLowerCase().includes(termo) ? 'flex' : 'none';
    });
}

let ocHighlightIndex = -1;
let lojaHighlightIndex = -1;

function fecharDropdown(): void {
    const dd = document.getElementById('ocSeparadorDropdown') as HTMLElement;
    dd.classList.add('hidden');
    dd.innerHTML = '';
    ocHighlightIndex = -1;
}

function fecharLojaDropdown(): void {
    const dd = document.getElementById('ocLojaDropdown') as HTMLElement;
    dd.classList.add('hidden');
    dd.innerHTML = '';
    lojaHighlightIndex = -1;
}

function setupOcAutocomplete(): void {
    const input = document.getElementById('ocSeparador') as HTMLInputElement;
    const dd = document.getElementById('ocSeparadorDropdown') as HTMLElement;

    function selecionar(sep: Separador): void {
        input.value = `${sep.user} - ${sep.nome}`;
        input.dataset.selectedId = sep.id;
        fecharDropdown();
    }

    function renderDropdown(termo: string): void {
        const filtrados = separadores.filter(s =>
            s.user.toLowerCase().includes(termo) || s.nome.toLowerCase().includes(termo)
        );
        if (!termo || filtrados.length === 0) {
            fecharDropdown();
            return;
        }
        dd.innerHTML = filtrados.map((s, i) =>
            `<div class="px-4 py-2.5 text-sm cursor-pointer hover:bg-blue-50 dark:hover:bg-blue-900/30 hover:text-blue-700 dark:hover:text-blue-300 text-slate-700 dark:text-slate-200 border-b border-slate-100 dark:border-slate-600 last:border-0" data-index="${i}" data-id="${s.id}">${s.user} - ${s.nome}</div>`
        ).join('');
        dd.classList.remove('hidden');
        ocHighlightIndex = -1;
    }

    input.addEventListener('input', () => {
        input.dataset.selectedId = '';
        renderDropdown(input.value.toLowerCase());
    });

    input.addEventListener('keydown', (e: KeyboardEvent) => {
        const items = dd.querySelectorAll<HTMLElement>('[data-index]');
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            ocHighlightIndex = Math.min(ocHighlightIndex + 1, items.length - 1);
            items.forEach((el, i) => {
                el.classList.toggle('bg-blue-50', i === ocHighlightIndex);
                el.classList.toggle('dark:bg-blue-800/60', i === ocHighlightIndex);
            });
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            ocHighlightIndex = Math.max(ocHighlightIndex - 1, -1);
            items.forEach((el, i) => {
                el.classList.toggle('bg-blue-50', i === ocHighlightIndex);
                el.classList.toggle('dark:bg-blue-800/60', i === ocHighlightIndex);
            });
        } else if (e.key === 'Enter') {
            e.preventDefault();
            if (ocHighlightIndex >= 0 && items[ocHighlightIndex]) {
                const id = items[ocHighlightIndex].dataset.id!;
                const sep = separadores.find(s => s.id === id);
                if (sep) selecionar(sep);
                (document.getElementById('ocMotivo') as HTMLSelectElement).focus();
            }
        } else if (e.key === 'Escape') {
            fecharDropdown();
        }
    });

    input.addEventListener('blur', () => setTimeout(fecharDropdown, 200));

    dd.addEventListener('mousedown', (e: MouseEvent) => {
        const target = (e.target as HTMLElement).closest('[data-id]') as HTMLElement;
        if (!target) return;
        const id = target.dataset.id!;
        const sep = separadores.find(s => s.id === id);
        if (sep) selecionar(sep);
        setTimeout(() => (document.getElementById('ocMotivo') as HTMLSelectElement).focus(), 0);
    });
}

function setupOcLojaAutocomplete(): void {
    const input = document.getElementById('ocLoja') as HTMLInputElement;
    const dd = document.getElementById('ocLojaDropdown') as HTMLElement;

    function selecionar(loja: Loja): void {
        input.value = `${loja.numero} - ${loja.nome}`;
        input.dataset.selectedId = loja.numero;
        fecharLojaDropdown();
    }

    function renderDropdown(termo: string): void {
        const filtrados = lojas.filter(l =>
            l.numero.includes(termo) || l.nome.toLowerCase().includes(termo)
        );
        if (!termo || filtrados.length === 0) {
            fecharLojaDropdown();
            return;
        }
        dd.innerHTML = filtrados.map((l, i) =>
            `<div class="px-4 py-2.5 text-sm cursor-pointer hover:bg-blue-50 dark:hover:bg-blue-900/30 hover:text-blue-700 dark:hover:text-blue-300 text-slate-700 dark:text-slate-200 border-b border-slate-100 dark:border-slate-600 last:border-0" data-index="${i}" data-id="${l.numero}">${l.numero} - ${l.nome}</div>`
        ).join('');
        dd.classList.remove('hidden');
        lojaHighlightIndex = -1;
    }

    input.addEventListener('input', () => {
        input.dataset.selectedId = '';
        renderDropdown(input.value.toLowerCase());
    });

    input.addEventListener('keydown', (e: KeyboardEvent) => {
        const items = dd.querySelectorAll<HTMLElement>('[data-index]');
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            lojaHighlightIndex = Math.min(lojaHighlightIndex + 1, items.length - 1);
            items.forEach((el, i) => {
                el.classList.toggle('bg-blue-50', i === lojaHighlightIndex);
                el.classList.toggle('dark:bg-blue-800/60', i === lojaHighlightIndex);
            });
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            lojaHighlightIndex = Math.max(lojaHighlightIndex - 1, -1);
            items.forEach((el, i) => {
                el.classList.toggle('bg-blue-50', i === lojaHighlightIndex);
                el.classList.toggle('dark:bg-blue-800/60', i === lojaHighlightIndex);
            });
        } else if (e.key === 'Enter') {
            e.preventDefault();
            if (lojaHighlightIndex >= 0 && items[lojaHighlightIndex]) {
                const id = items[lojaHighlightIndex].dataset.id!;
                const loja = lojas.find(l => l.numero === id);
                if (loja) selecionar(loja);
                (document.getElementById('ocNFe') as HTMLInputElement).focus();
            }
        } else if (e.key === 'Escape') {
            fecharLojaDropdown();
        }
    });

    input.addEventListener('blur', () => setTimeout(fecharLojaDropdown, 200));

    dd.addEventListener('mousedown', (e: MouseEvent) => {
        const target = (e.target as HTMLElement).closest('[data-id]') as HTMLElement;
        if (!target) return;
        const id = target.dataset.id!;
        const loja = lojas.find(l => l.numero === id);
        if (loja) selecionar(loja);
        setTimeout(() => (document.getElementById('ocNFe') as HTMLInputElement).focus(), 0);
    });
}

function setupEnterNavigation(): void {
    const fields = ['ocMotivo', 'ocLoja', 'ocNFe', 'ocChamado', 'ocEan', 'ocVolume', 'ocValor', 'ocData'];
    fields.forEach((id, index) => {
        const element = document.getElementById(id);
        if (element) {
            element.addEventListener('keydown', (e: Event) => {
                const ke = e as KeyboardEvent;
                if (ke.key === 'Enter') {
                    ke.preventDefault();
                    if (id === 'ocData') lancarOcorrencia();
                    else {
                        const nextField = document.getElementById(fields[index + 1]);
                        if (nextField) nextField.focus();
                    }
                }
            });
        }
    });
}

function setupDrawerEnterNavigation(): void {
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

function configurarAutoPrecoEan(): void {
    const eanInput = document.getElementById('ocEan') as HTMLInputElement;
    const volInput = document.getElementById('ocVolume') as HTMLInputElement;
    const valInput = document.getElementById('ocValor') as HTMLInputElement;
    function recalcularValor(): void {
        const ean = eanInput.value.trim();
        const vol = volInput.value.trim();
        const unitario = precosEan[ean];
        if (unitario != null && vol !== '') {
            valInput.value = (unitario * parseInt(vol, 10)).toFixed(2);
        } else if (unitario != null) {
            valInput.value = unitario.toFixed(2);
        } else {
            valInput.value = '';
        }
    }

    eanInput.addEventListener('input', () => {
        if (eanInput.dataset.multiEan) {
            eanInput.removeAttribute('data-multi-ean');
            atualizarVisibilidadeLimparMultiEan();
        }
        recalcularValor();
    });
    eanInput.addEventListener('blur', recalcularValor);
    volInput.addEventListener('input', recalcularValor);
}

function abrirModalMultiEan(): void {
    (document.getElementById('multiEanModalOverlay') as HTMLElement).style.display = 'block';
    renderMultiEanList();
}

function fecharModalMultiEan(): void {
    (document.getElementById('multiEanModalOverlay') as HTMLElement).style.display = 'none';
}

function renderMultiEanList(): void {
    const container = document.getElementById('multiEanList') as HTMLElement;
    const items = obterMultiEanItems();
    if (items.length === 0) {
        container.innerHTML = '<p class="text-slate-400 dark:text-slate-500 text-sm text-center py-8">Nenhum EAN adicionado. Clique em "Adicionar EAN" para começar.</p>';
        return;
    }
    container.innerHTML = items.map((item, index) => `
        <div class="p-3 bg-slate-50 dark:bg-slate-700/50 rounded-xl border border-slate-200 dark:border-slate-600">
            <div class="flex items-center justify-between mb-2">
                <span class="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">Item ${index + 1}</span>
                <button onclick="removerItemMultiEan(${index})" class="text-slate-400 hover:text-red-500 transition-colors p-1" title="Remover">
                    <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
                </button>
            </div>
            <div class="grid grid-cols-[1fr_60px_80px] gap-2">
                <div>
                    <label class="text-[8px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block mb-0.5">EAN</label>
                    <input type="text" value="${item.ean}" data-idx="${index}" data-field="ean" placeholder="Código" class="multi-ean-input w-full bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 p-2 rounded-lg text-xs outline-none text-slate-700 dark:text-slate-200 focus:ring-2 ring-blue-500/20">
                </div>
                <div>
                    <label class="text-[8px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block mb-0.5">Vol.</label>
                    <input type="number" value="${item.volume}" data-idx="${index}" data-field="volume" placeholder="0" min="0" class="multi-ean-vol w-full bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 p-2 rounded-lg text-xs outline-none text-slate-700 dark:text-slate-200 focus:ring-2 ring-blue-500/20">
                </div>
                <div>
                    <label class="text-[8px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block mb-0.5">Valor</label>
                    <input type="number" value="${item.valor}" data-idx="${index}" data-field="valor" placeholder="0,00" min="0" step="0.01" class="multi-ean-valor w-full bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 p-2 rounded-lg text-xs outline-none text-slate-700 dark:text-slate-200 focus:ring-2 ring-blue-500/20">
                </div>
            </div>
        </div>
    `).join('');

    function recalcularEan(idx: number): void {
        const items = obterMultiEanItems();
        const eanInput = container.querySelector<HTMLInputElement>(`.multi-ean-input[data-idx="${idx}"]`);
        const volInput = container.querySelector<HTMLInputElement>(`.multi-ean-vol[data-idx="${idx}"]`);
        const valInput = container.querySelector<HTMLInputElement>(`.multi-ean-valor[data-idx="${idx}"]`);
        if (!eanInput || !valInput) return;
        const ean = eanInput.value.trim();
        const vol = parseFloat(volInput?.value || '0') || 0;
    items[idx].ean = ean;
    items[idx].volume = vol;
    const unitario = precosEan[ean];
        if (unitario != null) {
            const calc = vol > 0 ? unitario * vol : unitario;
            valInput.value = calc.toFixed(2);
            items[idx].valor = calc;
        } else {
            valInput.value = '';
            items[idx].valor = 0;
        }
        salvarMultiEanItems(items);
    }

    container.querySelectorAll<HTMLInputElement>('.multi-ean-input').forEach(input => {
        const idx = parseInt(input.dataset.idx!, 10);
        input.addEventListener('input', () => recalcularEan(idx));
        input.addEventListener('blur', () => recalcularEan(idx));
    });

    container.querySelectorAll<HTMLInputElement>('.multi-ean-vol').forEach(input => {
        input.addEventListener('input', () => {
            const idx = parseInt(input.dataset.idx!, 10);
            recalcularEan(idx);
        });
    });
}

function obterMultiEanItems(): MultiEanItem[] {
    try {
        const raw = (document.getElementById('ocEan') as HTMLInputElement).dataset.multiEan;
        return raw ? JSON.parse(raw) : [];
    } catch { return []; }
}

function salvarMultiEanItems(items: MultiEanItem[]): void {
    (document.getElementById('ocEan') as HTMLInputElement).dataset.multiEan = JSON.stringify(items);
}

function adicionarItemMultiEan(): void {
    const items = obterMultiEanItems();
    items.push({ ean: '', volume: 0, valor: 0 });
    salvarMultiEanItems(items);
    renderMultiEanList();
    const inputs = document.querySelectorAll<HTMLInputElement>('#multiEanList input[data-field="ean"]');
    if (inputs.length) setTimeout(() => inputs[inputs.length - 1].focus(), 50);
}

function removerItemMultiEan(index: number): void {
    const items = obterMultiEanItems();
    items.splice(index, 1);
    salvarMultiEanItems(items);
    renderMultiEanList();
}

function copiarMultiEan(jsonEncoded: string): void {
    try {
        const eans: MultiEanItem[] = JSON.parse(decodeURIComponent(jsonEncoded));
        const texto = eans.map(e => `${e.ean} | ${e.volume || 0} un. | R$ ${(e.valor || 0).toFixed(2)}`).join('\n');
        navigator.clipboard.writeText(texto).then(() => {
            showToast('Dados dos EANs copiados!');
        }).catch(() => {
            showToast('Erro ao copiar.');
        });
    } catch { /* ignore */ }
}

function atualizarVisibilidadeLimparMultiEan(): void {
    const btn = document.getElementById('btnLimparMultiEan') as HTMLElement;
    const eanInput = document.getElementById('ocEan') as HTMLInputElement;
    btn.classList.toggle('hidden', !eanInput.dataset.multiEan);
}

function limparMultiEan(): void {
    const eanInput = document.getElementById('ocEan') as HTMLInputElement;
    delete eanInput.dataset.multiEan;
    eanInput.value = '';
    (document.getElementById('ocVolume') as HTMLInputElement).value = '';
    (document.getElementById('ocValor') as HTMLInputElement).value = '';
    atualizarVisibilidadeLimparMultiEan();
    eanInput.focus();
}

function confirmarMultiEan(): void {
    let items = obterMultiEanItems().filter(item => item.ean.trim() !== '');
    if (items.length === 0) {
        showToast('Adicione pelo menos um EAN válido!');
        return;
    }
    const totalValor = items.reduce((sum, item) => sum + item.valor, 0);
    const totalVolume = items.reduce((sum, item) => sum + item.volume, 0);
    (document.getElementById('ocEan') as HTMLInputElement).value = 'Múltiplos EANs';
    (document.getElementById('ocVolume') as HTMLInputElement).value = totalVolume > 0 ? String(totalVolume) : '';
    (document.getElementById('ocValor') as HTMLInputElement).value = totalValor > 0 ? totalValor.toFixed(2) : '';
    salvarMultiEanItems(items);
    fecharModalMultiEan();
    atualizarVisibilidadeLimparMultiEan();
    showToast(`Múltiplos EANs registrados: ${items.length} itens`);
}

function importarPrecosEan(): void {
    (document.getElementById('importModalOverlay') as HTMLElement).style.display = 'block';
}

function abrirSeletorArquivoEan(): void {
    (document.getElementById('importModalOverlay') as HTMLElement).style.display = 'none';
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.xlsx,.xls';
    input.onchange = (e: Event) => {
        const file = (e.target as HTMLInputElement).files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev: ProgressEvent<FileReader>) => {
            const data = new Uint8Array(ev.target!.result as ArrayBuffer);
            const workbook = XLSX.read(data, { type: 'array' });
            const sheet = workbook.Sheets[workbook.SheetNames[0]];
            const json = XLSX.utils.sheet_to_json<Record<string, string>>(sheet);
            const map: Record<string, number> = {};
            json.forEach(row => {
                const ean = String(row['EAN'] || row['ean'] || '').trim();
                const valor = parseFloat(String(row['Valor'] || row['valor'] || '').replace(',', '.'));
                if (ean && !isNaN(valor)) map[ean] = valor;
            });
            precosEan = map;
            localStorage.setItem('precosEan', JSON.stringify(map));
            showToast(`Importados ${Object.keys(map).length} preços de EAN`);
        };
        reader.readAsArrayBuffer(file);
    };
    input.click();
}

function limparPrecosEan(): void {
    precosEan = {};
    localStorage.removeItem('precosEan');
    showToast('Preços EAN removidos!');
    (document.getElementById('importModalOverlay') as HTMLElement).style.display = 'none';
}

function fecharModalImportar(): void {
    (document.getElementById('importModalOverlay') as HTMLElement).style.display = 'none';
}

function baixarTemplatePrecos(): void {
    const data = [{ EAN: '', Valor: '' }];
    const ws = XLSX.utils.json_to_sheet(data);
    ws['!cols'] = [{ wch: 20 }, { wch: 15 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Preços');
    XLSX.writeFile(wb, 'Template_Precos_EAN.xlsx');
}

function toggleModoNoturno(): void {
    const html = document.documentElement;
    const ativo = html.classList.toggle('dark');
    localStorage.setItem('modoNoturno', ativo ? 'on' : 'off');
    const icon = document.getElementById('modoNoturnoIcon');
    if (icon) {
        icon.innerHTML = ativo
            ? '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"/>'
            : '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"/>';
    }
}

function toggleSidebar(): void {
    const hidden = document.body.classList.toggle('sidebar-hidden');
    localStorage.setItem('sidebarOculta', hidden ? 'on' : 'off');
    const icon = document.getElementById('topbarSidebarIcon');
    if (icon) {
        icon.innerHTML = hidden
            ? '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 5l7 7-7 7M5 5l7 7-7 7"/>'
            : '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 19l-7-7 7-7m8 14l-7-7 7-7"/>';
    }
}

function toggleColaboradores(): void {
    const body = document.getElementById('colabBody') as HTMLElement;
    const chevron = document.getElementById('colabChevron') as HTMLElement;
    if (!body || !chevron) return;
    const opening = !body.classList.contains('open');
    body.classList.toggle('open');
    chevron.textContent = opening ? '▼' : '▶';
}

function toggleLojas(): void {
    const body = document.getElementById('lojasBody') as HTMLElement;
    const chevron = document.getElementById('lojasChevron') as HTMLElement;
    if (!body || !chevron) return;
    const opening = !body.classList.contains('open');
    body.classList.toggle('open');
    chevron.textContent = opening ? '▼' : '▶';
}

function toggleUsers(): void {
    const body = document.getElementById('usersBody') as HTMLElement;
    const chevron = document.getElementById('usersChevron') as HTMLElement;
    if (!body || !chevron) return;
    const opening = !body.classList.contains('open');
    body.classList.toggle('open');
    chevron.textContent = opening ? '▼' : '▶';
}

function filtrarLojasSidebar(): void {
    const termo = (document.getElementById('buscaLojasSidebar') as HTMLInputElement).value.toLowerCase();
    document.querySelectorAll<HTMLElement>('#listaLojasSidebar li').forEach(item => {
        item.style.display = item.textContent?.toLowerCase().includes(termo) ? 'flex' : 'none';
    });
}

function exportarLojas(): void {
    if (!lojas.length) return showToast('Nenhuma loja cadastrada!');
    confirmarDownload('Deseja baixar a lista de lojas?', () => {
        const data = lojas.map(l => ({ Número: l.numero, Nome: l.nome }));
        const ws = XLSX.utils.json_to_sheet(data);
        ws['!cols'] = [{ wch: 10 }, { wch: 40 }];
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Lojas');
        XLSX.writeFile(wb, 'Lojas.xlsx');
        showToast('Lojas exportadas!');
    });
}

function aplicarSidebar(): void {
    const salvo = localStorage.getItem('sidebarOculta');
    if (salvo === 'off') {
        document.body.classList.remove('sidebar-hidden');
    } else {
        document.body.classList.add('sidebar-hidden');
        if (salvo !== 'on') localStorage.setItem('sidebarOculta', 'on');
    }
    const icon = document.getElementById('topbarSidebarIcon');
    if (icon) {
        icon.innerHTML = document.body.classList.contains('sidebar-hidden')
            ? '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 5l7 7-7 7M5 5l7 7-7 7"/>'
            : '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 19l-7-7 7-7m8 14l-7-7 7-7"/>';
    }
}

function aplicarModoNoturno(): void {
    if (localStorage.getItem('modoNoturno') === 'on') {
        document.documentElement.classList.add('dark');
        const icon = document.getElementById('modoNoturnoIcon');
        if (icon) icon.innerHTML = '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"/>';
    }
}

async function init(): Promise<void> {
    setupLoginForm();

    const sessionOk = await carregarPerfil();
    if (sessionOk) {
        showApp();
        atualizarVisibilidadeAdmin();
        if (currentUser?.funcao === 'admin') await carregarUsuarios();
    } else {
        showLogin();
    }

    const hoje = new Date().toISOString().split('T')[0];
    const dataInicio    = document.getElementById('rankDataInicio') as HTMLInputElement | null;
    const dataFim       = document.getElementById('rankDataFim')    as HTMLInputElement | null;
    const dataOcorrencia = document.getElementById('ocData')        as HTMLInputElement | null;

    const umDiaAtras = new Date();
    umDiaAtras.setDate(umDiaAtras.getDate() - 1);
    if (dataInicio)     dataInicio.value     = umDiaAtras.toISOString().split('T')[0];
    if (dataFim)        dataFim.value        = hoje;
    if (dataOcorrencia) dataOcorrencia.value = hoje;

    setupConfirmDownload();
    await carregarDados();
    setupOcAutocomplete();
    setupOcLojaAutocomplete();
    setupEnterNavigation();
    setupDrawerEnterNavigation();
    configurarAutoPrecoEan();
    atualizarVisibilidadeLimparMultiEan();
    aplicarModoNoturno();
    aplicarSidebar();

    const graficosContent = document.getElementById('graficosContent') as HTMLElement;
    const graficosIcon = document.getElementById('iconeToggleGraficos') as HTMLElement;
    if (graficosContent && localStorage.getItem('graficosAberto') === 'true') {
        graficosContent.classList.remove('hidden');
        if (graficosIcon) graficosIcon.style.transform = 'rotate(180deg)';
    }

    ultimoFiltroConfirmado = { inicio: dataInicio?.value || '', fim: dataFim?.value || '' };
}

function downloadChartPptx(canvasId: string): void {
    const canvas = document.getElementById(canvasId) as HTMLCanvasElement;
    if (!canvas) return;
    const imgData = canvas.toDataURL('image/png');
    const pptx = new PptxGenJS();
    pptx.defineLayout({ name: 'WIDE', width: 10, height: 5.625 });
    pptx.layout = 'WIDE';
    const slide = pptx.addSlide();
    slide.addImage({ data: imgData, x: 0.3, y: 0.3, w: 9.4, h: 5.025 });
    pptx.writeFile({ fileName: `${canvasId}.pptx` });
}

function toggleFullscreen(elementId: string): void {
    const el = document.getElementById(elementId);
    if (!el) return;
    el.classList.toggle('fs-open');
    updateFsIcons();
    requestAnimationFrame(() => {
        const m: Record<string, Chart | null> = { fsLojas: chartLojas, fsMotivos: chartMotivos, fsSeparadores: chartSeparadores, fsValorSeparadores: chartValorSeparadores };
        m[elementId]?.resize();
    });
}

function updateFsIcons(): void {
    document.querySelectorAll<HTMLElement>('[data-fs-btn]').forEach(btn => {
        const w = btn.closest('.chart-wrapper');
        btn.innerHTML = w?.classList.contains('fs-open')
            ? '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>'
            : '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 3H5a2 2 0 00-2 2v3m18 0V5a2 2 0 00-2-2h-3m0 18h3a2 2 0 002-2v-3M3 16v3a2 2 0 002 2h3"/></svg>';
    });
}

function toggleNumerosGraficos(): void {
    exibirNumerosGraficos = !exibirNumerosGraficos;
    const filtradas = ocorrenciasFiltradas();
    renderCharts(filtradas);
    const btn = document.querySelector('[onclick="toggleNumerosGraficos()"]') as HTMLElement;
    if (btn) btn.textContent = exibirNumerosGraficos ? 'Ocultar Números' : 'Mostrar Números';
}

function toggleGraficos(): void {
    const content = document.getElementById('graficosContent') as HTMLElement;
    const icon = document.getElementById('iconeToggleGraficos') as HTMLElement;
    const aberto = content.classList.toggle('hidden');
    icon.style.transform = aberto ? 'rotate(0deg)' : 'rotate(180deg)';
    localStorage.setItem('graficosAberto', aberto ? 'false' : 'true');
}

function alternarAbaRanking(aba: 'ocorrencias' | 'valor' | 'chamados'): void {
    abaAtiva = aba;
    const tabOcorr = document.getElementById('tabOcorrencias') as HTMLElement;
    const tabValor = document.getElementById('tabValor') as HTMLElement;
    const tabChamados = document.getElementById('tabChamados') as HTMLElement;
    const contentOcorr = document.getElementById('rankOcorrenciasContent') as HTMLElement;
    const contentValor = document.getElementById('rankValorContent') as HTMLElement;
    const contentChamados = document.getElementById('rankChamadosContent') as HTMLElement;

    const cls = (ativo: boolean) => ativo ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300';
    tabOcorr.className = `text-[10px] font-bold uppercase tracking-widest px-3 py-1.5 rounded-lg transition-all ${cls(aba === 'ocorrencias')}`;
    tabValor.className = `text-[10px] font-bold uppercase tracking-widest px-3 py-1.5 rounded-lg transition-all ${cls(aba === 'valor')}`;
    tabChamados.className = `text-[10px] font-bold uppercase tracking-widest px-3 py-1.5 rounded-lg transition-all ${cls(aba === 'chamados')}`;

    contentOcorr.classList.toggle('hidden', aba !== 'ocorrencias');
    contentValor.classList.toggle('hidden', aba !== 'valor');
    contentChamados.classList.toggle('hidden', aba !== 'chamados');
}

function aplicarFiltroData(): void {
    const inicio = (document.getElementById('rankDataInicio') as HTMLInputElement).value;
    const fim = (document.getElementById('rankDataFim') as HTMLInputElement).value;
    if (inicio && fim) {
        const dias = Math.ceil((new Date(fim).getTime() - new Date(inicio).getTime()) / (1000 * 60 * 60 * 24));
        if (!isNaN(dias) && dias > 60) {
            confirmarDownload(
                'O período selecionado tem mais de 2 meses. Carregar e exportar muitos dados repetidamente pode consumir todo o plano gratuito do banco. Deseja continuar?',
                () => {
                    ultimoFiltroConfirmado = { inicio, fim };
                    carregarDados();
                },
                true,
                () => {
                    (document.getElementById('rankDataInicio') as HTMLInputElement).value = ultimoFiltroConfirmado.inicio;
                    (document.getElementById('rankDataFim') as HTMLInputElement).value = ultimoFiltroConfirmado.fim;
                }
            );
            return;
        }
    }
    ultimoFiltroConfirmado = { inicio, fim };
    carregarDados();
}

function toggleModoSeparadores(): void {
    modoSeparadores = modoSeparadores === 'volume' ? 'ocorrencias' : 'volume';
    const btn = document.querySelector('[onclick="toggleModoSeparadores()"]') as HTMLElement;
    if (btn) btn.textContent = modoSeparadores === 'volume' ? 'Volume' : 'Ocorrências';
    const filtradas = ocorrenciasFiltradas();
    renderCharts(filtradas);
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}

(window as Window & typeof globalThis & Record<string, unknown>).toggleModoNoturno   = toggleModoNoturno;
(window as Window & typeof globalThis & Record<string, unknown>).toggleSidebar      = toggleSidebar;
(window as Window & typeof globalThis & Record<string, unknown>).toggleColaboradores = toggleColaboradores;
(window as Window & typeof globalThis & Record<string, unknown>).toggleUsers        = toggleUsers;
(window as Window & typeof globalThis & Record<string, unknown>).toggleLojas        = toggleLojas;
(window as Window & typeof globalThis & Record<string, unknown>).filtrarLojasSidebar = filtrarLojasSidebar;
(window as Window & typeof globalThis & Record<string, unknown>).exportarLojas       = exportarLojas;
(window as Window & typeof globalThis & Record<string, unknown>).showToast            = showToast;
(window as Window & typeof globalThis & Record<string, unknown>).toggleDrawer          = toggleDrawer;
(window as Window & typeof globalThis & Record<string, unknown>).removerItem           = removerItem;

(window as Window & typeof globalThis & Record<string, unknown>).closeDeleteModal      = closeDeleteModal;
(window as Window & typeof globalThis & Record<string, unknown>).closeDownloadModal    = closeDownloadModal;
(window as Window & typeof globalThis & Record<string, unknown>).prepararEdicaoSep     = prepararEdicaoSep;
(window as Window & typeof globalThis & Record<string, unknown>).cadastrarSeparador    = cadastrarSeparador;
(window as Window & typeof globalThis & Record<string, unknown>).prepararEdicaoLoja    = prepararEdicaoLoja;
(window as Window & typeof globalThis & Record<string, unknown>).cadastrarLoja         = cadastrarLoja;
(window as Window & typeof globalThis & Record<string, unknown>).lancarOcorrencia      = lancarOcorrencia;
(window as Window & typeof globalThis & Record<string, unknown>).fecharModal           = fecharModal;
(window as Window & typeof globalThis & Record<string, unknown>).render                = render;
(window as Window & typeof globalThis & Record<string, unknown>).exportarRankings      = exportarRankings;
(window as Window & typeof globalThis & Record<string, unknown>).exportarAbaAtiva       = exportarAbaAtiva;
(window as Window & typeof globalThis & Record<string, unknown>).abrirSeletorArquivoEan = abrirSeletorArquivoEan;
(window as Window & typeof globalThis & Record<string, unknown>).limparPrecosEan        = limparPrecosEan;
(window as Window & typeof globalThis & Record<string, unknown>).fecharModalImportar    = fecharModalImportar;
(window as Window & typeof globalThis & Record<string, unknown>).toggleNumerosGraficos = toggleNumerosGraficos;
(window as Window & typeof globalThis & Record<string, unknown>).toggleModoSeparadores = toggleModoSeparadores;
(window as Window & typeof globalThis & Record<string, unknown>).toggleFullscreen = toggleFullscreen;
(window as Window & typeof globalThis & Record<string, unknown>).downloadChartPptx = downloadChartPptx;
(window as Window & typeof globalThis & Record<string, unknown>).exportarLogsCompletos = exportarLogsCompletos;
(window as Window & typeof globalThis & Record<string, unknown>).exportarColaboradores = exportarColaboradores;
(window as Window & typeof globalThis & Record<string, unknown>).filtrarUsuarios       = filtrarUsuarios;
(window as Window & typeof globalThis & Record<string, unknown>).importarPrecosEan     = importarPrecosEan;
(window as Window & typeof globalThis & Record<string, unknown>).baixarTemplatePrecos  = baixarTemplatePrecos;
(window as Window & typeof globalThis & Record<string, unknown>).alternarAbaRanking    = alternarAbaRanking;
(window as Window & typeof globalThis & Record<string, unknown>).toggleGraficos        = toggleGraficos;
(window as Window & typeof globalThis & Record<string, unknown>).abrirModalMultiEan    = abrirModalMultiEan;
(window as Window & typeof globalThis & Record<string, unknown>).fecharModalMultiEan   = fecharModalMultiEan;
(window as Window & typeof globalThis & Record<string, unknown>).adicionarItemMultiEan = adicionarItemMultiEan;
(window as Window & typeof globalThis & Record<string, unknown>).removerItemMultiEan   = removerItemMultiEan;
(window as Window & typeof globalThis & Record<string, unknown>).confirmarMultiEan     = confirmarMultiEan;
(window as Window & typeof globalThis & Record<string, unknown>).copiarMultiEan        = copiarMultiEan;
(window as Window & typeof globalThis & Record<string, unknown>).aplicarFiltroData    = aplicarFiltroData;
(window as Window & typeof globalThis & Record<string, unknown>).limparMultiEan      = limparMultiEan;
(window as Window & typeof globalThis & Record<string, unknown>).fazerLogout         = fazerLogout;
(window as Window & typeof globalThis & Record<string, unknown>).abrirPerfil         = abrirPerfil;
(window as Window & typeof globalThis & Record<string, unknown>).fecharPerfil         = fecharPerfil;
(window as Window & typeof globalThis & Record<string, unknown>).salvarPerfil         = salvarPerfil;
(window as Window & typeof globalThis & Record<string, unknown>).cadastrarUsuario    = cadastrarUsuario;
(window as Window & typeof globalThis & Record<string, unknown>).editarUsuario      = editarUsuario;
(window as Window & typeof globalThis & Record<string, unknown>).cancelarEdicaoUser  = cancelarEdicaoUser;
(window as Window & typeof globalThis & Record<string, unknown>).alternarAtivoUsuario = alternarAtivoUsuario;
(window as Window & typeof globalThis & Record<string, unknown>).deletarUsuario     = deletarUsuario;
(window as Window & typeof globalThis & Record<string, unknown>).editarOcorrencia  = editarOcorrencia;
(window as Window & typeof globalThis & Record<string, unknown>).cancelarEdicaoOcorrencia = cancelarEdicaoOcorrencia;

