# Sistema de Ocorrências

Painel de registro e controle de ocorrências (Avaria, Sobras, Faltas) por colaborador e loja, com exportação XLSX e PWA.

## Pré-requisitos

- [Node.js](https://nodejs.org/) v18 ou superior
- npm (incluído com Node.js)

## Instalação

```bash
# 1. Instale as dependências
npm install

# 2. Crie o arquivo de variáveis de ambiente
cp .env.example .env
```

Abra o `.env` e preencha com suas credenciais do Supabase:

```
VITE_SUPABASE_URL=https://SEU-PROJETO.supabase.co
VITE_SUPABASE_ANON_KEY=sua-chave-anon-aqui
```

> Encontre esses valores em: **Supabase → seu projeto → Settings → API**

## Uso

```bash
# Desenvolvimento
npm run dev

# Build de produção
npm run build

# Preview do build
npm run preview
```

## Banco de Dados (Supabase)

Execute no **SQL Editor** do seu projeto Supabase:

```sql
-- Separadores (colaboradores)
create table separadores (
  id uuid default gen_random_uuid() primary key,
  "user" text not null,
  nome text not null,
  setor text,
  created_at timestamp with time zone default now()
);

-- Lojas
create table lojas (
  id uuid default gen_random_uuid() primary key,
  numero text not null,
  nome text not null,
  created_at timestamp with time zone default now()
);

-- Ocorrências
create table ocorrencias (
  id uuid default gen_random_uuid() primary key,
  "user" text,
  nome text,
  setor text,
  motivo text,
  loja text,
  nfe text,
  chamado text,
  data date,
  volume integer,
  created_at timestamp with time zone default now()
);
```

## Estrutura do projeto

```
ocorrencias/
├── index.html              # Estrutura HTML do app
├── public/
│   ├── manifest.json       # PWA manifest
│   └── service-worker.js   # Service Worker (PWA)
├── src/
│   ├── main.ts             # Toda a lógica TypeScript
│   └── styles.css          # CSS customizado + Tailwind
├── vite.config.ts
├── tsconfig.json
├── package.json
├── .env                    # Credenciais (não sobe ao GitHub)
└── .env.example            # Modelo
```

## Funcionalidades

- **Lançamento de Ocorrências**: Avaria, Sobras ou Faltas por colaborador, loja, NFe, chamado e volume
- **Detecção de duplicidade**: Alerta ao registrar mesma NFe + motivo
- **Desempenho**: Ranking de colaboradores críticos e lojas com mais erros, com filtro por período
- **Fluxo de Registros**: Tabela completa de histórico com exclusão por linha
- **Exportação XLSX**: Ranking, histórico completo e lista de colaboradores
- **Cadastro**: Colaboradores (separadores) e lojas via painel lateral
- **PWA**: Instalável como app no celular/desktop

## GitHub

O `.env` está no `.gitignore` e nunca será enviado ao repositório.
Ao clonar em outra máquina, repita o passo de criação do `.env`.
# Registro-de-Ocorrencias
