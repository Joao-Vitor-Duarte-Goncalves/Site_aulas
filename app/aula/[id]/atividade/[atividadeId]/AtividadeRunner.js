"use client";

import { useState } from "react";

export default function AtividadeRunner({ atividade }) {
  const questoes = atividade.questoes || [];
  const [respostas, setRespostas] = useState({});
  const [corrigido, setCorrigido] = useState(false);

  const marcar = questoes.filter((q) => q.tipo === "marcar");
  const acertos = marcar.filter((q) => respostas[q.id] === q.correta).length;

  function setResposta(id, valor) {
    setRespostas((r) => ({ ...r, [id]: valor }));
  }

  function corrigir() {
    setCorrigido(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function refazer() {
    setRespostas({});
    setCorrigido(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (questoes.length === 0) {
    return <p className="muted">Esta atividade ainda não tem questões.</p>;
  }

  return (
    <>
      {corrigido && marcar.length > 0 && (
        <div className="alert alert-ok">
          Você acertou <strong>{acertos}</strong> de <strong>{marcar.length}</strong>{" "}
          {marcar.length === 1 ? "questão de marcar" : "questões de marcar"}.
          {questoes.some((q) => q.tipo === "codigo") &&
            " As questões de código têm o gabarito logo abaixo para você comparar."}
        </div>
      )}

      {questoes.map((q, i) => (
        <div className="card" key={q.id}>
          <div className="questao-enunciado">
            <strong>Questão {i + 1}.</strong> {q.enunciado}
          </div>

          {q.tipo === "marcar" ? (
            <div className="alternativas-aluno">
              {q.alternativas.map((alt, ai) => {
                const escolhida = respostas[q.id] === ai;
                let estado = "";
                if (corrigido) {
                  if (ai === q.correta) estado = "certa";
                  else if (escolhida) estado = "errada";
                }
                return (
                  <label key={ai} className={`alt-opcao ${estado}`}>
                    <input
                      type="radio"
                      name={q.id}
                      checked={escolhida}
                      disabled={corrigido}
                      onChange={() => setResposta(q.id, ai)}
                    />
                    <span>{alt}</span>
                    {corrigido && ai === q.correta && <span className="marca">✓</span>}
                    {corrigido && estado === "errada" && <span className="marca">✗</span>}
                  </label>
                );
              })}
            </div>
          ) : (
            <>
              <textarea
                className="code-input"
                placeholder="Escreva seu código aqui…"
                value={respostas[q.id] || ""}
                disabled={corrigido}
                onChange={(e) => setResposta(q.id, e.target.value)}
              />
              {corrigido && (
                <div className="gabarito">
                  <p className="muted" style={{ margin: "12px 0 6px", fontSize: 13 }}>
                    Código correto (compare com o seu):
                  </p>
                  <pre className="code-gabarito">{q.codigoCorreto}</pre>
                </div>
              )}
            </>
          )}
        </div>
      ))}

      <div className="btn-row">
        {!corrigido ? (
          <button className="btn btn-primary" onClick={corrigir}>
            Corrigir
          </button>
        ) : (
          <button className="btn" onClick={refazer}>
            Refazer
          </button>
        )}
      </div>
    </>
  );
}
