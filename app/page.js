import Link from "next/link";
import { listarAulas } from "@/lib/aulas";
import { listarMaterias } from "@/lib/materias";
import ThemeToggle from "./ThemeToggle";
import MateriaCard from "./MateriaCard";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [materias, aulas] = await Promise.all([listarMaterias(), listarAulas()]);

  return (
    <main className="container">
      <div className="topbar">
        <div className="brand">
          Aulas de <span>Programação</span>
        </div>
        <div className="topbar-actions">
          <ThemeToggle />
          <Link className="nav-link" href="/admin">
            Área do professor
          </Link>
        </div>
      </div>

      <h1>Matérias</h1>
      <p className="subtitle">
        Escolha uma matéria para ver os slides e atividades de cada aula.
      </p>

      {materias.length === 0 ? (
        <div className="empty">Nenhuma matéria publicada ainda. Volte em breve! 📚</div>
      ) : (
        materias.map((materia) => (
          <MateriaCard
            key={materia.id}
            materia={materia}
            aulas={aulas.filter((a) => a.materiaId === materia.id)}
          />
        ))
      )}
    </main>
  );
}
