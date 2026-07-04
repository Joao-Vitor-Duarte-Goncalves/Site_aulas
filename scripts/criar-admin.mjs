// Cria (ou promove) uma conta de ADMIN no Supabase.
//
// Como rodar (na pasta do projeto):
//   node --env-file=.env.migracao scripts/criar-admin.mjs "email@exemplo.com" "suaSenha" "Seu Nome"
//
// Usa a chave service_role (do .env.migracao). A conta já vem com email
// confirmado, então você pode entrar direto pelo /login.

import { createClient } from "@supabase/supabase-js";

const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
const [, , email, senha, nome] = process.argv;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error("❌ Faltam SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY no .env.migracao.");
  process.exit(1);
}
if (!email || !senha) {
  console.error('❌ Uso: node --env-file=.env.migracao scripts/criar-admin.mjs "email" "senha" "Nome"');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});

async function acharUsuarioPorEmail(alvo) {
  // Procura nas primeiras páginas de usuários.
  for (let page = 1; page <= 10; page++) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw new Error(error.message);
    const achado = data.users.find((u) => u.email?.toLowerCase() === alvo.toLowerCase());
    if (achado) return achado;
    if (data.users.length < 200) break;
  }
  return null;
}

async function main() {
  let userId;

  const { data: criado, error: erroCriar } = await supabase.auth.admin.createUser({
    email,
    password: senha,
    email_confirm: true,
    user_metadata: { nome: nome || email },
  });

  if (erroCriar) {
    // Se já existe, apenas localizamos o id para promover a admin.
    const existente = await acharUsuarioPorEmail(email);
    if (!existente) throw new Error(erroCriar.message);
    userId = existente.id;
    console.log("ℹ️  Usuário já existia; vou apenas promovê-lo a admin.");
  } else {
    userId = criado.user.id;
    console.log("✅ Conta criada.");
  }

  // O gatilho handle_new_user cria o perfil como 'aluno'; aqui promovemos a admin.
  const { error: erroPerfil } = await supabase
    .from("perfis")
    .upsert({ id: userId, nome: nome || email, papel: "admin" }, { onConflict: "id" });
  if (erroPerfil) throw new Error(erroPerfil.message);

  console.log(`🎉 Pronto! ${email} agora é ADMIN. Entre pelo /login.`);
}

main().catch((err) => {
  console.error("Erro:", err.message || err);
  process.exit(1);
});
