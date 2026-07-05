# Aulas de Programação

Site para publicar **slides (PDF)**, **atividades** e agora um **editor de
código Python de verdade** (roda no navegador do aluno, sem precisar de
servidor de execução). O aluno acessa o site, faz login/cadastro, vê os
slides e responde as atividades. O professor gerencia tudo por um painel
protegido.

## Como rodar no seu PC

```bash
npm install      # só na primeira vez
npm run dev      # inicia o site em http://localhost:3000
```

- **Site do aluno:** http://localhost:3000
- **Painel do professor:** http://localhost:3000/admin

## Banco de dados e login (Supabase)

O conteúdo (matérias, aulas, atividades, questões) e as contas de usuário
ficam no Supabase (Postgres com autenticação e RLS).

1. Crie um projeto em [supabase.com](https://supabase.com) (plano gratuito).
2. Abra o **SQL Editor** do projeto e rode o arquivo `supabase/schema.sql`
   inteiro — ele cria as tabelas, os papéis (`admin`/`aluno`) e as políticas
   de segurança. É seguro rodar de novo se precisar.
3. Copie `.env.example` para `.env.local` e preencha com as chaves do seu
   projeto Supabase (em **Settings → Data API** e **Settings → API Keys**).

### Papéis: admin x aluno

- Qualquer pessoa pode se cadastrar em `/cadastro` — a conta nasce com o
  papel **aluno** automaticamente.
- Só uma conta com papel **admin** consegue entrar em `/admin`.
- Para criar (ou promover) o primeiro professor, rode:

  ```bash
  node --env-file=.env.migracao scripts/criar-admin.mjs "seu@email.com" "suaSenha" "Seu Nome"
  ```

  Crie um arquivo `.env.migracao` com `SUPABASE_URL` e
  `SUPABASE_SERVICE_ROLE_KEY` (a chave secreta, nunca a `anon`) antes de rodar.
  Você pode rodar esse script de novo para promover outros professores.

## Como adicionar uma aula

1. Entre em `/admin` com uma conta de professor (admin).
2. Preencha **título** e (opcional) **descrição**.
3. Escolha o **PDF do slide** e, se quiser, adicione **atividades** com
   questões de marcar ou de código.
4. Clique em **Publicar aula**. Pronto — já aparece pro aluno.

### Questões de código

O aluno escreve Python num editor real (o mesmo do VS Code) e pode clicar em
**Executar** para rodar de verdade e ver a saída — tudo no navegador dele,
via [Pyodide](https://pyodide.org) (Python compilado para WebAssembly). Isso
significa:

- Nenhum código do aluno chega ao seu servidor — zero risco de execução
  remota.
- Se você preencher **Saída esperada** ao criar a questão, o site confere
  automaticamente se a saída do aluno bateu; se deixar em branco, o aluno só
  roda e compara visualmente com o gabarito, como antes.
- O editor só é carregado quando o aluno clica para abrir uma questão de
  código — em atividades só de "marcar", esse código nem é baixado.

## Onde os arquivos (PDFs) ficam

- **No seu PC (desenvolvimento):** em `public/uploads/`, que não é versionado.
- **Na Vercel (produção):** via **Vercel Blob**, com a variável
  `BLOB_READ_WRITE_TOKEN`.

## Publicar na Vercel (quando você quiser)

1. Suba este projeto para um repositório no GitHub.
2. Em vercel.com, importe o repositório.
3. Em **Storage**, crie um **Blob Store** (plano gratuito) e conecte ao
   projeto — isso cria `BLOB_READ_WRITE_TOKEN` sozinha.
4. Em **Settings → Environment Variables**, adicione as mesmas 4 variáveis
   do Supabase que estão no `.env.local`.
5. Faça o deploy. O site fica disponível num link `*.vercel.app`.
