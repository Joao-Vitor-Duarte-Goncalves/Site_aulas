import { supabase } from "./supabase";
import { saveFile, deleteFile } from "./storage";

function novoId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

// Quais colunas/relações buscar para remontar uma aula completa.
const SELECT_AULA = "*, links(*), atividades(*, questoes(*))";

// ----------------------------------------------------------
// Conversão banco (snake_case, relacional) -> app (camelCase, aninhado)
// ----------------------------------------------------------
function montarQuestao(q) {
  if (q.tipo === "codigo") {
    return {
      id: q.id,
      tipo: "codigo",
      enunciado: q.enunciado,
      codigoCorreto: q.codigo_correto || "",
      saidaEsperada: q.saida_esperada || "",
    };
  }
  return {
    id: q.id,
    tipo: "marcar",
    enunciado: q.enunciado,
    alternativas: q.alternativas || [],
    correta: q.correta ?? 0,
  };
}

function montarAula(row) {
  const links = (row.links || [])
    .slice()
    .sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0))
    .map((l) => ({ url: l.url, titulo: l.titulo }));

  const atividades = (row.atividades || [])
    .slice()
    .sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0))
    .map((at) => ({
      id: at.id,
      titulo: at.titulo,
      questoes: (at.questoes || [])
        .slice()
        .sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0))
        .map(montarQuestao),
    }));

  return {
    id: row.id,
    materiaId: row.materia_id,
    titulo: row.titulo,
    descricao: row.descricao || "",
    slide: row.slide_url ? { url: row.slide_url, nome: row.slide_nome } : null,
    atividades,
    links,
    criadoEm: row.created_at ? new Date(row.created_at).getTime() : 0,
  };
}

// ----------------------------------------------------------
// Leitura
// ----------------------------------------------------------
export async function listarAulas() {
  const { data, error } = await supabase
    .from("aulas")
    .select(SELECT_AULA)
    .order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  return (data || []).map(montarAula);
}

export async function listarAulasPorMateria(materiaId) {
  const { data, error } = await supabase
    .from("aulas")
    .select(SELECT_AULA)
    .eq("materia_id", materiaId)
    .order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  return (data || []).map(montarAula);
}

export async function buscarAula(id) {
  const { data, error } = await supabase
    .from("aulas")
    .select(SELECT_AULA)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ? montarAula(data) : null;
}

// ----------------------------------------------------------
// Parsing do FormData (idêntico ao anterior)
// ----------------------------------------------------------
async function bufferDoArquivo(file) {
  const bytes = await file.arrayBuffer();
  return Buffer.from(bytes);
}

function normalizarUrl(url) {
  if (!url) return "";
  return /^https?:\/\//i.test(url) ? url : "https://" + url;
}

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
      saidaEsperada: (q.saidaEsperada || "").toString(),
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

// ----------------------------------------------------------
// Gravação das relações filhas (links, atividades, questões)
// ----------------------------------------------------------
async function inserirLinks(aulaId, links) {
  if (!links.length) return;
  const rows = links.map((l, i) => ({
    aula_id: aulaId,
    url: l.url,
    titulo: l.titulo || "",
    ordem: i,
  }));
  const { error } = await supabase.from("links").insert(rows);
  if (error) throw new Error(error.message);
}

async function inserirAtividades(aulaId, atividades) {
  if (!atividades.length) return;

  const atividadeRows = atividades.map((at, i) => ({
    id: at.id,
    aula_id: aulaId,
    titulo: at.titulo,
    ordem: i,
  }));
  const { error: errAt } = await supabase.from("atividades").insert(atividadeRows);
  if (errAt) throw new Error(errAt.message);

  const questaoRows = [];
  atividades.forEach((at) => {
    at.questoes.forEach((q, j) => {
      questaoRows.push({
        id: q.id,
        atividade_id: at.id,
        tipo: q.tipo,
        enunciado: q.enunciado,
        alternativas: q.tipo === "marcar" ? q.alternativas : [],
        correta: q.tipo === "marcar" ? q.correta : null,
        codigo_correto: q.tipo === "codigo" ? q.codigoCorreto : null,
        saida_esperada: q.tipo === "codigo" ? q.saidaEsperada || null : null,
        ordem: j,
      });
    });
  });
  if (questaoRows.length) {
    const { error: errQ } = await supabase.from("questoes").insert(questaoRows);
    if (errQ) throw new Error(errQ.message);
  }
}

// Apaga os filhos de uma aula (atividades caem em cascata nas questões).
async function limparFilhos(aulaId) {
  const { error: e1 } = await supabase.from("links").delete().eq("aula_id", aulaId);
  if (e1) throw new Error(e1.message);
  const { error: e2 } = await supabase.from("atividades").delete().eq("aula_id", aulaId);
  if (e2) throw new Error(e2.message);
}

// ----------------------------------------------------------
// Criação / atualização / remoção
// ----------------------------------------------------------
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

  const id = novoId();
  const { error } = await supabase.from("aulas").insert({
    id,
    materia_id: materiaId,
    titulo,
    descricao,
    slide_url: slide?.url || null,
    slide_nome: slide?.nome || null,
  });
  if (error) throw new Error(error.message);

  await inserirLinks(id, parseLinks(formData));
  await inserirAtividades(id, parseAtividades(formData));

  return buscarAula(id);
}

export async function atualizarAula(id, formData) {
  const aula = await buscarAula(id);
  if (!aula) return null;

  const titulo = (formData.get("titulo") ?? aula.titulo).toString().trim();
  if (!titulo) {
    throw new Error("O título é obrigatório.");
  }

  const update = {
    titulo,
    descricao: (formData.get("descricao") ?? aula.descricao ?? "").toString().trim(),
  };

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
    update.slide_url = url;
    update.slide_nome = slideFile.name;
  } else if (formData.get("removerSlide") === "1") {
    if (aula.slide?.url) await deleteFile(aula.slide.url);
    update.slide_url = null;
    update.slide_nome = null;
  }

  const { error } = await supabase.from("aulas").update(update).eq("id", id);
  if (error) throw new Error(error.message);

  // Os formulários sempre enviam "links" e "atividades": substituímos por inteiro.
  if (formData.get("links") !== null || formData.get("atividades") !== null) {
    await limparFilhos(id);
    await inserirLinks(id, parseLinks(formData));
    await inserirAtividades(id, parseAtividades(formData));
  }

  return buscarAula(id);
}

export async function removerAula(id) {
  const aula = await buscarAula(id);
  if (!aula) return false;

  if (aula.slide?.url) await deleteFile(aula.slide.url);

  // Filhas (links, atividades, questões) caem em cascata pelo banco.
  const { error } = await supabase.from("aulas").delete().eq("id", id);
  if (error) throw new Error(error.message);
  return true;
}

export async function removerAulasDaMateria(materiaId) {
  const aulas = await listarAulasPorMateria(materiaId);

  for (const aula of aulas) {
    if (aula.slide?.url) await deleteFile(aula.slide.url);
  }

  const { error } = await supabase.from("aulas").delete().eq("materia_id", materiaId);
  if (error) throw new Error(error.message);
}
