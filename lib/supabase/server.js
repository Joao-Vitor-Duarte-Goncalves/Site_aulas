import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

// Cliente Supabase para uso no SERVIDOR (Server Components e rotas de API).
// Usa a chave pública (anon/publishable) e lê a sessão do usuário pelos cookies,
// respeitando o RLS. É o que sabe "quem está logado".
export async function createServerSupabase() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Chamado de dentro de um Server Component (não pode gravar cookie).
            // Tudo bem: o middleware faz o refresh da sessão.
          }
        },
      },
    }
  );
}
