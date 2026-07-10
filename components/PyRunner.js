"use client";

import { useRef, useState } from "react";
import Editor from "@monaco-editor/react";

const PYODIDE_VERSAO = "v0.26.4";
const PYODIDE_URL = `https://cdn.jsdelivr.net/pyodide/${PYODIDE_VERSAO}/full/`;

// Carrega o Pyodide (Python compilado para WebAssembly) uma única vez por
// aba, e reaproveita entre todos os PyRunner da página. O código do aluno
// roda inteiramente no navegador dele — nunca chega ao nosso servidor,
// então não existe risco de execução remota de código.
let pyodidePromise = null;
function carregarPyodide() {
  if (pyodidePromise) return pyodidePromise;

  pyodidePromise = new Promise((resolve, reject) => {
    if (window.loadPyodide) {
      window.loadPyodide({ indexURL: PYODIDE_URL }).then(resolve, reject);
      return;
    }
    const script = document.createElement("script");
    script.src = `${PYODIDE_URL}pyodide.js`;
    script.onload = () => {
      window.loadPyodide({ indexURL: PYODIDE_URL }).then(resolve, reject);
    };
    script.onerror = () => reject(new Error("Não foi possível carregar o Python."));
    document.body.appendChild(script);
  });

  return pyodidePromise;
}

export default function PyRunner({ valor, aoMudar, somenteLeitura, saidaEsperada }) {
  const [saida, setSaida] = useState(null); // { texto, erro, passou }
  const [estado, setEstado] = useState("ocioso"); // ocioso | carregando | executando
  const pyodideRef = useRef(null);

async function executar() {
    setSaida(null);
    try {
      // 1. CARREGA O PYODIDE E CONFIGURA A CAPTURA DE TEXTO (Isso tinha sumido!)
      if (!pyodideRef.current) {
        setEstado("carregando");
        pyodideRef.current = await carregarPyodide();
      }
      setEstado("executando");

      const py = pyodideRef.current;
      let texto = "";
      py.setStdout({ batched: (s) => (texto += s + "\n") });
      py.setStderr({ batched: (s) => (texto += s + "\n") });

      // 2. Executa o código que o aluno digitou no editor
      await py.runPythonAsync(valor || "");

      const esperada = (saidaEsperada || "").trim();
      
      let passou = null;
      let textoFinal = texto;

      // Se o gabarito começar com a tag mágica, rodamos a validação dinâmica
      if (esperada.startsWith("# SCRIPT_DE_TESTE")) {
        try {
          // Executa o script de teste no mesmo contexto (enxerga as variáveis do aluno)
          await py.runPythonAsync(esperada);

          if (texto.includes("##VALIDACAO_OK##")) {
            passou = true;
          } else if (texto.includes("##VALIDACAO_ERRO##")) {
            passou = false;
          }

          // Limpa as tags de controle para que o aluno não as veja na tela de saída
          textoFinal = texto
            .replace("##VALIDACAO_OK##", "")
            .replace(/##VALIDACAO_ERRO##\s*/, "")
            .trimEnd();

        } catch (testErr) {
          passou = false;
          textoFinal = texto + `\n[Erro no validador]: ${testErr.message}`;
        }
      } else {
        // Retrocompatibilidade: Se não for um script, valida por string exata como antes
        const saidaLimpa = texto.trimEnd();
        passou = esperada ? saidaLimpa === esperada : null;
        textoFinal = saidaLimpa;
      }

      setSaida({ texto: textoFinal || "(sem saída)", erro: false, passou });
    } catch (err) {
      setSaida({ texto: String(err.message || err), erro: true, passou: esperadaTemValor(saidaEsperada) ? false : null });
    } finally {
      setEstado("ocioso");
    }
  }

  function esperadaTemValor(s) {
    return !!(s || "").trim();
  }

  return (
    <div className="py-runner">
      <div className="py-editor">
        <Editor
          height="220px"
          defaultLanguage="python"
          theme="vs-dark"
          value={valor}
          onChange={(v) => aoMudar?.(v ?? "")}
          options={{
            readOnly: !!somenteLeitura,
            minimap: { enabled: false },
            fontSize: 13,
            scrollBeyondLastLine: false,
            wordWrap: "on",
          }}
        />
      </div>

      <div className="btn-row" style={{ marginTop: 8 }}>
        <button
          type="button"
          className="btn btn-primary"
          onClick={executar}
          disabled={estado !== "ocioso"}
        >
          {estado === "carregando"
            ? "Carregando Python…"
            : estado === "executando"
            ? "Executando…"
            : "▶ Executar código"}
        </button>
      </div>

      {saida && (
        <div className="py-saida">
          <p className="muted" style={{ margin: "10px 0 4px", fontSize: 13 }}>
            Saída:
          </p>
          <pre className={`code-gabarito ${saida.erro ? "py-saida-erro" : ""}`}>{saida.texto}</pre>
          {saida.passou !== null && (
            <p
              className={saida.passou ? "py-status-ok" : "py-status-erro"}
              style={{ margin: "6px 0 0", fontSize: 13, fontWeight: 600 }}
            >
              {saida.passou ? "✓ Saída esperada — bateu certinho!" : "✗ Ainda não é a saída esperada."}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
