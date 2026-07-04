import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { buscarAula } from "@/lib/aulas";
import { getUsuario } from "@/lib/auth";
import ThemeToggle from "../../ThemeToggle";

export const dynamic = "force-dynamic";

export default async function AulaPage({ params }) {
  const { id } = await params;

  if (!(await getUsuario())) {
    redirect(`/login?next=/aula/${id}`);
  }

  const aula = await buscarAula(id);

  if (!aula) {
    notFound();
  }

  return (
    <main className="container">
      <div className="topbar">
        <Link className="nav-link" href="/">
          Voltar para as aulas
        </Link>
        <ThemeToggle />
      </div>

      <h1>{aula.titulo}</h1>
      {aula.descricao && <p className="subtitle">{aula.descricao}</p>}

      {(aula.links?.length > 0 || aula.atividades?.length > 0) && (
        <div className="links-aula">
          {aula.atividades?.map((atv) => (
            <Link
              key={atv.id}
              className="btn btn-primary link-chip"
              href={`/aula/${aula.id}/atividade/${atv.id}`}
            >
              📝 {atv.titulo}
            </Link>
          ))}
          {aula.links?.map((link, i) => (
            <a
              key={i}
              className="btn link-chip"
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              🔗 {link.titulo}
            </a>
          ))}
        </div>
      )}

      {aula.slide ? (
        <>
          <div className="btn-row">
            <a
              className="btn btn-primary"
              href={aula.slide.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              Abrir slide em tela cheia
            </a>
            <a className="btn" href={aula.slide.url} download={aula.slide.nome}>
              Baixar slide
            </a>
          </div>
          <iframe
            className="pdf-frame"
            src={aula.slide.url}
            title={`Slide: ${aula.titulo}`}
          />
        </>
      ) : (
        <p className="muted">Esta aula ainda não tem slide.</p>
      )}
    </main>
  );
}
