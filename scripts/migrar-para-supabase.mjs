// Migra matérias, aulas, atividades e questões dos JSONs para o banco Supabase.
//
// De onde lê os dados:
//   - Se houver BLOB_READ_WRITE_TOKEN, lê a versão de PRODUÇÃO (Vercel Blob).
//   - Caso contrário, lê os arquivos locais em data/.
//
// Como rodar (na pasta do projeto):
//   node --env-file=.env.migracao scripts/migrar-para-supabase.mjs
//
// Pré-requisitos no .env.migracao:
//   SUPABASE_URL=...                 (Settings > Data API > Project URL)
//   SUPABASE_SERVICE_ROLE_KEY=...    (Settings > API Keys > service_role — SECRETA!)
//   BLOB_READ_WRITE_TOKEN=...        (opcional, para ler dados de produção)
//
// É seguro rodar de novo: limpa as tabelas de conteúdo antes de inserir.

import { promises as fs } from "fs";
import path from "path";
import { createClient } from "@supabase/supabase-js";

const DATA_DIR = path.join(process.cwd(), "data");

const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, BLOB_READ_WRITE_TOKEN } = process.env;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error(
    "❌ Faltam credenciais. Coloque no .env.migracao:\n" +
      "   SUPABASE_URL=...\n" +
      "   SUPABASE_SERVICE_ROLE_KEY=...   (chave service_role, secreta)\n"
  );
  process.exit(1);
}

// A chave service_role ignora o RLS — ideal para a migração inicial.
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});

// Lê um JSON do Blob (produção) ou do disco local (dev).
async function lerJson(nome) {
  if (BLOB_READ_WRITE_TOKEN) {
    const { list } = await import("@vercel/blob");
    const { blobs } = await list({ prefix: nome, token: BLOB_READ_WRITE_TOKEN });
    const found = blobs.find((b) => b.pathname === nome);
    if (found) {
      const res = await fetch(`${found.url}?t=${Date.now()}`, { cache: "no-store" });
      if (res.ok) return res.json();
    }
    console.warn(`  (aviso) ${nome} não encontrado no Blob; tentando arquivo local.`);
  }
  try {
    return JSON.parse(await fs.readFile(path.join(DATA_DIR, nome), "utf8"));
  } catch {
    return [];
  }
}

function isoDe(criadoEm) {
  const ms = Number(criadoEm);
  return Number.isFinite(ms) ? new Date(ms).toISOString() : new Date().toISOString();
}

// Aborta o script se o Supabase devolver erro.
function checar(rotulo, erro) {
  if (erro) {
    console.error(`❌ Erro em ${rotulo}:`, erro.message || erro);
    process.exit(1);
  }
}

async function main() {
  const fonte = BLOB_READ_WRITE_TOKEN ? "Vercel Blob (produção)" : "arquivos locais";
  console.log(`📥 Lendo dados de: ${fonte}`);

  const materias = await lerJson("materias.json");
  const aulas = await lerJson("aulas.json");
  console.log(`   ${materias.length} matéria(s), ${aulas.length} aula(s).`);

  // 1) Limpa as tabelas de conteúdo (ordem inversa das dependências).
  //    As tabelas filhas caem em cascata, mas limpamos explicitamente por clareza.
  console.log("🧹 Limpando tabelas de conteúdo...");
  for (const tabela of ["questoes", "atividades", "links", "aulas", "materias"]) {
    // id nunca é nulo (é chave primária), então isto apaga todas as linhas
    // e funciona tanto para id texto quanto numérico (bigint).
    const { error } = await supabase.from(tabela).delete().not("id", "is", null);
    checar(`limpar ${tabela}`, error);
  }

  // 2) Matérias
  const materiasRows = materias.map((m) => ({
    id: m.id,
    nome: m.nome,
    descricao: m.descricao || "",
    created_at: isoDe(m.criadoEm),
  }));
  if (materiasRows.length) {
    const { error } = await supabase.from("materias").insert(materiasRows);
    checar("inserir materias", error);
  }
  console.log(`✅ ${materiasRows.length} matéria(s) inserida(s).`);

  // 3) Aulas (+ links, atividades, questões)
  const aulasRows = [];
  const linksRows = [];
  const atividadesRows = [];
  const questoesRows = [];

  for (const a of aulas) {
    aulasRows.push({
      id: a.id,
      materia_id: a.materiaId,
      titulo: a.titulo,
      descricao: a.descricao || "",
      slide_url: a.slide?.url || null,
      slide_nome: a.slide?.nome || null,
      created_at: isoDe(a.criadoEm),
    });

    (a.links || []).forEach((l, i) => {
      if (!l?.url) return;
      linksRows.push({ aula_id: a.id, url: l.url, titulo: l.titulo || "", ordem: i });
    });

    (a.atividades || []).forEach((at, i) => {
      atividadesRows.push({ id: at.id, aula_id: a.id, titulo: at.titulo || "", ordem: i });

      (at.questoes || []).forEach((q, j) => {
        questoesRows.push({
          id: q.id,
          atividade_id: at.id,
          tipo: q.tipo,
          enunciado: q.enunciado || "",
          alternativas: q.tipo === "marcar" ? q.alternativas || [] : [],
          correta: q.tipo === "marcar" ? q.correta ?? null : null,
          codigo_correto: q.tipo === "codigo" ? q.codigoCorreto || "" : null,
          ordem: j,
        });
      });
    });
  }

  if (aulasRows.length) checar("inserir aulas", (await supabase.from("aulas").insert(aulasRows)).error);
  console.log(`✅ ${aulasRows.length} aula(s) inserida(s).`);

  if (linksRows.length) checar("inserir links", (await supabase.from("links").insert(linksRows)).error);
  console.log(`✅ ${linksRows.length} link(s) inserido(s).`);

  if (atividadesRows.length)
    checar("inserir atividades", (await supabase.from("atividades").insert(atividadesRows)).error);
  console.log(`✅ ${atividadesRows.length} atividade(s) inserida(s).`);

  if (questoesRows.length)
    checar("inserir questoes", (await supabase.from("questoes").insert(questoesRows)).error);
  console.log(`✅ ${questoesRows.length} questão(ões) inserida(s).`);

  console.log("\n🎉 Migração concluída! Confira as tabelas no Editor do Supabase.");
}

main().catch((err) => {
  console.error("Erro inesperado na migração:", err);
  process.exit(1);
});
