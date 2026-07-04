import { createClient } from "@supabase/supabase-js";

// Cliente de SERVIDOR. Usa a chave secreta (service_role / sb_secret_...),
// então ignora o RLS — por isso só pode ser importado em código que roda no
// servidor (Server Components e rotas de API), nunca no navegador.
const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !key) {
  throw new Error(
    "Faltam SUPABASE_URL e/ou SUPABASE_SERVICE_ROLE_KEY no .env.local."
  );
}

export const supabase = createClient(url, key, {
  auth: { persistSession: false },
});
