// Edge Function: cria usuário do sistema. Só um admin ativo consegue chamar.
// Substitui o signUp feito no navegador, que exigia o cadastro público ligado
// (qualquer pessoa com a URL do site conseguia criar conta e entrar).
//
// Publicar:  npx supabase functions deploy criar-usuario --project-ref <id-do-projeto>
// As variáveis SUPABASE_URL, SUPABASE_ANON_KEY e SUPABASE_SERVICE_ROLE_KEY já existem nas Edge Functions.
import { createClient } from 'npm:@supabase/supabase-js@2';

const CORS = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const responder = (status: number, corpo: Record<string, unknown>) =>
    new Response(JSON.stringify(corpo), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
    if (req.method !== 'POST') return responder(405, { erro: 'Método não permitido.' });

    const url = Deno.env.get('SUPABASE_URL')!;
    // quem chamou, com o token dele: as regras (RLS) valem normalmente aqui
    const comoQuemChamou = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, {
        global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
    });
    const { data: { user } } = await comoQuemChamou.auth.getUser();
    if (!user) return responder(401, { erro: 'Entre no sistema para cadastrar usuários.' });
    const { data: perfil } = await comoQuemChamou.from('usuarios').select('funcao,ativo').eq('id', user.id).single();
    if (perfil?.funcao !== 'admin' || !perfil.ativo) return responder(403, { erro: 'Apenas administradores podem cadastrar usuários.' });

    let corpo: { email?: string; nome?: string; senha?: string; funcao?: string };
    try { corpo = await req.json(); } catch { return responder(400, { erro: 'Pedido inválido.' }); }
    const email = String(corpo.email ?? '').trim().toLowerCase();
    const nome = String(corpo.nome ?? '').trim().toUpperCase().slice(0, 80);
    const senha = String(corpo.senha ?? '');
    const funcao = corpo.funcao === 'admin' ? 'admin' : 'user';
    // mesmas regras da tela: o servidor não confia no navegador
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !nome) return responder(400, { erro: 'Código e nome são obrigatórios.' });
    if (senha.length < 8 || !/[a-z]/i.test(senha) || !/\d/.test(senha)) return responder(400, { erro: 'A senha precisa ter 8+ caracteres, com letras e números.' });

    const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
    const { data, error } = await admin.auth.admin.createUser({ email, password: senha, email_confirm: true, user_metadata: { nome } });
    if (error) return responder(error.message.includes('already') ? 409 : 400, { erro: error.message.includes('already') ? 'Código já cadastrado.' : error.message });

    // o gatilho do banco cria a linha em usuarios; cargo e status vêm daqui, não do pedido público
    const { error: erroPerfil } = await admin.from('usuarios').update({ nome, funcao, ativo: true }).eq('id', data.user.id);
    if (erroPerfil) return responder(500, { erro: 'Conta criada, mas o perfil não foi atualizado: ' + erroPerfil.message });
    return responder(200, { id: data.user.id });
});
