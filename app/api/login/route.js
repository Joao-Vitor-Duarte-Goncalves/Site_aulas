import { NextResponse } from "next/server";
import { senhaCorreta, criarSessao, encerrarSessao } from "@/lib/auth";

export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  if (!senhaCorreta(body.senha)) {
    return NextResponse.json({ erro: "Senha incorreta." }, { status: 401 });
  }
  await criarSessao();
  return NextResponse.json({ ok: true });
}

export async function DELETE() {
  await encerrarSessao();
  return NextResponse.json({ ok: true });
}
