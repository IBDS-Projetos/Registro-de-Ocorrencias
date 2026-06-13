import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

if (!supabaseUrl || !supabaseKey) {
    const missing: string[] = [];
    if (!supabaseUrl) missing.push('VITE_SUPABASE_URL');
    if (!supabaseKey) missing.push('VITE_SUPABASE_ANON_KEY');
    document.body.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:center;height:100vh;font-family:sans-serif;flex-direction:column;gap:1.2rem;background:#0f172a;color:#f8fafc;padding:2rem">
        <h2 style="font-size:1.4rem;font-weight:bold;margin:0">Variável(is) de ambiente não encontrada(s)</h2>
        <div style="background:#1e293b;border:1px solid #334155;border-radius:8px;padding:1.2rem;max-width:520px;width:100%">
            <p style="color:#f87171;margin:0 0 .8rem;font-size:.95rem">Faltando: <strong>${missing.join(', ')}</strong></p>
            <ol style="color:#cbd5e1;font-size:.88rem;line-height:1.8;margin:0;padding-left:1.2rem">
                <li>O arquivo <code style="background:#0f172a;padding:1px 5px;border-radius:3px">.env</code> deve existir na raiz do projeto</li>
                <li>Conteúdo esperado:<br><pre style="background:#0f172a;padding:.6rem;border-radius:4px;margin:.4rem 0 0;font-size:.82rem">VITE_SUPABASE_URL=https://xxx.supabase.co\nVITE_SUPABASE_ANON_KEY=eyJhbGci...</pre></li>
                <li>Após salvar o <code style="background:#0f172a;padding:1px 5px;border-radius:3px">.env</code>, reinicie o servidor com <code style="background:#0f172a;padding:1px 5px;border-radius:3px">pnpm dev:login</code> ou <code style="background:#0f172a;padding:1px 5px;border-radius:3px">pnpm dev:dashboard</code></li>
            </ol>
        </div>
    </div>`;
    throw new Error(`Variáveis de ambiente faltando: ${missing.join(', ')}`);
}

export const supabase = createClient(supabaseUrl, supabaseKey);
