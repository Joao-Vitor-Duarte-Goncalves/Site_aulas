import { supabase } from "./supabase";
import { removerAulasDaMateria } from "./aulas";

function novoId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

// Converte uma linha do banco (snake_case) para o formato usado na aplicação.
function montarMateria(row) {
  return {
    id: row.id,
    nome: row.nome,
    descricao: row.descricao || "",
    criadoEm: row.created_at ? new Date(row.created_at).getTime() : 0,
  };
}

export async function listarMaterias() {
  const { data, error } = await supabase
    .from("materias")
    .select("*")
    .order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  return (data || []).map(montarMateria);
}

export async function buscarMateria(id) {
  const { data, error } = await supabase
    .from("materias")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ? montarMateria(data) : null;
}

export async function criarMateria({ nome, descricao }) {
  const limpoNome = (nome || "").toString().trim();
  if (!limpoNome) {
    throw new Error("O nome da matéria é obrigatório.");
  }

  const row = {
    id: novoId(),
    nome: limpoNome,
    descricao: (descricao || "").toString().trim(),
  };

  const { data, error } = await supabase
    .from("materias")
    .insert(row)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return montarMateria(data);
}

export async function atualizarMateria(id, { nome, descricao }) {
  const atual = await buscarMateria(id);
  if (!atual) return null;

  const limpoNome = (nome ?? atual.nome).toString().trim();
  if (!limpoNome) {
    throw new Error("O nome da matéria é obrigatório.");
  }

  const { data, error } = await supabase
    .from("materias")
    .update({
      nome: limpoNome,
      descricao: (descricao ?? atual.descricao ?? "").toString().trim(),
    })
    .eq("id", id)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return montarMateria(data);
}

export async function removerMateria(id) {
  const atual = await buscarMateria(id);
  if (!atual) return false;

  // Apaga primeiro as aulas da matéria (e seus arquivos no Blob). As linhas
  // filhas no banco cairiam em cascata, mas isto garante que os PDFs também
  // sejam removidos.
  await removerAulasDaMateria(id);

  const { error } = await supabase.from("materias").delete().eq("id", id);
  if (error) throw new Error(error.message);
  return true;
}
