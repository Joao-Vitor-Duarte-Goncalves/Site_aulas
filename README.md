# Aulas de Programação

Site simples para publicar **slides (PDF)** e **atividades** das aulas. O aluno acessa
um link público, vê os slides no navegador e baixa os materiais. Você (professor)
gerencia tudo por um painel com senha, sem mexer em código.

## Como rodar no seu PC

```bash
npm install      # só na primeira vez
npm run dev      # inicia o site em http://localhost:3000
```

- **Site do aluno:** http://localhost:3000
- **Painel do professor:** http://localhost:3000/admin

## Senha do painel

A senha fica no arquivo `.env.local`, na variável `ADMIN_PASSWORD`.
**Troque** o valor padrão por uma senha sua e reinicie o `npm run dev`.

```
ADMIN_PASSWORD=sua-senha-aqui
SESSION_SECRET=qualquer-texto-aleatorio
```

## Como adicionar uma aula

1. Acesse `/admin` e digite a senha.
2. Preencha **título** e (opcional) **descrição**.
3. Escolha o **PDF do slide** e, se quiser, um ou mais arquivos de **atividade**.
4. Clique em **Publicar aula**. Pronto — já aparece pro aluno.

Para remover, use o botão **Remover** na lista de aulas publicadas.

## Onde os arquivos ficam

- **No seu PC (desenvolvimento):** os PDFs vão para a pasta `public/uploads/` e a
  lista de aulas para `data/aulas.json`. Essas pastas **não** são versionadas.
- **Na Vercel (produção):** o site usa **Vercel Blob** automaticamente, bastando
  definir a variável `BLOB_READ_WRITE_TOKEN` (veja abaixo).

## Publicar na Vercel (quando você quiser)

1. Suba este projeto para um repositório no GitHub.
2. Em vercel.com, importe o repositório.
3. Em **Storage**, crie um **Blob Store** (plano gratuito) e conecte ao projeto —
   isso cria a variável `BLOB_READ_WRITE_TOKEN` sozinha.
4. Em **Settings → Environment Variables**, adicione também:
   - `ADMIN_PASSWORD` — sua senha do painel
   - `SESSION_SECRET` — um texto aleatório qualquer
5. Faça o deploy. O site fica disponível num link `*.vercel.app`.

O código detecta o Blob sozinho: com `BLOB_READ_WRITE_TOKEN` definido ele usa o Blob;
sem ele, usa as pastas locais. Nada muda no seu fluxo de uso.
