import { NextResponse } from "next/server";
import { getUsuario } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const usuario = await getUsuario();
  return NextResponse.json({ usuario });
}
