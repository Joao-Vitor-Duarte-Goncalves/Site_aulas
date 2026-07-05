"use client";

import { useState } from "react";
import dynamic from "next/dynamic";

// Code-splitting: o Monaco Editor + Pyodide (~alguns MB) só entram no bundle
// quando esse chunk é de fato importado no navegador — nunca no HTML inicial
// nem em atividades que não têm questão de código.
const PyRunner = dynamic(() => import("@/components/PyRunner"), {
  ssr: false,
  loading: () => (
    <p className="muted" style={{ fontSize: 13, margin: "8px 0" }}>
      Carregando editor…
    </p>
  ),
});

// Além do code-splitting, só monta o PyRunner quando o aluno realmente clica
// para abrir — assim quem só quer ver as questões de marcar nem baixa o
// Monaco/Pyodide. Quando a atividade é corrigida, força a abertura para
// permitir a comparação com o gabarito.
function CodigoEditor({ valor, aoMudar, somenteLeitura, saidaEsperada }) {
  const [aberto, setAberto] = useState(false);
  const mostrar = aberto || somenteLeitura;

  if (!mostrar) {
    return (
      <button type="button" className="btn" onClick={() => setAberto(true)}>
        ▶ Abrir editor de código
      </button>
    );
  }

  return (
    <PyRunner
      valor={valor}
      aoMudar={aoMudar}
      somenteLeitura={somenteLeitura}
      saidaEsperada={saidaEsperada}
    />
  );
}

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
              <CodigoEditor
                valor={respostas[q.id] || ""}
                aoMudar={(v) => setResposta(q.id, v)}
                somenteLeitura={corrigido}
                saidaEsperada={q.saidaEsperada}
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
