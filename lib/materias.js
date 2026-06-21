import { readJson, writeJson } from "./storage";
import { removerAulasDaMateria } from "./aulas";

const MATERIAS_FILE = "materias.json";

function novoId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

export async function listarMaterias() {
  const materias = await readJson(MATERIAS_FILE);
  // ordem de criação: primeira matéria no topo, as seguintes embaixo
  return materias.sort((a, b) => (a.criadoEm || 0) - (b.criadoEm || 0));
}

export async function buscarMateria(id) {
  const materias = await readJson(MATERIAS_FILE);
  return materias.find((m) => m.id === id) || null;
}

export async function criarMateria({ nome, descricao }) {
  const limpoNome = (nome || "").toString().trim();
  if (!limpoNome) {
    throw new Error("O nome da matéria é obrigatório.");
  }

  const materia = {
    id: novoId(),
    nome: limpoNome,
    descricao: (descricao || "").toString().trim(),
    criadoEm: Date.now(),
  };

  const materias = await readJson(MATERIAS_FILE);
  materias.push(materia);
  await writeJson(MATERIAS_FILE, materias);
  return materia;
}

export async function atualizarMateria(id, { nome, descricao }) {
  const materias = await readJson(MATERIAS_FILE);
  const idx = materias.findIndex((m) => m.id === id);
  if (idx === -1) return null;

  const limpoNome = (nome ?? materias[idx].nome).toString().trim();
  if (!limpoNome) {
    throw new Error("O nome da matéria é obrigatório.");
  }
  materias[idx].nome = limpoNome;
  materias[idx].descricao = (descricao ?? materias[idx].descricao ?? "").toString().trim();

  await writeJson(MATERIAS_FILE, materias);
  return materias[idx];
}

export async function removerMateria(id) {
  const materias = await readJson(MATERIAS_FILE);
  if (!materias.some((m) => m.id === id)) return false;

  // remove também todas as aulas dessa matéria (e seus arquivos)
  await removerAulasDaMateria(id);
  await writeJson(MATERIAS_FILE, materias.filter((m) => m.id !== id));
  return true;
}
