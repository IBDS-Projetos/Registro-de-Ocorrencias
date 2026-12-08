-- Endurecimento de segurança. Rode uma vez no SQL Editor do Supabase (pode rodar de novo sem problema).
-- Depende da função public.is_admin(), que já existe (sql_login_rls.sql).

-- 1) Ninguém se promove a admin nem se reativa sozinho.
--    A tela "Alterar nome" atualiza a própria linha de usuarios; sem isto, a mesma permissão
--    deixaria um usuário comum mandar { funcao: 'admin' } direto pela API.
--    Também neutraliza contas criadas pelo cadastro público: nascem como usuário comum e inativas.
create or replace function public.proteger_usuarios()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
    pode boolean := coalesce(public.is_admin(), false) or coalesce(auth.role(), '') = 'service_role';
begin
    if tg_op = 'INSERT' then
        if not pode then
            new.funcao := 'user';
            new.ativo := false;
        end if;
    elsif not pode and (
        new.funcao is distinct from old.funcao or
        new.ativo  is distinct from old.ativo  or
        new.codigo is distinct from old.codigo or
        new.id     is distinct from old.id
    ) then
        raise exception 'Apenas administradores podem alterar cargo, status ou código';
    end if;
    return new;
end;
$$;

drop trigger if exists proteger_usuarios on public.usuarios;
create trigger proteger_usuarios
    before insert or update on public.usuarios
    for each row execute function public.proteger_usuarios();


-- 2) Auditoria (só leitura): cole o resultado de volta para revisão.
-- 2a. Tabelas do schema public sem RLS ligado (deve voltar vazio)
select tablename as tabela_sem_rls
from pg_tables
where schemaname = 'public' and not rowsecurity;

-- 2b. Regras de acesso de cada tabela: confira se exigem usuário ATIVO, não só "logado"
select tablename as tabela, policyname as regra, cmd as operacao, roles, qual as condicao, with_check
from pg_policies
where schemaname = 'public'
order by tablename, cmd;

-- 2c. Gatilhos que criam a linha em usuarios quando uma conta nasce
select t.tgname as gatilho, pg_get_functiondef(t.tgfoid) as definicao
from pg_trigger t
where t.tgrelid = 'auth.users'::regclass and not t.tgisinternal;
