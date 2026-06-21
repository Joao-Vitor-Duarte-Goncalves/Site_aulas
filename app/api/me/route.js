import { NextResponse } from "next/server";
import { estaAutenticado } from "@/lib/auth";

export async function GET() {
  return NextResponse.json({ autenticado: await estaAutenticado() });
}
