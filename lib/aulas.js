import { readJson, writeJson, saveFile, deleteFile } from "./storage";

const AULAS_FILE = "aulas.json";

function novoId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

async function readAulas() {
  return readJson(AULAS_FILE);
}

async function writeAulas(aulas) {
  return writeJson(AULAS_FILE, aulas);
}

export async function listarAulas() {
  const aulas = await readAulas();
  // ordem de criação: primeira aula no topo, as seguintes embaixo
  return aulas.sort((a, b) => (a.criadoEm || 0) - (b.criadoEm || 0));
}

export async function listarAulasPorMateria(materiaId) {
  const aulas = await listarAulas();
  return aulas.filter((a) => a.materiaId === materiaId);
}

export async function buscarAula(id) {
  const aulas = await readAulas();
  return aulas.find((a) => a.id === id) || null;
}

async function bufferDoArquivo(file) {
  const bytes = await file.arrayBuffer();
  return Buffer.from(bytes);
}

function normalizarUrl(url) {
  if (!url) return "";
  return /^https?:\/\//i.test(url) ? url : "https://" + url;
}

// Os links vêm como um campo JSON "links" no FormData.
function parseLinks(formData) {
  const raw = formData.get("links");
  if (!raw) return [];
  let arr;
  try {
    arr = JSON.parse(raw.toString());
  } catch {
    return [];
  }
  if (!Array.isArray(arr)) return [];
  return arr
    .map((l) => {
      const url = normalizarUrl((l.url || "").toString().trim());
      const titulo = (l.titulo || "").toString().trim();
      return { url, titulo: titulo || url };
    })
    .filter((l) => l.url);
}

function normalizarQuestao(q) {
  const enunciado = (q.enunciado || "").toString().trim();
  if (!enunciado) return null;

  if (q.tipo === "codigo") {
    return {
      id: q.id || novoId(),
      tipo: "codigo",
      enunciado,
      codigoCorreto: (q.codigoCorreto || "").toString(),
    };
  }

  // tipo "marcar" (múltipla escolha, uma correta)
  const brutas = Array.isArray(q.alternativas) ? q.alternativas : [];
  const alternativas = [];
  let correta = 0;
  brutas.forEach((alt, i) => {
    const texto = (alt || "").toString().trim();
    if (texto) {
      if (i === q.correta) correta = alternativas.length;
      alternativas.push(texto);
    }
  });
  if (alternativas.length < 2) return null; // precisa de pelo menos 2 alternativas

  return { id: q.id || novoId(), tipo: "marcar", enunciado, alternativas, correta };
}

// As atividades vêm como um campo JSON "atividades" no FormData.
function parseAtividades(formData) {
  const raw = formData.get("atividades");
  if (!raw) return [];
  let arr;
  try {
    arr = JSON.parse(raw.toString());
  } catch {
    return [];
  }
  if (!Array.isArray(arr)) return [];

  return arr
    .map((a) => {
      const titulo = (a.titulo || "").toString().trim();
      const questoes = (Array.isArray(a.questoes) ? a.questoes : [])
        .map(normalizarQuestao)
        .filter(Boolean);
      return { id: a.id || novoId(), titulo, questoes };
    })
    .filter((a) => a.titulo && a.questoes.length > 0);
}

/**
 * Cria uma aula a partir de um FormData do painel admin.
 * Campos esperados: titulo, descricao, slide (File), atividades (File[]).
 */
export async function criarAula(formData) {
  const titulo = (formData.get("titulo") || "").toString().trim();
  const descricao = (formData.get("descricao") || "").toString().trim();
  const materiaId = (formData.get("materiaId") || "").toString().trim();

  if (!titulo) {
    throw new Error("O título é obrigatório.");
  }
  if (!materiaId) {
    throw new Error("A matéria é obrigatória.");
  }

  let slide = null;
  const slideFile = formData.get("slide");
  if (slideFile && typeof slideFile === "object" && slideFile.size > 0) {
    const url = await saveFile(
      slideFile.name,
      await bufferDoArquivo(slideFile),
      slideFile.type || "application/pdf"
    );
    slide = { url, nome: slideFile.name };
  }

  const aula = {
    id: novoId(),
    materiaId,
    titulo,
    descricao,
    slide,
    atividades: parseAtividades(formData),
    links: parseLinks(formData),
    criadoEm: Date.now(),
  };

  const aulas = await readAulas();
  aulas.push(aula);
  await writeAulas(aulas);
  return aula;
}

/**
 * Atualiza uma aula existente a partir de um FormData.
 * Campos: titulo, descricao, slide (File novo opcional), removerSlide ("1"),
 * atividades (JSON), links (JSON).
 */
export async function atualizarAula(id, formData) {
  const aulas = await readAulas();
  const idx = aulas.findIndex((a) => a.id === id);
  if (idx === -1) return null;

  const aula = aulas[idx];
  aula.atividades = aula.atividades || [];

  const titulo = (formData.get("titulo") ?? aula.titulo).toString().trim();
  if (!titulo) {
    throw new Error("O título é obrigatório.");
  }
  aula.titulo = titulo;
  aula.descricao = (formData.get("descricao") ?? aula.descricao ?? "").toString().trim();

  // Atualizar os links (o formulário sempre envia o campo "links")
  if (formData.get("links") !== null) {
    aula.links = parseLinks(formData);
  }

  // Atualizar as atividades (o formulário sempre envia o campo "atividades")
  if (formData.get("atividades") !== null) {
    aula.atividades = parseAtividades(formData);
  }

  // Substituir o slide, se um novo arquivo foi enviado
  const slideFile = formData.get("slide");
  const temNovoSlide = slideFile && typeof slideFile === "object" && slideFile.size > 0;
  if (temNovoSlide) {
    if (aula.slide?.url) await deleteFile(aula.slide.url);
    const url = await saveFile(
      slideFile.name,
      await bufferDoArquivo(slideFile),
      slideFile.type || "application/pdf"
    );
    aula.slide = { url, nome: slideFile.name };
  } else if (formData.get("removerSlide") === "1") {
    if (aula.slide?.url) await deleteFile(aula.slide.url);
    aula.slide = null;
  }

  aulas[idx] = aula;
  await writeAulas(aulas);
  return aula;
}

export async function removerAula(id) {
  const aulas = await readAulas();
  const aula = aulas.find((a) => a.id === id);
  if (!aula) return false;

  if (aula.slide?.url) await deleteFile(aula.slide.url);

  await writeAulas(aulas.filter((a) => a.id !== id));
  return true;
}

/**
 * Remove todas as aulas de uma matéria (e seus arquivos). Usado ao excluir a matéria.
 */
export async function removerAulasDaMateria(materiaId) {
  const aulas = await readAulas();
  const aRemover = aulas.filter((a) => a.materiaId === materiaId);

  for (const aula of aRemover) {
    if (aula.slide?.url) await deleteFile(aula.slide.url);
  }

  await writeAulas(aulas.filter((a) => a.materiaId !== materiaId));
}
