import { createServerSupabase } from "./supabase/server";

// Retorna o usuário logado (com nome e papel) ou null, lendo a sessão do Supabase.
export async function getUsuario() {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: perfil } = await supabase
    .from("perfis")
    .select("nome, papel")
    .eq("id", user.id)
    .maybeSingle();

  return {
    id: user.id,
    email: user.email,
    nome: perfil?.nome || user.email,
    papel: perfil?.papel || "aluno",
  };
}

// True se o usuário logado for admin (professor). Usado para proteger o /admin
// e as rotas de escrita de aulas/matérias.
export async function ehAdmin() {
  const usuario = await getUsuario();
  return usuario?.papel === "admin";
}
