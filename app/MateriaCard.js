"use client";

import { useState } from "react";
import Link from "next/link";

export default function MateriaCard({ materia, aulas }) {
  const [aberto, setAberto] = useState(false);

  return (
    <div className="card">
      <button
        className="materia-header"
        onClick={() => setAberto((v) => !v)}
        aria-expanded={aberto}
      >
        <span>
          <span className="materia-nome">{materia.nome}</span>
          {materia.descricao && <span className="materia-desc">{materia.descricao}</span>}
        </span>
        <span className="materia-toggle">
          {aulas.length} {aulas.length === 1 ? "aula" : "aulas"}
          <span className={`caret ${aberto ? "aberto" : ""}`}>▾</span>
        </span>
      </button>

      {aberto &&
        (aulas.length === 0 ? (
          <p className="muted" style={{ marginTop: 12 }}>
            Nenhuma aula nesta matéria ainda.
          </p>
        ) : (
          <ul className="list-aulas">
            {aulas.map((aula) => (
              <li key={aula.id}>
                <Link href={`/aula/${aula.id}`} className="aula-link">
                  <span className="aula-titulo">{aula.titulo}</span>
                  <span className="aula-tags">
                    {aula.slide && <span className="tag">📄 Slide</span>}
                    {aula.atividades?.length > 0 && (
                      <span className="tag">📝 {aula.atividades.length}</span>
                    )}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ))}
    </div>
  );
}
