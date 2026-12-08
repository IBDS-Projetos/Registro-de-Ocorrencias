import { toggleSidebar } from './layout/layout';
import { ocorrenciasFiltradas } from './lib/dados';
import { E } from './lib/estado';
import { ehCelular } from './lib/ui';
import { renderCharts } from './paginas/analise/analise';

export function showApp(): void {
    const loginScreen = document.getElementById('loginScreen');
    const appContent = document.getElementById('appContent');
    if (loginScreen) loginScreen.style.display = 'none';
    if (appContent) appContent.style.display = 'block';
    // saiu do /login: volta para a página que a pessoa tentou abrir
    if (location.pathname === urlDaPagina('login')) history.replaceState(null, '', urlDaPagina(E.voltarAposLogin || 'lancamento'));
    E.voltarAposLogin = '';
    if (E.paginasProntas) mostrarPagina();
}

// Login tem endereço próprio (/login), fora das páginas do sistema

export function showLogin(lembrarPagina = true): void {
    if (location.pathname !== urlDaPagina('login')) {
        E.voltarAposLogin = lembrarPagina ? paginaPedida() : '';
        history.replaceState(null, '', urlDaPagina('login'));
    }
    document.title = 'Entrar · Ocorrências';
    const loginScreen = document.getElementById('loginScreen');
    const appContent = document.getElementById('appContent');
    const logoutBtn = document.getElementById('btnLogout') as HTMLElement;
    if (loginScreen) loginScreen.style.display = 'flex';
    if (appContent) appContent.style.display = 'none';
    if (logoutBtn) logoutBtn.style.display = 'none';
    (document.getElementById('loginCodigo') as HTMLInputElement).value = '';
    (document.getElementById('loginSenha') as HTMLInputElement).value = '';
}

// ===== PÁGINAS (uma por aba do menu, escolhida pelo caminho da URL) =====
const PAGINAS: Record<string, { titulo: string; subtitulo: string }> = {
    lancamento: { titulo: 'Lançamento', subtitulo: 'Registre avarias, sobras e faltas.' },
    analise: { titulo: 'Análise', subtitulo: 'Indicadores e gráficos das ocorrências do período.' },
    registros: { titulo: 'Registros', subtitulo: 'Todas as ocorrências do período.' },
    cadastros: { titulo: 'Cadastros', subtitulo: 'Colaboradores, lojas e usuários do sistema.' },
    ajustes: { titulo: 'Ajustes', subtitulo: 'Motivos das ocorrências e preços por EAN.' },
};

// Páginas pelo caminho da URL (/analise, /registros...), sem #. Respeita o BASE_PATH do Vite.
const BASE_URL = import.meta.env.BASE_URL;

const urlDaPagina = (pagina: string) => BASE_URL + pagina;

export function paginaAtual(): string {
    const p = location.pathname.slice(BASE_URL.length).replace(/\/+$/, '');
    return p in PAGINAS ? p : 'lancamento';
}

// página que a URL pede, aceitando os links antigos com #
function paginaPedida(): string {
    const doHash = location.hash.slice(1);
    return doHash in PAGINAS ? doHash : paginaAtual();
}

export function irPara(pagina: string): void {
    if (paginaAtual() !== pagina || location.pathname !== urlDaPagina(pagina)) history.pushState(null, '', urlDaPagina(pagina));
    // já mostra agora: quem chama (ex.: editar ocorrência) foca um campo logo em seguida
    mostrarPagina();
}

function mostrarPagina(): void {
    const pagina = paginaAtual();
    document.querySelectorAll<HTMLElement>('[data-pagina]').forEach(el => {
        // inline: a classe hidden do Tailwind empata com grid/flex
        el.style.display = el.dataset.pagina === pagina ? '' : 'none';
    });
    document.querySelectorAll<HTMLAnchorElement>('.sidebar a.nav-item[data-pagina-link]').forEach(a => {
        const ativo = a.dataset.paginaLink === pagina;
        a.classList.toggle('is-active', ativo);
        if (ativo) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    (document.getElementById('paginaTitulo') as HTMLElement).textContent = PAGINAS[pagina].titulo;
    (document.getElementById('paginaSubtitulo') as HTMLElement).textContent = PAGINAS[pagina].subtitulo;
    document.title = `${PAGINAS[pagina].titulo} · Ocorrências`;
    // cadastros e ajustes não dependem do período
    (document.getElementById('filtroPeriodo') as HTMLElement).style.display = pagina === 'cadastros' || pagina === 'ajustes' ? 'none' : '';
    window.scrollTo(0, 0);
    // o Chart.js não mede canvas escondido: desenha ao abrir a página
    if (pagina === 'analise') renderCharts(ocorrenciasFiltradas());
}

export function setupPaginas(): void {
    E.paginasProntas = true;
    // links antigos com # (favoritos) e caminhos desconhecidos viram o caminho certo; sem sessão fica no /login
    if (E.currentUser && location.pathname !== urlDaPagina(paginaPedida())) history.replaceState(null, '', urlDaPagina(paginaPedida()));
    window.addEventListener('popstate', () => {
        // Voltar/Avançar não passa pelo login: sem sessão volta ao /login, com sessão sai dele
        if (!E.currentUser) return showLogin();
        if (location.pathname === urlDaPagina('login')) history.replaceState(null, '', urlDaPagina('lancamento'));
        mostrarPagina();
    });
    document.querySelectorAll<HTMLAnchorElement>('a[data-pagina-link]').forEach(a => {
        const pagina = a.dataset.paginaLink!;
        a.href = urlDaPagina(pagina);
        a.addEventListener('click', e => {
            // Ctrl/meio-clique abrem em nova aba normalmente
            if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
            e.preventDefault();
            irPara(pagina);
            if (ehCelular() && a.closest('.sidebar') && !document.body.classList.contains('sidebar-hidden')) toggleSidebar();
        });
    });
    if (E.currentUser) mostrarPagina();
}
