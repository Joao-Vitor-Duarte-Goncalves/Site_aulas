import { NextResponse } from "next/server";
import { removerAula, atualizarAula } from "@/lib/aulas";
import { estaAutenticado } from "@/lib/auth";

export async function PATCH(request, { params }) {
  if (!(await estaAutenticado())) {
    return NextResponse.json({ erro: "Não autorizado." }, { status: 401 });
  }

  const { id } = await params;
  try {
    const formData = await request.formData();
    const aula = await atualizarAula(id, formData);
    if (!aula) {
      return NextResponse.json({ erro: "Aula não encontrada." }, { status: 404 });
    }
    return NextResponse.json(aula);
  } catch (err) {
    return NextResponse.json(
      { erro: err.message || "Erro ao atualizar a aula." },
      { status: 400 }
    );
  }
}

export async function DELETE(request, { params }) {
  if (!(await estaAutenticado())) {
    return NextResponse.json({ erro: "Não autorizado." }, { status: 401 });
  }

  const { id } = await params;
  const ok = await removerAula(id);
  if (!ok) {
    return NextResponse.json({ erro: "Aula não encontrada." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
