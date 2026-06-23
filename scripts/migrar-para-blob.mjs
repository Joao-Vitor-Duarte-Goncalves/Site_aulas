// Migra as matérias, aulas e arquivos locais (data/ + public/uploads/) para o Vercel Blob.
//
// Como rodar (na pasta do projeto):
//   node --env-file=.env.migracao scripts/migrar-para-blob.mjs
//
// Pré-requisito: a variável BLOB_READ_WRITE_TOKEN precisa estar no .env.migracao
// (copie pela Vercel: Storage > site-aulas-blob > aba ".env.local").
// Mantemos o token FORA do .env.local de propósito, para o "npm run dev" usar
// as pastas locais e não gravar no Blob de produção.

import { promises as fs } from "fs";
import path from "path";
import { put } from "@vercel/blob";

const DATA_DIR = path.join(process.cwd(), "data");
const PUBLIC_DIR = path.join(process.cwd(), "public");

async function lerJsonLocal(nome) {
  try {
    return JSON.parse(await fs.readFile(path.join(DATA_DIR, nome), "utf8"));
  } catch {
    return [];
  }
}

async function subirArquivo(localUrl) {
  const rel = localUrl.replace(/^\//, ""); // ex: uploads/123-slide.pdf
  const buffer = await fs.readFile(path.join(PUBLIC_DIR, rel));
  const blob = await put(rel, buffer, { access: "public", addRandomSuffix: false });
  return blob.url;
}

async function main() {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    console.error(
      "❌ BLOB_READ_WRITE_TOKEN não encontrado.\n" +
        "   Copie o token na Vercel (Storage > site-aulas-blob > aba .env.local)\n" +
        "   cole no arquivo .env.migracao e rode:\n" +
        "   node --env-file=.env.migracao scripts/migrar-para-blob.mjs"
    );
    process.exit(1);
  }

  const materias = await lerJsonLocal("materias.json");
  const aulas = await lerJsonLocal("aulas.json");

  console.log(`Encontrado: ${materias.length} matéria(s), ${aulas.length} aula(s).`);

  for (const aula of aulas) {
    if (aula.slide?.url?.startsWith("/uploads/")) {
      aula.slide.url = await subirArquivo(aula.slide.url);
      console.log(`  slide enviado: ${aula.titulo}`);
    }
    for (const at of aula.atividades || []) {
      if (at.url?.startsWith("/uploads/")) {
        at.url = await subirArquivo(at.url);
        console.log(`  atividade enviada: ${at.nome}`);
      }
    }
  }

  await put("materias.json", JSON.stringify(materias, null, 2), {
    access: "public",
    contentType: "application/json",
    addRandomSuffix: false,
    allowOverwrite: true,
  });
  await put("aulas.json", JSON.stringify(aulas, null, 2), {
    access: "public",
    contentType: "application/json",
    addRandomSuffix: false,
    allowOverwrite: true,
  });

  console.log("✅ Migração concluída! Agora faça o Redeploy na Vercel.");
}

main().catch((err) => {
  console.error("Erro na migração:", err);
  process.exit(1);
});
