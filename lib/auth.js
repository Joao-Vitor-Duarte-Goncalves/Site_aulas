import crypto from "crypto";
import { cookies } from "next/headers";

const COOKIE_NAME = "admin_session";

function senha() {
  return process.env.ADMIN_PASSWORD || "troque-esta-senha";
}

function segredo() {
  return process.env.SESSION_SECRET || "mude-este-segredo-aleatorio";
}

// Token de sessão derivado da senha + segredo. Não expõe a senha no cookie.
function tokenEsperado() {
  return crypto
    .createHash("sha256")
    .update(senha() + "::" + segredo())
    .digest("hex");
}

export function senhaCorreta(valor) {
  return typeof valor === "string" && valor.length > 0 && valor === senha();
}

export async function criarSessao() {
  const jar = await cookies();
  jar.set(COOKIE_NAME, tokenEsperado(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30, // 30 dias
  });
}

export async function encerrarSessao() {
  const jar = await cookies();
  jar.delete(COOKIE_NAME);
}

export async function estaAutenticado() {
  const jar = await cookies();
  const token = jar.get(COOKIE_NAME)?.value;
  return token === tokenEsperado();
}
