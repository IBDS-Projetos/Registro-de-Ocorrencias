import './styles.css';
import telaApp from './layout/app.html?raw';
import telaModais from './layout/modais.html?raw';
import telaMenuLateral from './layout/menu-lateral.html?raw';
import telaLogin from './paginas/login/login.html?raw';
import telaLancamento from './paginas/lancamento/lancamento.html?raw';
import telaAnalise from './paginas/analise/analise.html?raw';
import telaRegistros from './paginas/registros/registros.html?raw';
import telaCadastros from './paginas/cadastros/cadastros.html?raw';
import telaAjustes from './paginas/ajustes/ajustes.html?raw';
import { abrirModalConta, alternarMenuPerfil, fecharModalConta, salvarNomeConta, salvarSenhaConta, setupMenuPerfil } from './layout/conta';
import { aplicarModoNoturno, aplicarSidebar, atualizarVisibilidadeAdmin, toggleModoNoturno, toggleSidebar } from './layout/layout';
import { aplicarFiltroData, carregarDados, removerItem, render } from './lib/dados';
import { E } from './lib/estado';
import { closeDeleteModal, closeDownloadModal, dataLocal, diasAtras, setupConfirmDownload } from './lib/ui';
import { abrirSeletorArquivoEan, baixarTemplatePrecos, cadastrarMotivo, cancelarEdicaoMotivo, prepararEdicaoMotivo, limparPrecosEan, renderPrecosEan } from './paginas/ajustes/ajustes';
import { downloadChartPptx, toggleFullscreen, toggleModoSeparadores } from './paginas/analise/analise';
import { fecharDetalhe, verNosRegistros } from './paginas/analise/detalhe';
import { alternarAtivoUsuario, cadastrarLoja, cadastrarSeparador, cadastrarUsuario, cancelarEdicaoUser, carregarUsuarios, deletarUsuario, editarUsuario, exportarColaboradores, exportarLojas, filtrarLojasSidebar, filtrarUsuarios, prepararEdicaoLoja, prepararEdicaoSep, setupDrawerEnterNavigation, toggleColaboradores, toggleLojas, toggleUsers } from './paginas/cadastros/cadastros';
import { abrirModalMultiEan, adicionarItemMultiEan, alternarAbaRanking, atualizarVisibilidadeLimparMultiEan, cancelarEdicaoOcorrencia, configurarAutoPrecoEan, confirmarMultiEan, editarOcorrencia, exportarAbaAtiva, fecharModal, fecharModalMultiEan, lancarOcorrencia, limparMultiEan, removerItemMultiEan, setupEnterNavigation, setupOcAutocomplete, setupOcLojaAutocomplete } from './paginas/lancamento/lancamento';
import { carregarPerfil, fazerLogout, setupLoginForm } from './paginas/login/login';
import { copiarMultiEan, exportarLogsCompletos } from './paginas/registros/registros';
import { setupPaginas, showApp, showLogin } from './roteador';


async function init(): Promise<void> {
    setupLoginForm();
    setupMenuPerfil();

    const sessionOk = await carregarPerfil();
    if (sessionOk) {
        showApp();
        atualizarVisibilidadeAdmin();
        if (E.currentUser?.funcao === 'admin') await carregarUsuarios();
    } else {
        showLogin();
    }

    // período padrão: a última semana até hoje
    const dataInicio = document.getElementById('rankDataInicio') as HTMLInputElement;
    const dataFim    = document.getElementById('rankDataFim')    as HTMLInputElement;
    dataInicio.value = diasAtras(7);
    dataFim.value    = dataLocal();
    (document.getElementById('ocData') as HTMLInputElement).value = dataLocal();
    E.ultimoFiltroConfirmado = { inicio: dataInicio.value, fim: dataFim.value };

    setupConfirmDownload();
    // sem sessão não há o que buscar: o login carrega depois
    if (sessionOk) await carregarDados();
    setupOcAutocomplete();
    setupOcLojaAutocomplete();
    setupEnterNavigation();
    setupDrawerEnterNavigation();
    configurarAutoPrecoEan();
    renderPrecosEan();
    atualizarVisibilidadeLimparMultiEan();
    aplicarModoNoturno();
    aplicarSidebar();

    setupPaginas();
}

// Cada página tem seu HTML em src/paginas/<página>/; aqui elas entram na moldura do sistema
function montarTelas(): void {
    const paginas = [telaLancamento, telaAnalise, telaRegistros, telaCadastros, telaAjustes].join('\n');
    const app = telaApp
        .replace('<!-- modais -->', telaModais)
        .replace('<!-- menu-lateral -->', telaMenuLateral)
        .replace('<!-- paginas -->', paginas);
    document.body.insertAdjacentHTML('afterbegin', telaLogin + app);
    // Gerenciadores de senha e extensões ignoram autocomplete="off" e oferecem e-mail/alias nos campos de busca;
    // cada um tem sua marca de "ignorar". Login e senhas (com autocomplete próprio) continuam liberados.
    document.querySelectorAll<HTMLInputElement>('input:not([type=password]):not([type=checkbox]):not([type=radio])').forEach(campo => {
        const ac = campo.getAttribute('autocomplete');
        if (ac && ac !== 'off') return;
        campo.setAttribute('autocomplete', 'off');
        for (const marca of ['data-lpignore', 'data-1p-ignore', 'data-bwignore', 'data-protonpass-ignore']) campo.setAttribute(marca, 'true');
        campo.setAttribute('data-form-type', 'other');
    });
}
montarTelas();

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}


// funções chamadas pelos onclick do HTML
Object.assign(window, {
    toggleModoNoturno,
    toggleSidebar,
    toggleColaboradores,
    toggleUsers,
    toggleLojas,
    filtrarLojasSidebar,
    exportarLojas,
    removerItem,
    closeDeleteModal,
    closeDownloadModal,
    prepararEdicaoSep,
    cadastrarSeparador,
    prepararEdicaoLoja,
    cadastrarLoja,
    lancarOcorrencia,
    fecharModal,
    render,
    exportarAbaAtiva,
    abrirSeletorArquivoEan,
    limparPrecosEan,
    cadastrarMotivo,
    prepararEdicaoMotivo,
    cancelarEdicaoMotivo,
    renderPrecosEan,
    toggleModoSeparadores,
    toggleFullscreen,
    downloadChartPptx,
    exportarLogsCompletos,
    exportarColaboradores,
    filtrarUsuarios,
    baixarTemplatePrecos,
    alternarAbaRanking,
    abrirModalMultiEan,
    fecharModalMultiEan,
    adicionarItemMultiEan,
    removerItemMultiEan,
    confirmarMultiEan,
    copiarMultiEan,
    aplicarFiltroData,
    limparMultiEan,
    fazerLogout,
    alternarMenuPerfil,
    abrirModalConta,
    fecharModalConta,
    salvarNomeConta,
    salvarSenhaConta,
    cadastrarUsuario,
    editarUsuario,
    cancelarEdicaoUser,
    alternarAtivoUsuario,
    deletarUsuario,
    editarOcorrencia,
    cancelarEdicaoOcorrencia,
    fecharDetalhe,
    verNosRegistros,
});
