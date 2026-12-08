-- Motivos das ocorrências (página Ajustes). Rode uma vez no SQL Editor do Supabase.
create table if not exists public.motivos (
    id uuid primary key default gen_random_uuid(),
    nome text not null unique,
    cor text not null default '#64768a',
    created_at timestamptz not null default now()
);

alter table public.motivos enable row level security;

-- mesmas regras dos outros cadastros: qualquer usuário logado lê e edita
drop policy if exists "motivos_leitura" on public.motivos;
create policy "motivos_leitura" on public.motivos for select to authenticated using (true);
drop policy if exists "motivos_escrita" on public.motivos;
create policy "motivos_escrita" on public.motivos for all to authenticated using (true) with check (true);

-- os quatro motivos que o site já usava, na mesma ordem
insert into public.motivos (nome, cor, created_at) values
    ('Avaria', '#b4412f', now()),
    ('Sobras', '#0f7b6c', now() + interval '1 second'),
    ('Faltas', '#E8AF3E', now() + interval '2 seconds'),
    ('Não definido', '#8b9cad', now() + interval '3 seconds')
on conflict (nome) do nothing;

-- renomear um motivo atualiza as ocorrências por nome: índice para isso e para os filtros
create index if not exists ocorrencias_motivo_idx on public.ocorrencias (motivo);
create index if not exists ocorrencias_data_idx on public.ocorrencias (data);
