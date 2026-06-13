# Registro de Ocorrências

Sistema de registro e gestão de ocorrências com login, dashboard, gráficos e exportação de planilhas.

## Pré-requisitos

- [Node.js](https://nodejs.org/) >= 18
- [pnpm](https://pnpm.io/) >= 9 — instale com: `npm install -g pnpm`

## Configuração inicial

1. **Clone ou extraia o projeto**

2. **Configure as variáveis de ambiente:**
   Copie o `.env.example` para `.env` na raiz do projeto e preencha com suas credenciais do Supabase:
   ```
   VITE_SUPABASE_URL=https://seu-projeto.supabase.co
   VITE_SUPABASE_ANON_KEY=sua-chave-anon-aqui
   ```

3. **Instale as dependências:**
   ```bash
   pnpm install
   ```

## Desenvolvimento (modo dev)

As duas aplicações rodam em portas separadas no modo desenvolvimento:

```bash
# Terminal 1 — Tela de login (porta 5173)
pnpm dev:login

# Terminal 2 — Dashboard (porta 5175)
pnpm dev:dashboard
```

Abra `http://localhost:5173` para o login e `http://localhost:5175` para o dashboard.

> **Dica:** Em modo dev, após o login você pode ser redirecionado para `/dashboard/` na mesma porta. Acesse o dashboard diretamente em `http://localhost:5175`.

## Build para produção

```bash
pnpm build
```

Esse comando gera um único diretório `dist/` pronto para o Cloudflare Pages:
- `dist/login/` — tela de login em `/login`
- `dist/dashboard/` — dashboard em `/dashboard`
- `dist/_redirects` — regras para abrir `/login`, `/dashboard` e redirecionar `/` para `/login/`

No Cloudflare Pages, configure:

```txt
Build command: pnpm build
Build output directory: dist
```

Também cadastre as variáveis em **Settings → Environment variables** no Cloudflare Pages:

```txt
VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_ANON_KEY=sua-chave-anon-aqui
VITE_DASHBOARD_URL=/dashboard/
VITE_LOGIN_URL=/login/
```

Depois de salvar as variáveis, faça um novo deploy. Como o Vite injeta essas variáveis durante o build, um deploy antigo continuará sem as chaves.

Depois do deploy, as URLs ficam assim:

```txt
https://registro-de-ocorrencias.pages.dev/login
https://registro-de-ocorrencias.pages.dev/dashboard
```

## Deploy com Nginx (exemplo)

Configure o Nginx para servir os dois apps a partir do mesmo domínio:

```nginx
server {
    listen 80;
    server_name seu-dominio.com;

    location /login/ {
        root /caminho/para/dist;
        try_files $uri $uri/ /login/index.html;
    }

    location /dashboard/ {
        root /caminho/para/dist;
        try_files $uri $uri/ /dashboard/index.html;
    }

    location / {
        return 301 /login/;
    }
}
```

## Estrutura do projeto

```
Registro-de-Ocorrencias/
├── .env                    # Variáveis de ambiente (não commitar!)
├── .env.example            # Modelo do .env
├── package.json            # Scripts e workspace root
├── pnpm-workspace.yaml     # Configuração do workspace pnpm
├── tsconfig.base.json      # Configuração TypeScript base
├── public/                 # Assets públicos (favicon, logo, PWA)
├── apps/
│   ├── login/              # App de login (porta 5173 em dev)
│   └── dashboard/          # App principal (porta 5175 em dev)
└── packages/
    └── shared/             # Código compartilhado (Supabase, autenticação, tipos)
```

## Tabelas necessárias no Supabase

### `usuarios`
| Campo   | Tipo    | Descrição                          |
|---------|---------|------------------------------------|
| id      | uuid    | Chave primária (=auth.users.id)    |
| codigo  | text    | Código de login do usuário         |
| nome    | text    | Nome completo                      |
| funcao  | text    | `'admin'` ou `'user'`              |
| ativo   | boolean | Se o usuário está ativo            |

### `separadores`
| Campo | Tipo | Descrição          |
|-------|------|--------------------|
| id    | uuid | Chave primária     |
| user  | text | ID/código          |
| nome  | text | Nome completo      |
| setor | text | Setor (opcional)   |

### `lojas`
| Campo  | Tipo | Descrição      |
|--------|------|----------------|
| id     | uuid | Chave primária |
| numero | text | Número da loja |
| nome   | text | Nome da loja   |

### `ocorrencias`
| Campo      | Tipo    | Descrição                              |
|------------|---------|----------------------------------------|
| id         | uuid    | Chave primária                         |
| user       | text    | ID do separador                        |
| nome       | text    | Nome do separador                      |
| setor      | text    | Setor (opcional)                       |
| motivo     | text    | Avaria / Sobras / Faltas / Não definido|
| loja       | text    | Número da loja                         |
| nfe        | text    | NF-e (opcional)                        |
| chamado    | text    | Número do chamado (opcional)           |
| ean        | text    | EAN do produto (opcional)              |
| data       | date    | Data da ocorrência                     |
| volume     | integer | Volume (opcional)                      |
| valor      | numeric | Valor em reais (opcional)              |
| created_at | timestamp | Criação automática                   |

## Tecnologias

- [Vite](https://vitejs.dev/) — bundler
- [TypeScript](https://www.typescriptlang.org/)
- [Tailwind CSS v4](https://tailwindcss.com/)
- [Supabase](https://supabase.com/) — autenticação e banco de dados
- [Chart.js](https://www.chartjs.org/) — gráficos
- [xlsx](https://github.com/SheetJS/sheetjs) — exportação de planilhas
- [PptxGenJS](https://gitbrent.github.io/PptxGenJS/) — exportação de gráficos para PPTX
