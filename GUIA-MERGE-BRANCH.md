# Guia: Como juntar (merge) uma branch na `main`

Passo a passo para incorporar o trabalho de uma branch na `main` sempre que precisar.

---

## Resumo rápido (o passo a passo)

```bash
# 1. Vá para a main
git checkout main

# 2. Atualize a main local com o remoto
git pull origin main

# 3. Baixe as informações mais recentes das branches
git fetch origin

# 4. Junte a branch na main (troque o NOME_DA_BRANCH)
git merge origin/NOME_DA_BRANCH

# 5. Envie o resultado para o GitHub
git push origin main
```

> Antes de tudo, **teste e aprove** a branch. O merge é o passo que traz o código pra valer na `main`.

---

## Explicação de cada passo

| Passo | Comando | O que faz |
|-------|---------|-----------|
| 1 | `git checkout main` | Muda para a branch `main`, onde o código vai ser juntado. |
| 2 | `git pull origin main` | Atualiza sua `main` local com o que está no GitHub, pra você não juntar em cima de algo velho. |
| 3 | `git fetch origin` | Baixa as informações mais recentes de todas as branches remotas (sem alterar seus arquivos). |
| 4 | `git merge origin/NOME_DA_BRANCH` | Incorpora o trabalho da branch na `main`. É aqui que a junção acontece. |
| 5 | `git push origin main` | Publica a `main` já com as mudanças no GitHub. |

---

## Como descobrir o nome da branch

Se não lembrar o nome exato da branch, liste todas:

```bash
git branch -a
```

As branches do GitHub aparecem começando com `remotes/origin/`. Exemplo:

```
  remotes/origin/feat/extensao-rodar-codigo
```

Nesse caso o comando de merge seria:

```bash
git merge origin/feat/extensao-rodar-codigo
```

---

## Se der conflito

Às vezes o git não consegue juntar sozinho porque o mesmo trecho de código foi mexido nos dois lados. Quando isso acontece:

1. O git avisa quais arquivos estão em conflito.
2. Abra cada arquivo e procure as marcações:

   ```
   <<<<<<< HEAD
   (código que está na main)
   =======
   (código que veio da branch)
   >>>>>>> origin/NOME_DA_BRANCH
   ```

3. Edite o arquivo deixando só o código correto e **apague as marcações** (`<<<<<<<`, `=======`, `>>>>>>>`).
4. Marque os arquivos como resolvidos e finalize:

   ```bash
   git add .
   git commit
   git push origin main
   ```

---

## Depois de juntar: apagar a branch (opcional)

Se a branch já cumpriu o papel e não vai mais ser usada, dá pra apagá-la do GitHub:

```bash
git push origin --delete NOME_DA_BRANCH
```

---

## Dicas

- **Sempre teste a branch antes de juntar.** O merge traz o código pra `main`, que geralmente é a versão "oficial".
- **Autoria dos commits é preservada:** quem escreveu o código continua aparecendo como autor, mesmo depois do merge.
- **Colaborador ≠ contribuidor:** juntar o código de alguém não dá acesso de push pra essa pessoa. Acesso é liberado em *Settings → Collaborators* no GitHub.
- Se aparecer `Already up to date`, significa que a branch já estava toda dentro da `main` — não havia nada novo pra juntar.
