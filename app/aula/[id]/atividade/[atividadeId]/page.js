import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { buscarAula } from "@/lib/aulas";
import { getUsuario } from "@/lib/auth";
import ThemeToggle from "../../../../ThemeToggle";
import AtividadeRunner from "./AtividadeRunner";

export const dynamic = "force-dynamic";

export default async function AtividadePage({ params }) {
  const { id, atividadeId } = await params;

  if (!(await getUsuario())) {
    redirect(`/login?next=/aula/${id}/atividade/${atividadeId}`);
  }

  const aula = await buscarAula(id);
  if (!aula) notFound();

  const atividade = aula.atividades?.find((a) => a.id === atividadeId);
  if (!atividade) notFound();

  return (
    <main className="container">
      <div className="topbar">
        <Link className="nav-link" href={`/aula/${aula.id}`}>
          Voltar para a aula
        </Link>
        <ThemeToggle />
      </div>

      <h1>{atividade.titulo}</h1>
      <p className="subtitle">{aula.titulo}</p>

      <AtividadeRunner atividade={atividade} />
    </main>
  );
}
