import { carregarPerfil, fazerLogin } from '@workspace/shared';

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
        } else {
            const dashUrl = (import.meta.env.VITE_DASHBOARD_URL as string | undefined) ?? '/dashboard/';
            window.location.href = dashUrl;
        }
        btn.disabled = false;
        btn.textContent = 'Entrar';
    });
}

async function init(): Promise<void> {
    const sessionOk = await carregarPerfil();
    if (sessionOk) {
        const dashUrl = (import.meta.env.VITE_DASHBOARD_URL as string | undefined) ?? '/dashboard/';
        window.location.href = dashUrl;
        return;
    }
    setupLoginForm();
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
