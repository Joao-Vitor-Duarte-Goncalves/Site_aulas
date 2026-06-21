import { NextResponse } from "next/server";
import { atualizarMateria, removerMateria } from "@/lib/materias";
import { estaAutenticado } from "@/lib/auth";

export async function PATCH(request, { params }) {
  if (!(await estaAutenticado())) {
    return NextResponse.json({ erro: "Não autorizado." }, { status: 401 });
  }

  const { id } = await params;
  try {
    const body = await request.json();
    const materia = await atualizarMateria(id, body);
    if (!materia) {
      return NextResponse.json({ erro: "Matéria não encontrada." }, { status: 404 });
    }
    return NextResponse.json(materia);
  } catch (err) {
    return NextResponse.json(
      { erro: err.message || "Erro ao atualizar a matéria." },
      { status: 400 }
    );
  }
}

export async function DELETE(request, { params }) {
  if (!(await estaAutenticado())) {
    return NextResponse.json({ erro: "Não autorizado." }, { status: 401 });
  }

  const { id } = await params;
  const ok = await removerMateria(id);
  if (!ok) {
    return NextResponse.json({ erro: "Matéria não encontrada." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
