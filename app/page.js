import Link from "next/link";
import { listarAulas } from "@/lib/aulas";
import { listarMaterias } from "@/lib/materias";
import { getUsuario } from "@/lib/auth";
import ThemeToggle from "./ThemeToggle";
import MateriaCard from "./MateriaCard";
import AuthNav from "./AuthNav";

export const dynamic = "force-dynamic";

export default async function Home() {
  const usuario = await getUsuario();

  // Sem login: mostra só a tela de entrada, sem as aulas.
  if (!usuario) {
    return (
      <main className="container">
        <div className="topbar">
          <div className="brand">
            Aulas de <span>Programação</span>
          </div>
          <ThemeToggle />
        </div>

        <div className="empty" style={{ textAlign: "center", padding: "48px 16px" }}>
          <h1>Bem-vindo! 👋</h1>
          <p className="subtitle" style={{ marginBottom: 24 }}>
            Entre ou crie uma conta para acessar as aulas, slides e atividades.
          </p>
          <div className="btn-row" style={{ justifyContent: "center" }}>
            <Link className="btn btn-primary" href="/login">
              Entrar
            </Link>
            <Link className="btn" href="/cadastro">
              Criar conta
            </Link>
          </div>
        </div>
      </main>
    );
  }

  // Logado: mostra as matérias e aulas normalmente.
  const [materias, aulas] = await Promise.all([listarMaterias(), listarAulas()]);

  return (
    <main className="container">
      <div className="topbar">
        <div className="brand">
          Aulas de <span>Programação</span>
        </div>
        <div className="topbar-actions">
          <ThemeToggle />
          <AuthNav />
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
