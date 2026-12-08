import { ocorrenciasFiltradas } from '../lib/dados';
import { E } from '../lib/estado';
import { ehCelular } from '../lib/ui';
import { renderCharts } from '../paginas/analise/analise';

export function atualizarVisibilidadeAdmin(): void {
    const sidebarSection = document.getElementById('adminUserSection') as HTMLElement;
    const drawerSection = document.getElementById('adminUserDrawerSection') as HTMLElement;
    const logoutBtn = document.getElementById('btnLogout') as HTMLElement;
    const isAdmin = E.currentUser?.funcao === 'admin';
    sidebarSection?.classList.toggle('hidden', !isAdmin);
    drawerSection?.classList.toggle('hidden', !isAdmin);
    if (logoutBtn) logoutBtn.style.display = E.currentUser ? '' : 'none';
    if (E.currentUser) {
        (document.getElementById('sidebarUserName') as HTMLElement).textContent = E.currentUser.nome;
        (document.getElementById('sidebarAvatar') as HTMLElement).textContent = E.currentUser.nome.charAt(0);
    }
}

// mesmos ícones do ThemeIcon do Dashboard
const ICONE_LUA = '<path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/>';

const ICONE_SOL = '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/>';

function atualizarIconeTema(): void {
    const ativo = document.documentElement.classList.contains('dark');
    const icon = document.getElementById('modoNoturnoIcon');
    if (icon) icon.innerHTML = ativo ? ICONE_SOL : ICONE_LUA;
    const label = document.getElementById('modoNoturnoLabel');
    if (label) label.textContent = ativo ? 'Modo claro' : 'Modo noturno';
}

export function toggleModoNoturno(): void {
    const ativo = document.documentElement.classList.toggle('dark');
    localStorage.setItem('modoNoturno', ativo ? 'on' : 'off');
    atualizarIconeTema();
    renderCharts(ocorrenciasFiltradas());
}

function atualizarIconeSidebar(): void {
    const icon = document.getElementById('topbarSidebarIcon');
    if (icon) icon.innerHTML = document.body.classList.contains('sidebar-hidden') ? '<path d="m9 18 6-6-6-6"/>' : '<path d="m15 18-6-6 6-6"/>';
}

export function toggleSidebar(): void {
    const hidden = document.body.classList.toggle('sidebar-hidden');
    // no celular o menu abre por cima da página: não guardar como preferência
    if (!ehCelular()) localStorage.setItem('sidebarOculta', hidden ? 'on' : 'off');
    atualizarIconeSidebar();
}

export function aplicarSidebar(): void {
    // menu expandido só quando o usuário escolheu e não está no celular
    const aberto = localStorage.getItem('sidebarOculta') === 'off' && !ehCelular();
    document.body.classList.toggle('sidebar-hidden', !aberto);
    atualizarIconeSidebar();
}

export function aplicarModoNoturno(): void {
    document.documentElement.classList.toggle('dark', localStorage.getItem('modoNoturno') === 'on');
    atualizarIconeTema();
}
