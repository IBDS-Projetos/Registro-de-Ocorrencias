import { E } from './estado';

export const svg = (d: string, size = 24) =>
    `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;

const LIXEIRA = 'M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6';

export const ICONE = {
    lixeira: svg(LIXEIRA),
    alerta: svg('M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0zM12 9v4M12 17h.01'),
    baixar: svg('M12 3v12M8 11l4 4 4-4M4 17v2a2 2 0 002 2h12a2 2 0 002-2v-2'),
    editar: svg('M12 20h9M16.5 3.5a2.12 2.12 0 013 3L7 19l-4 1 1-4z', 16),
    fechar: svg('M18 6 6 18M6 6l12 12', 16),
};

// igual ao EmptyState do Dashboard
export const estadoVazio = (titulo: string, texto = '') => `
    <div class="flex flex-col items-center justify-center gap-2 py-10 text-center">
        <div class="flex h-10 w-10 items-center justify-center rounded-full bg-zinc-100 text-zinc-400 dark:bg-zinc-800">${svg('M3 3h18v18H3zM9 9l6 6M15 9l-6 6', 18)}</div>
        <p class="text-sm font-semibold text-zinc-700 dark:text-zinc-200">${titulo}</p>
        ${texto ? `<p class="max-w-sm text-sm text-zinc-500 dark:text-zinc-400">${texto}</p>` : ''}
    </div>`;

export const BTN_EDITAR = (onclick: string, rotulo: string) =>
    `<button type="button" onclick="${onclick}" class="btn-icon" title="Editar" aria-label="Editar ${esc(rotulo)}">${ICONE.editar}</button>`;

export const BTN_EXCLUIR = (onclick: string, rotulo: string) =>
    `<button type="button" onclick="${onclick}" class="btn-icon is-danger" title="Excluir" aria-label="Excluir ${esc(rotulo)}">${svg(LIXEIRA, 16)}</button>`;

export async function comBotaoOcupado(id: string, texto: string, fn: () => Promise<void>): Promise<void> {
    const btn = document.getElementById(id) as HTMLButtonElement;
    const original = btn.textContent;
    btn.disabled = true;
    btn.textContent = texto;
    try { await fn(); } finally { btn.disabled = false; btn.textContent = original; }
}

const TOM_TOAST = {
    sucesso: { cor: '#16a34a', d: 'M12 0a12 12 0 1012 12A12.014 12.014 0 0012 0zm6.927 8.2l-6.845 9.289a1.011 1.011 0 01-1.43.188l-4.888-3.908a1 1 0 111.25-1.562l4.076 3.261 6.227-8.451a1 1 0 111.61 1.183z' },
    erro: { cor: '#dc2626', d: 'M12 0a12 12 0 1012 12A12.013 12.013 0 0012 0zm3.707 14.293a1 1 0 11-1.414 1.414L12 13.414l-2.293 2.293a1 1 0 01-1.414-1.414L10.586 12 8.293 9.707a1 1 0 011.414-1.414L12 10.586l2.293-2.293a1 1 0 011.414 1.414L13.414 12z' },
    aviso: { cor: '#f59e0b', d: 'M12 0a12 12 0 1012 12A12.013 12.013 0 0012 0zm-1 6a1 1 0 012 0v6a1 1 0 01-2 0zm1 12.25a1.25 1.25 0 111.25-1.25A1.25 1.25 0 0112 18.25z' },
};

// shortcut: o tom vem do texto da mensagem; passar o tom em cada chamada se as mensagens mudarem muito
function tomDoToast(msg: string): keyof typeof TOM_TOAST {
    if (/^erro|não foi|inválid/i.test(msg)) return 'erro';
    if (/obrigat|preencha|não pode|mínimo|muito curta|nenhum|já cadastrado|não encontrado|adicione/i.test(msg)) return 'aviso';
    return 'sucesso';
}

export function showToast(msg: string): void {
    const toast = document.getElementById('toast') as HTMLElement;
    const toastMsg = document.getElementById('toastMsg') as HTMLElement;
    const tom = TOM_TOAST[tomDoToast(msg)];
    const path = document.querySelector('#toastIcon path') as SVGPathElement;
    path.setAttribute('d', tom.d);
    path.setAttribute('fill', tom.cor);
    const bar = document.getElementById('toastBar') as HTMLElement;
    bar.style.backgroundColor = tom.cor;
    bar.style.animation = 'none';
    void bar.offsetWidth; // reinicia a barra de tempo
    bar.style.animation = '';
    toastMsg.textContent = msg;
    toast.classList.remove('hiding');
    toast.style.display = 'block';
    setTimeout(() => {
        toast.classList.add('hiding');
        setTimeout(() => { toast.style.display = 'none'; }, 250);
    }, 3500);
}

export function prepararModalExclusao(titulo: string, msg: string): void {
    const icon = document.getElementById('deleteModalIcon') as HTMLElement;
    icon.innerHTML = ICONE.lixeira;
    icon.className = 'flex h-12 w-12 items-center justify-center rounded-full bg-bad/10 text-bad dark:text-bad-light';
    (document.getElementById('deleteModalTitle') as HTMLElement).textContent = titulo;
    (document.getElementById('deleteModalMsg') as HTMLElement).textContent = msg;
}

export function closeDeleteModal(): void {
    (document.getElementById('deleteModalOverlay') as HTMLElement).style.display = 'none';
}

export function confirmarDownload(msg: string, fn: () => void, isWarning = false, onCancel?: () => void): void {
    E.pendenciaDownload = fn;
    E.pendenciaCancelDownload = onCancel || null;
    (document.getElementById('downloadModalMsg') as HTMLElement).textContent = msg;
    const icon = document.getElementById('downloadModalIcon') as HTMLElement;
    const title = document.getElementById('downloadModalTitle') as HTMLElement;
    if (isWarning) {
        if (icon) { icon.innerHTML = ICONE.alerta; icon.className = 'flex h-12 w-12 items-center justify-center rounded-full bg-accent/20 text-accent-hover dark:text-accent-light'; }
        if (title) title.textContent = 'Período longo';
    } else {
        if (icon) { icon.innerHTML = ICONE.baixar; icon.className = 'flex h-12 w-12 items-center justify-center rounded-full bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300'; }
        if (title) title.textContent = 'Baixar planilha';
    }
    (document.getElementById('downloadModalOverlay') as HTMLElement).style.display = 'block';
}

export function closeDownloadModal(): void {
    (document.getElementById('downloadModalOverlay') as HTMLElement).style.display = 'none';
    if (E.pendenciaCancelDownload) E.pendenciaCancelDownload();
    E.pendenciaDownload = null;
    E.pendenciaCancelDownload = null;
}

export function setupConfirmDownload(): void {
    document.getElementById('confirmDownloadBtn')?.addEventListener('click', () => {
        if (E.pendenciaDownload) E.pendenciaDownload();
        closeDownloadModal();
    });
}

// ===== Virtualização: só as linhas visíveis (e uma folga) existem no DOM =====
export const observadores = new WeakMap<Element, ResizeObserver>();

export function observarTamanho(el: Element, fn: () => void): void {
    observadores.get(el)?.disconnect();
    const ro = new ResizeObserver(fn);
    ro.observe(el);
    observadores.set(el, ro);
}

export function listaVirtual(el: HTMLElement, total: number, altura: number, linha: (i: number) => string,
    o: { cabecalho?: string; larguraMin?: string; vazio?: string } = {}): void {
    el.onscroll = null;
    if (!total) { observadores.get(el)?.disconnect(); el.innerHTML = o.vazio || ''; return; }
    const larg = o.larguraMin ? `min-width:${o.larguraMin};` : '';
    el.innerHTML = (o.cabecalho ? `<div class="sticky top-0 z-10" style="${larg}">${o.cabecalho}</div>` : '') +
        `<div style="position:relative;${larg}height:${total * altura}px"></div>`;
    const trilho = el.lastElementChild as HTMLElement;
    let janela = '';
    const desenhar = () => {
        const topo = el.scrollTop - trilho.offsetTop;
        const ini = Math.max(0, Math.floor(topo / altura) - 6);
        const fim = Math.min(total, Math.ceil((topo + el.clientHeight) / altura) + 6);
        if (`${ini}:${fim}` === janela) return;
        janela = `${ini}:${fim}`;
        let html = '';
        for (let i = ini; i < fim; i++) html += `<div style="position:absolute;left:0;right:0;top:${i * altura}px;height:${altura}px">${linha(i)}</div>`;
        trilho.innerHTML = html;
    };
    el.onscroll = desenhar;
    // página escondida mede 0: redesenha quando ela aparece ou muda de tamanho
    observarTamanho(el, () => { janela = ''; desenhar(); });
    desenhar();
}

// data local em AAAA-MM-DD (toISOString usa UTC: depois das 21h no Brasil já seria o dia seguinte)
export const dataLocal = (d = new Date()) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const diasAtras = (n: number) => { const d = new Date(); d.setDate(d.getDate() - n); return dataLocal(d); };

// texto do banco vai para innerHTML: escapa para não virar HTML
export const esc = (v: unknown) => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

export const brl = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export const inteiro = (v: number) => v.toLocaleString('pt-BR');

export const curto = (s: string, n = 26) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

export const ehCelular = () => window.matchMedia('(max-width: 767px)').matches;

export function alternarSecao(bodyId: string, chevronId: string): void {
    const body = document.getElementById(bodyId) as HTMLElement;
    const chevron = document.getElementById(chevronId) as HTMLElement;
    if (!body || !chevron) return;
    const opening = body.classList.toggle('open');
    chevron.style.transform = opening ? 'rotate(90deg)' : '';
}
