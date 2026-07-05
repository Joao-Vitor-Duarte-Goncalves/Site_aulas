-- ============================================================
--  site_aulas — Schema inicial do banco (Supabase / Postgres)
--  Rode este arquivo inteiro no SQL Editor do Supabase.
--  É seguro rodar de novo: usa "if not exists" / "drop ... if exists".
-- ============================================================

-- ----------------------------------------------------------
-- 1. TABELAS DE CONTEÚDO
-- ----------------------------------------------------------

-- Matérias (disciplinas)
create table if not exists public.materias (
  id          text primary key,
  nome        text not null,
  descricao   text not null default '',
  created_at  timestamptz not null default now()
);

-- Aulas
create table if not exists public.aulas (
  id          text primary key,
  materia_id  text not null references public.materias(id) on delete cascade,
  titulo      text not null,
  descricao   text not null default '',
  slide_url   text,
  slide_nome  text,
  created_at  timestamptz not null default now()
);

-- Links extras de uma aula (Kahoot, diagramas, etc.)
create table if not exists public.links (
  id          bigint generated always as identity primary key,
  aula_id     text not null references public.aulas(id) on delete cascade,
  url         text not null,
  titulo      text not null default '',
  ordem       int  not null default 0
);

-- Atividades de uma aula
create table if not exists public.atividades (
  id          text primary key,
  aula_id     text not null references public.aulas(id) on delete cascade,
  titulo      text not null,
  ordem       int  not null default 0,
  created_at  timestamptz not null default now()
);

-- Questões de uma atividade
create table if not exists public.questoes (
  id              text primary key,
  atividade_id    text not null references public.atividades(id) on delete cascade,
  tipo            text not null check (tipo in ('marcar', 'codigo')),
  enunciado       text not null,
  alternativas    jsonb not null default '[]'::jsonb,  -- só para tipo 'marcar'
  correta         int,                                  -- índice da alternativa correta
  codigo_correto  text,                                 -- só para tipo 'codigo'
  saida_esperada  text,                                 -- só para tipo 'codigo' (opcional; confere o output)
  ordem           int not null default 0
);

-- Se o banco já existia antes desta coluna ser criada, rode esta linha:
alter table public.questoes add column if not exists saida_esperada text;

-- ----------------------------------------------------------
-- 2. USUÁRIOS E PROGRESSO
-- ----------------------------------------------------------

-- Perfil do usuário (estende a tabela auth.users do Supabase)
create table if not exists public.perfis (
  id          uuid primary key references auth.users(id) on delete cascade,
  nome        text,
  papel       text not null default 'aluno' check (papel in ('admin', 'aluno')),
  created_at  timestamptz not null default now()
);

-- Respostas dos alunos às questões (progresso)
create table if not exists public.respostas (
  id             bigint generated always as identity primary key,
  aluno_id       uuid not null references auth.users(id) on delete cascade,
  questao_id     text not null references public.questoes(id) on delete cascade,
  resposta       jsonb,           -- índice marcado ou código enviado
  acertou        boolean,
  respondido_em  timestamptz not null default now(),
  unique (aluno_id, questao_id)   -- uma resposta por aluno por questão
);

-- ----------------------------------------------------------
-- 3. ÍNDICES (para buscas por relação ficarem rápidas)
-- ----------------------------------------------------------
create index if not exists idx_aulas_materia      on public.aulas(materia_id);
create index if not exists idx_links_aula          on public.links(aula_id);
create index if not exists idx_atividades_aula     on public.atividades(aula_id);
create index if not exists idx_questoes_atividade  on public.questoes(atividade_id);
create index if not exists idx_respostas_aluno     on public.respostas(aluno_id);

-- ----------------------------------------------------------
-- 4. CRIAÇÃO AUTOMÁTICA DE PERFIL AO CADASTRAR
--    Sempre que um usuário se cadastra (auth.users), criamos
--    um registro em perfis com papel 'aluno' por padrão.
-- ----------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.perfis (id, nome)
  values (new.id, coalesce(new.raw_user_meta_data->>'nome', new.email));
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Função auxiliar: o usuário atual é admin?
create or replace function public.is_admin()
returns boolean
language sql
security definer set search_path = public
stable
as $$
  select exists (
    select 1 from public.perfis
    where id = auth.uid() and papel = 'admin'
  );
$$;

-- ----------------------------------------------------------
-- 5. SEGURANÇA (Row Level Security)
--    Liga o RLS e define quem pode ler/escrever cada tabela.
-- ----------------------------------------------------------
alter table public.materias   enable row level security;
alter table public.aulas      enable row level security;
alter table public.links      enable row level security;
alter table public.atividades enable row level security;
alter table public.questoes   enable row level security;
alter table public.perfis     enable row level security;
alter table public.respostas  enable row level security;

-- Conteúdo: qualquer pessoa (logada ou não) pode LER.
create policy "conteudo_leitura_publica" on public.materias   for select using (true);
create policy "conteudo_leitura_publica" on public.aulas      for select using (true);
create policy "conteudo_leitura_publica" on public.links      for select using (true);
create policy "conteudo_leitura_publica" on public.atividades for select using (true);
create policy "conteudo_leitura_publica" on public.questoes   for select using (true);

-- Conteúdo: só ADMIN pode criar/editar/apagar.
create policy "conteudo_escrita_admin" on public.materias   for all using (public.is_admin()) with check (public.is_admin());
create policy "conteudo_escrita_admin" on public.aulas      for all using (public.is_admin()) with check (public.is_admin());
create policy "conteudo_escrita_admin" on public.links      for all using (public.is_admin()) with check (public.is_admin());
create policy "conteudo_escrita_admin" on public.atividades for all using (public.is_admin()) with check (public.is_admin());
create policy "conteudo_escrita_admin" on public.questoes   for all using (public.is_admin()) with check (public.is_admin());

-- Perfis: cada um lê e edita só o próprio perfil.
create policy "perfil_proprio_leitura"  on public.perfis for select using (auth.uid() = id);
create policy "perfil_proprio_update"   on public.perfis for update using (auth.uid() = id);

-- Respostas: cada aluno só enxerga e mexe nas próprias respostas.
create policy "respostas_proprias" on public.respostas for all
  using (auth.uid() = aluno_id) with check (auth.uid() = aluno_id);
