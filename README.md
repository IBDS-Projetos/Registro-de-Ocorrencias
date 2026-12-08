# Sistema de Ocorrências

Painel de registro e controle de ocorrências (Avaria, Sobras, Faltas) por colaborador e loja, com autenticação por código, gestão de usuários, gráficos, múltiplos EANs e exportação XLSX/PPTX.

## Pré-requisitos

- [Node.js](https://nodejs.org/) v18 ou superior
- npm (incluído com Node.js)
- Projeto no [Supabase](https://supabase.com)

## Instalação

```bash
# 1. Instale as dependências
pnpm install

Caso ocorra o erro - [ERR_PNPM_IGNORED_BUILDS] Ignored build scripts: esbuild@0.27.7 - use o comando "pnpm approve-builds" para dar continuidade.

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

Execute o script completo no **SQL Editor** do Supabase:

```bash
sql_login_rls.sql
```

Este script cria:
- Tabela `usuarios` vinculada ao `auth.users` com trigger automático
- Tabelas `separadores`, `lojas`, `ocorrencias`
- Função `public.is_admin()` (security definer) para RLS
- Função `public.deletar_usuario()` para exclusão de usuários
- Políticas RLS em todas as tabelas
- Admin padrão: `admin@usuario.ocorrencias` / senha: `admin` (**troque essa senha no primeiro acesso**: é o primeiro chute de qualquer ataque)

## Segurança

Feito uma vez, nesta ordem:

1. **Rode `supabase/seguranca.sql`** no SQL Editor. Ele impede que um usuário comum se promova a admin ou se reative pela API, e mostra uma auditoria das regras (RLS) para revisar.
2. **Publique a função de cadastro**, que cria usuários pelo servidor e só aceita admin:
   ```bash
   npx supabase login
   npx supabase functions deploy criar-usuario --project-ref <id-do-projeto>
   ```
3. **Desligue o cadastro público** em Authentication → Sign In / Providers → *Allow new users to sign up*. Com ele ligado, qualquer pessoa com a URL do site cria uma conta e entra.
4. Em Authentication → Rate Limits, confira o limite de tentativas de login; em Attack Protection, ligue o CAPTCHA (Turnstile, da Cloudflare) e a senha mínima de 8 caracteres.

O site já traz: escape de todo texto vindo do banco, CSP e cabeçalhos de segurança (`public/_headers`, aplicados pelo Cloudflare Pages), espera crescente após 5 senhas erradas no login e senha mínima de 8 caracteres com letras e números.

## Estrutura do projeto

```
ocorrencias/
├── index.html              # Só o <head>; as telas são montadas pelo src/main.ts
├── public/                 # Ícones e site.webmanifest
├── src/
│   ├── main.ts             # Monta as telas e inicia o app
│   ├── roteador.ts         # Endereços (/login, /lancamento, /analise...) sem #
│   ├── styles.css          # CSS customizado + Tailwind
│   ├── lib/                # Supabase, estado, tipos, dados, motivos, planilhas, utilidades de tela
│   ├── layout/             # Casca do app, menu lateral, modais, menu da conta, tema
│   └── paginas/            # Uma pasta por página: <nome>.html + <nome>.ts
│       ├── login/          # /login
│       ├── lancamento/     # /lancamento (com o ranking)
│       ├── analise/        # /analise
│       ├── registros/      # /registros
│       ├── cadastros/      # /cadastros
│       └── ajustes/        # /ajustes
├── sql_login_rls.sql       # Script completo do banco + RLS
├── vite.config.ts
├── tsconfig.json
├── package.json
├── .env                    # Credenciais (não sobe ao GitHub)
└── .env.example            # Modelo
```

## Funcionalidades

### Autenticação
- Login por **código numérico** + senha (o domínio `@usuario.ocorrencias` é concatenado internamente)
- Sessão persistente via Supabase Auth
- Logout com limpeza completa do formulário

### Gestão de Usuários (admin)
- Cadastro de usuários no drawer **Configurações** (acima de "Cadastro de Equipe")
- Lista de usuários na sidebar com edição, ativação/desativação e exclusão permanente
- Senha com mínimo de 6 caracteres
- Ao cadastrar, a sessão do admin não é substituída pela do novo usuário

### Perfil do Usuário
- Modal acessível pelo ícone na topbar
- Alteração de nome e senha
- Operações separadas para tratar erros individualmente

### Lançamento de Ocorrências
- Avaria, Sobras, Faltas ou Não definido
- Autocomplete para colaborador e loja
- NFe, Chamado, EAN (simples ou múltiplos), Volume, Valor
- **Detecção de duplicidade**: Alerta ao registrar mesma NFe + motivo
- **Edição**: Botão de lápis em cada linha do histórico, com formulário pré-preenchido
- Exclusão por linha com modal de confirmação

### Múltiplos EANs
- Modal para adicionar vários EANs com volume e valor individual
- Cálculo automático de totais
- Cópia dos dados para a área de transferência

### Ranking e Desempenho
- Abas: Ocorrências, Valor, Chamados
- Ranking de colaboradores e lojas com filtro por período
- Gráficos de barras e pizza com toggle liga/desliga
- Números dentro das barras (branco, com contraste no modo noturno)
- Fullscreen e download PPTX para cada gráfico
- Alerta de período > 60 dias

### Fluxo de Registros
- Tabela completa de histórico com busca por usuário, motivo, loja, NFe ou chamado
- Exportação XLSX do ranking, histórico completo, colaboradores e lojas

### Importação de Preços
- Importar preços de EAN por arquivo XLSX
- Template para download
- Aplicar preços aos EANs no lançamento

### Interface
- Modo noturno com transição suave
- Sidebar retrátil com seções expansíveis (Colaboradores, Lojas, Usuários)
- Drawer de configurações para cadastros
- Toast com animação de entrada e saída
- Scrollbar personalizada com suporte a Firefox
- Status pills coloridos (Avaria, Sobras, Faltas, Não definido)
- PWA: Instalável como app no celular/desktop

### Exportações
- XLSX: Ranking por ocorrências, valor e chamados
- XLSX: Histórico completo de registros
- XLSX: Lista de colaboradores e lojas
- PPTX: Gráficos individuais

## GitHub

O `.env` está no `.gitignore` e nunca será enviado ao repositório.
Ao clonar em outra máquina, repita o passo de criação do `.env`.

Desenvolvido por Ivanilson
