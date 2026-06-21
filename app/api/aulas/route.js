import { NextResponse } from "next/server";
import { listarAulas, listarAulasPorMateria, criarAula } from "@/lib/aulas";
import { estaAutenticado } from "@/lib/auth";

export async function GET(request) {
  const materiaId = request.nextUrl.searchParams.get("materiaId");
  const aulas = materiaId
    ? await listarAulasPorMateria(materiaId)
    : await listarAulas();
  return NextResponse.json(aulas);
}

export async function POST(request) {
  if (!(await estaAutenticado())) {
    return NextResponse.json({ erro: "Não autorizado." }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const aula = await criarAula(formData);
    return NextResponse.json(aula, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { erro: err.message || "Erro ao criar a aula." },
      { status: 400 }
    );
  }
}
