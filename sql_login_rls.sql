-- ============================================================
-- SCRIPT FINAL - Login com código (ex: 3375@usuario.ocorrencias)
-- Execute no SQL Editor do Supabase Dashboard
-- ============================================================

-- 1. Criar tabela de perfis
create table if not exists public.usuarios (
  id uuid references auth.users on delete cascade primary key,
  codigo text unique not null,
  nome text not null,
  funcao text not null default 'user' check (funcao in ('admin', 'user')),
  ativo boolean default true,
  created_at timestamp with time zone default now()
);

-- 2. Trigger: criar perfil automaticamente ao cadastrar usuario
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.usuarios (id, codigo, nome, funcao)
  values (
    new.id,
    split_part(new.email, '@', 1),
    coalesce(new.raw_user_meta_data ->> 'nome', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data ->> 'funcao', 'user')
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 3. Funcao para verificar admin (security definer quebra recursao de RLS)
create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1 from public.usuarios
    where id = auth.uid() and funcao = 'admin' and ativo = true
  );
$$;

-- 4. Habilitar RLS em TODAS as tabelas
alter table if exists public.usuarios enable row level security;
alter table if exists public.separadores enable row level security;
alter table if exists public.lojas enable row level security;
alter table if exists public.ocorrencias enable row level security;

-- 5. Remover politicas antigas
drop policy if exists "Usuarios veem seu proprio perfil" on public.usuarios;
drop policy if exists "Admins veem todos os perfis" on public.usuarios;
drop policy if exists "Admins podem atualizar perfis" on public.usuarios;
drop policy if exists "Usuarios podem atualizar seu perfil" on public.usuarios;
drop policy if exists "Usuarios podem atualizar propria senha" on public.usuarios;
drop policy if exists "Autenticados podem ler separadores" on public.separadores;
drop policy if exists "Autenticados podem inserir separadores" on public.separadores;
drop policy if exists "Admins podem atualizar separadores" on public.separadores;
drop policy if exists "Admins podem deletar separadores" on public.separadores;
drop policy if exists "Autenticados podem ler lojas" on public.lojas;
drop policy if exists "Autenticados podem inserir lojas" on public.lojas;
drop policy if exists "Admins podem atualizar lojas" on public.lojas;
drop policy if exists "Admins podem deletar lojas" on public.lojas;
drop policy if exists "Autenticados podem ler ocorrencias" on public.ocorrencias;
drop policy if exists "Autenticados podem inserir ocorrencias" on public.ocorrencias;
drop policy if exists "Admins podem atualizar ocorrencias" on public.ocorrencias;
drop policy if exists "Admins podem atualizar ocorrencias" on public.ocorrencias;
drop policy if exists "Autenticados podem atualizar ocorrencias" on public.ocorrencias;
drop policy if exists "Admins podem deletar ocorrencias" on public.ocorrencias;

-- 6. Politicas para usuarios (usa is_admin() que é security definer)
create policy "Usuarios veem seu proprio perfil"
  on public.usuarios for select
  using (auth.uid() = id);

create policy "Admins veem todos os perfis"
  on public.usuarios for select
  using (public.is_admin());

create policy "Admins podem atualizar perfis"
  on public.usuarios for update
  using (public.is_admin())
  with check (public.is_admin());

create policy "Usuarios podem atualizar seu perfil"
  on public.usuarios for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- 7. Politicas para separadores
create policy "Autenticados podem ler separadores"
  on public.separadores for select
  to authenticated using (true);

create policy "Autenticados podem inserir separadores"
  on public.separadores for insert
  to authenticated with check (true);

create policy "Admins podem atualizar separadores"
  on public.separadores for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admins podem deletar separadores"
  on public.separadores for delete
  to authenticated
  using (public.is_admin());

-- 8. Politicas para lojas
create policy "Autenticados podem ler lojas"
  on public.lojas for select
  to authenticated using (true);

create policy "Autenticados podem inserir lojas"
  on public.lojas for insert
  to authenticated with check (true);

create policy "Admins podem atualizar lojas"
  on public.lojas for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admins podem deletar lojas"
  on public.lojas for delete
  to authenticated
  using (public.is_admin());

-- 9. Politicas para ocorrencias
create policy "Autenticados podem ler ocorrencias"
  on public.ocorrencias for select
  to authenticated using (true);

create policy "Autenticados podem inserir ocorrencias"
  on public.ocorrencias for insert
  to authenticated with check (true);

create policy "Admins podem atualizar ocorrencias"
  on public.ocorrencias for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Autenticados podem atualizar ocorrencias"
  on public.ocorrencias for update
  to authenticated
  using (true)
  with check (true);

create policy "Admins podem deletar ocorrencias"
  on public.ocorrencias for delete
  to authenticated
  using (public.is_admin());

-- 10. Funcao para admin deletar usuario (auth + cascade na tabela public)
create or replace function public.deletar_usuario(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.usuarios where id = auth.uid() and funcao = 'admin' and ativo = true) then
    raise exception 'Apenas administradores podem deletar usuarios';
  end if;
  delete from auth.users where id = p_user_id;
end;
$$;

-- 11. Remover admin antigo (se existia com outro dominio) e criar o novo
delete from public.usuarios where codigo = 'admin';
delete from auth.users where email like 'admin@%';

-- 11. Criar admin padrao (email: admin@usuario.ocorrencias, senha: admin)
do $$
begin
  if not exists (select 1 from auth.users where email = 'admin@usuario.ocorrencias') then
    insert into auth.users
      (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, email_change, email_change_token_new, recovery_token)
    values
      ('00000000-0000-0000-0000-000000000000',
       gen_random_uuid(),
       'authenticated',
       'authenticated',
       'admin@usuario.ocorrencias',
       crypt('admin', gen_salt('bf')),
       now(),
       '{"provider":"email","providers":["email"]}',
       '{"nome":"Administrador","funcao":"admin"}',
       now(),
       now(),
       '', '', '', '');
  end if;
end $$;
