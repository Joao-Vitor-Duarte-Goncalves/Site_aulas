import { NextResponse } from "next/server";
import { listarMaterias, criarMateria } from "@/lib/materias";
import { ehAdmin } from "@/lib/auth";

export async function GET() {
  const materias = await listarMaterias();
  return NextResponse.json(materias);
}

export async function POST(request) {
  if (!(await ehAdmin())) {
    return NextResponse.json({ erro: "Não autorizado." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const materia = await criarMateria(body);
    return NextResponse.json(materia, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { erro: err.message || "Erro ao criar a matéria." },
      { status: 400 }
    );
  }
}
