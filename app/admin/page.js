"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import ThemeToggle from "../ThemeToggle";

export default function AdminPage() {
  const [carregando, setCarregando] = useState(true);
  const [autenticado, setAutenticado] = useState(false);

  useEffect(() => {
    fetch("/api/me")
      .then((r) => r.json())
      .then((d) => setAutenticado(!!d.autenticado))
      .finally(() => setCarregando(false));
  }, []);

  if (carregando) {
    return (
      <main className="container">
        <p className="muted">Carregando…</p>
      </main>
    );
  }

  return (
    <main className="container">
      <div className="topbar">
        <div className="brand">
          Painel do <span>Professor</span>
        </div>
        <div className="topbar-actions">
          <ThemeToggle />
          <Link className="nav-link" href="/">
            Ver site
          </Link>
        </div>
      </div>

      {autenticado ? (
        <Painel onSair={() => setAutenticado(false)} />
      ) : (
        <Login onEntrar={() => setAutenticado(true)} />
      )}
    </main>
  );
}

function Login({ onEntrar }) {
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function entrar(e) {
    e.preventDefault();
    setErro("");
    setEnviando(true);
    const res = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ senha }),
    });
    setEnviando(false);
    if (res.ok) {
      onEntrar();
    } else {
      setErro("Senha incorreta.");
    }
  }

  return (
    <form onSubmit={entrar} style={{ maxWidth: 360 }}>
      <h1>Entrar</h1>
      <p className="subtitle">Digite a senha para gerenciar as aulas.</p>
      {erro && <div className="alert alert-error">{erro}</div>}
      <div className="field">
        <label htmlFor="senha">Senha</label>
        <input
          id="senha"
          type="password"
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
          autoFocus
        />
      </div>
      <button className="btn btn-primary" type="submit" disabled={enviando}>
        {enviando ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}

function Painel({ onSair }) {
  const [materiaSelecionada, setMateriaSelecionada] = useState(null);

  async function sair() {
    await fetch("/api/login", { method: "DELETE" });
    onSair();
  }

  return (
    <>
      <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 8 }}>
        <button className="btn" onClick={sair}>
          Sair
        </button>
      </div>

      {materiaSelecionada ? (
        <AulasDaMateria
          materia={materiaSelecionada}
          onVoltar={() => setMateriaSelecionada(null)}
        />
      ) : (
        <MateriasView onSelecionar={setMateriaSelecionada} />
      )}
    </>
  );
}

function MateriasView({ onSelecionar }) {
  const [materias, setMaterias] = useState([]);
  const [nome, setNome] = useState("");
  const [descricao, setDescricao] = useState("");
  const [erro, setErro] = useState("");
  const [ok, setOk] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [editandoId, setEditandoId] = useState(null);

  async function carregar() {
    const res = await fetch("/api/materias");
    setMaterias(await res.json());
  }

  useEffect(() => {
    carregar();
  }, []);

  async function criar(e) {
    e.preventDefault();
    setErro("");
    setOk("");
    if (!nome.trim()) {
      setErro("O nome da matéria é obrigatório.");
      return;
    }
    setEnviando(true);
    const res = await fetch("/api/materias", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nome, descricao }),
    });
    setEnviando(false);
    if (res.ok) {
      setOk("Matéria criada com sucesso!");
      setNome("");
      setDescricao("");
      carregar();
    } else {
      const d = await res.json().catch(() => ({}));
      setErro(d.erro || "Erro ao criar a matéria.");
    }
  }

  async function remover(id) {
    if (
      !confirm(
        "Remover esta matéria também apaga TODAS as aulas dela. Tem certeza?"
      )
    )
      return;
    const res = await fetch(`/api/materias/${id}`, { method: "DELETE" });
    if (res.ok) carregar();
  }

  return (
    <>
      <h1>Nova matéria</h1>
      {erro && <div className="alert alert-error">{erro}</div>}
      {ok && <div className="alert alert-ok">{ok}</div>}

      <form onSubmit={criar} className="card">
        <div className="field">
          <label htmlFor="nome">Nome *</label>
          <input
            id="nome"
            type="text"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            placeholder="Ex: Algoritmos e Programação"
          />
        </div>
        <div className="field">
          <label htmlFor="desc-materia">Descrição</label>
          <textarea
            id="desc-materia"
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
            placeholder="Um resumo curto sobre a matéria."
          />
        </div>
        <button className="btn btn-primary" type="submit" disabled={enviando}>
          {enviando ? "Criando…" : "Criar matéria"}
        </button>
      </form>

      <hr className="divider" />

      <h1 style={{ fontSize: "20px" }}>Matérias ({materias.length})</h1>
      {materias.length === 0 ? (
        <p className="muted">Nenhuma matéria ainda.</p>
      ) : (
        materias.map((materia) => (
          <div className="card" key={materia.id}>
            {editandoId === materia.id ? (
              <FormularioMateria
                materia={materia}
                onPronto={() => {
                  setEditandoId(null);
                  carregar();
                }}
                onCancelar={() => setEditandoId(null)}
              />
            ) : (
              <div className="admin-aula">
                <div>
                  <h3 style={{ margin: 0 }}>{materia.nome}</h3>
                  {materia.descricao && (
                    <p className="muted" style={{ margin: "4px 0 0", fontSize: 14 }}>
                      {materia.descricao}
                    </p>
                  )}
                </div>
                <div className="btn-row" style={{ marginTop: 0 }}>
                  <button className="btn btn-primary" onClick={() => onSelecionar(materia)}>
                    Gerenciar aulas
                  </button>
                  <button className="btn" onClick={() => setEditandoId(materia.id)}>
                    Editar
                  </button>
                  <button className="btn btn-danger" onClick={() => remover(materia.id)}>
                    Remover
                  </button>
                </div>
              </div>
            )}
          </div>
        ))
      )}
    </>
  );
}

function FormularioMateria({ materia, onPronto, onCancelar }) {
  const [nome, setNome] = useState(materia.nome);
  const [descricao, setDescricao] = useState(materia.descricao || "");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function salvar(e) {
    e.preventDefault();
    setErro("");
    if (!nome.trim()) {
      setErro("O nome da matéria é obrigatório.");
      return;
    }
    setEnviando(true);
    const res = await fetch(`/api/materias/${materia.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nome, descricao }),
    });
    setEnviando(false);
    if (res.ok) {
      onPronto();
    } else {
      const d = await res.json().catch(() => ({}));
      setErro(d.erro || "Erro ao atualizar a matéria.");
    }
  }

  return (
    <form onSubmit={salvar}>
      <h3 style={{ marginTop: 0 }}>Editar matéria</h3>
      {erro && <div className="alert alert-error">{erro}</div>}
      <div className="field">
        <label>Nome *</label>
        <input type="text" value={nome} onChange={(e) => setNome(e.target.value)} />
      </div>
      <div className="field">
        <label>Descrição</label>
        <textarea value={descricao} onChange={(e) => setDescricao(e.target.value)} />
      </div>
      <div className="btn-row" style={{ marginTop: 0 }}>
        <button className="btn btn-primary" type="submit" disabled={enviando}>
          {enviando ? "Salvando…" : "Salvar alterações"}
        </button>
        <button className="btn" type="button" onClick={onCancelar} disabled={enviando}>
          Cancelar
        </button>
      </div>
    </form>
  );
}

function AulasDaMateria({ materia, onVoltar }) {
  const [aulas, setAulas] = useState([]);
  const [titulo, setTitulo] = useState("");
  const [descricao, setDescricao] = useState("");
  const [slide, setSlide] = useState(null);
  const [atividades, setAtividades] = useState([]);
  const [links, setLinks] = useState([]);
  const [erro, setErro] = useState("");
  const [ok, setOk] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [editandoId, setEditandoId] = useState(null);

  async function carregar() {
    const res = await fetch(`/api/aulas?materiaId=${materia.id}`);
    setAulas(await res.json());
  }

  useEffect(() => {
    carregar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [materia.id]);

  async function criar(e) {
    e.preventDefault();
    setErro("");
    setOk("");
    if (!titulo.trim()) {
      setErro("O título é obrigatório.");
      return;
    }

    const fd = new FormData();
    fd.append("materiaId", materia.id);
    fd.append("titulo", titulo);
    fd.append("descricao", descricao);
    fd.append("links", JSON.stringify(links));
    fd.append("atividades", JSON.stringify(atividades));
    if (slide) fd.append("slide", slide);

    setEnviando(true);
    const res = await fetch("/api/aulas", { method: "POST", body: fd });
    setEnviando(false);

    if (res.ok) {
      setOk("Aula publicada com sucesso!");
      setTitulo("");
      setDescricao("");
      setSlide(null);
      setAtividades([]);
      setLinks([]);
      e.target.reset();
      carregar();
    } else {
      const d = await res.json().catch(() => ({}));
      setErro(d.erro || "Erro ao publicar a aula.");
    }
  }

  async function remover(id) {
    if (!confirm("Tem certeza que deseja remover esta aula?")) return;
    const res = await fetch(`/api/aulas/${id}`, { method: "DELETE" });
    if (res.ok) carregar();
  }

  return (
    <>
      <button className="nav-link" onClick={onVoltar} style={{ marginBottom: 16 }}>
        Voltar para matérias
      </button>

      <h1>{materia.nome}</h1>
      <p className="subtitle">Adicione e gerencie as aulas desta matéria.</p>

      {erro && <div className="alert alert-error">{erro}</div>}
      {ok && <div className="alert alert-ok">{ok}</div>}

      <form onSubmit={criar} className="card">
        <h3 style={{ marginTop: 0 }}>Nova aula</h3>
        <div className="field">
          <label htmlFor="titulo">Título *</label>
          <input
            id="titulo"
            type="text"
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            placeholder="Ex: Aula 1 — Introdução à lógica"
          />
        </div>

        <div className="field">
          <label htmlFor="descricao">Descrição</label>
          <textarea
            id="descricao"
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
            placeholder="Um resumo curto do que essa aula cobre."
          />
        </div>

        <div className="field">
          <label htmlFor="slide">Slide (PDF)</label>
          <input
            id="slide"
            type="file"
            accept="application/pdf"
            onChange={(e) => setSlide(e.target.files[0] || null)}
          />
        </div>

        <AtividadesEditor atividades={atividades} onChange={setAtividades} />

        <LinksEditor links={links} onChange={setLinks} />

        <button className="btn btn-primary" type="submit" disabled={enviando}>
          {enviando ? "Publicando…" : "Publicar aula"}
        </button>
      </form>

      <hr className="divider" />

      <h1 style={{ fontSize: "20px" }}>Aulas publicadas ({aulas.length})</h1>
      {aulas.length === 0 ? (
        <p className="muted">Nenhuma aula nesta matéria ainda.</p>
      ) : (
        aulas.map((aula) => (
          <div className="card" key={aula.id}>
            {editandoId === aula.id ? (
              <FormularioEdicao
                aula={aula}
                onPronto={() => {
                  setEditandoId(null);
                  setOk("Aula atualizada com sucesso!");
                  carregar();
                }}
                onCancelar={() => setEditandoId(null)}
              />
            ) : (
              <div className="admin-aula">
                <div>
                  <h3 style={{ margin: 0 }}>{aula.titulo}</h3>
                  <div className="card-meta">
                    {aula.slide && <span className="tag">📄 {aula.slide.nome}</span>}
                    {aula.atividades?.length > 0 && (
                      <span className="tag">📝 {aula.atividades.length} atividade(s)</span>
                    )}
                  </div>
                </div>
                <div className="btn-row" style={{ marginTop: 0 }}>
                  <button className="btn" onClick={() => setEditandoId(aula.id)}>
                    Editar
                  </button>
                  <button className="btn btn-danger" onClick={() => remover(aula.id)}>
                    Remover
                  </button>
                </div>
              </div>
            )}
          </div>
        ))
      )}
    </>
  );
}

function uid() {
  return Math.random().toString(36).slice(2, 9);
}

function AtividadesEditor({ atividades, onChange }) {
  function addAtividade() {
    onChange([...atividades, { id: uid(), titulo: "", questoes: [] }]);
  }
  function updateAtividade(i, patch) {
    onChange(atividades.map((a, idx) => (idx === i ? { ...a, ...patch } : a)));
  }
  function removeAtividade(i) {
    onChange(atividades.filter((_, idx) => idx !== i));
  }

  return (
    <div className="field">
      <label>Atividades</label>
      {atividades.length === 0 && (
        <p className="muted" style={{ fontSize: 13, margin: "0 0 8px" }}>
          Nenhuma atividade. Adicione uma e crie questões de marcar ou de código.
        </p>
      )}
      {atividades.map((atv, i) => (
        <div className="atividade-box" key={atv.id}>
          <div className="link-row">
            <input
              type="text"
              placeholder="Título da atividade (ex: Atividade 1 - Variáveis)"
              value={atv.titulo}
              onChange={(e) => updateAtividade(i, { titulo: e.target.value })}
            />
            <button type="button" className="btn btn-danger" onClick={() => removeAtividade(i)}>
              ✕
            </button>
          </div>
          <QuestoesEditor
            questoes={atv.questoes}
            onChange={(qs) => updateAtividade(i, { questoes: qs })}
          />
        </div>
      ))}
      <button type="button" className="btn" onClick={addAtividade} style={{ marginTop: 8 }}>
        + Adicionar atividade
      </button>
    </div>
  );
}

function QuestoesEditor({ questoes, onChange }) {
  function addMarcar() {
    onChange([
      ...questoes,
      { id: uid(), tipo: "marcar", enunciado: "", alternativas: ["", ""], correta: 0 },
    ]);
  }
  function addCodigo() {
    onChange([...questoes, { id: uid(), tipo: "codigo", enunciado: "", codigoCorreto: "" }]);
  }
  function update(i, patch) {
    onChange(questoes.map((q, idx) => (idx === i ? { ...q, ...patch } : q)));
  }
  function remove(i) {
    onChange(questoes.filter((_, idx) => idx !== i));
  }

  return (
    <div className="questoes">
      {questoes.map((q, i) => (
        <div className="questao-box" key={q.id}>
          <div className="questao-top">
            <span className="questao-tipo">
              {q.tipo === "codigo" ? "💻 Código" : "🔘 Marcar"} · Questão {i + 1}
            </span>
            <button type="button" className="btn btn-danger" onClick={() => remove(i)}>
              Remover questão
            </button>
          </div>
          <textarea
            placeholder="Enunciado da questão"
            value={q.enunciado}
            onChange={(e) => update(i, { enunciado: e.target.value })}
          />
          {q.tipo === "marcar" ? (
            <AlternativasEditor questao={q} onChange={(patch) => update(i, patch)} />
          ) : (
            <textarea
              className="code-input"
              placeholder="Código correto (gabarito que o aluno vai comparar)"
              value={q.codigoCorreto}
              onChange={(e) => update(i, { codigoCorreto: e.target.value })}
            />
          )}
        </div>
      ))}
      <div className="btn-row" style={{ marginTop: 8 }}>
        <button type="button" className="btn" onClick={addMarcar}>
          + Questão de marcar
        </button>
        <button type="button" className="btn" onClick={addCodigo}>
          + Questão de código
        </button>
      </div>
    </div>
  );
}

function AlternativasEditor({ questao, onChange }) {
  const alternativas = questao.alternativas || [];

  function setAlt(i, valor) {
    onChange({ alternativas: alternativas.map((a, idx) => (idx === i ? valor : a)) });
  }
  function addAlt() {
    onChange({ alternativas: [...alternativas, ""] });
  }
  function removeAlt(i) {
    const novas = alternativas.filter((_, idx) => idx !== i);
    let correta = questao.correta;
    if (i === correta) correta = 0;
    else if (i < correta) correta = correta - 1;
    onChange({ alternativas: novas, correta });
  }

  return (
    <div className="alternativas">
      <p className="muted" style={{ fontSize: 12, margin: "8px 0 4px" }}>
        Marque a bolinha da alternativa correta:
      </p>
      {alternativas.map((alt, i) => (
        <div className="alt-row" key={i}>
          <input
            type="radio"
            checked={questao.correta === i}
            onChange={() => onChange({ correta: i })}
            title="Marcar como correta"
          />
          <input
            type="text"
            placeholder={`Alternativa ${i + 1}`}
            value={alt}
            onChange={(e) => setAlt(i, e.target.value)}
          />
          <button type="button" className="btn btn-danger" onClick={() => removeAlt(i)}>
            ✕
          </button>
        </div>
      ))}
      <button type="button" className="btn" onClick={addAlt} style={{ marginTop: 6 }}>
        + Alternativa
      </button>
    </div>
  );
}

function LinksEditor({ links, onChange }) {
  function atualizar(i, campo, valor) {
    const copia = links.map((l, idx) => (idx === i ? { ...l, [campo]: valor } : l));
    onChange(copia);
  }
  function adicionar() {
    onChange([...links, { titulo: "", url: "" }]);
  }
  function remover(i) {
    onChange(links.filter((_, idx) => idx !== i));
  }

  return (
    <div className="field">
      <label>Links (sites de apoio)</label>
      {links.map((link, i) => (
        <div className="link-row" key={i}>
          <input
            type="text"
            placeholder="Nome (opcional)"
            value={link.titulo}
            onChange={(e) => atualizar(i, "titulo", e.target.value)}
          />
          <input
            type="text"
            placeholder="https://exemplo.com"
            value={link.url}
            onChange={(e) => atualizar(i, "url", e.target.value)}
          />
          <button type="button" className="btn btn-danger" onClick={() => remover(i)}>
            ✕
          </button>
        </div>
      ))}
      <button type="button" className="btn" onClick={adicionar} style={{ marginTop: 8 }}>
        + Adicionar link
      </button>
    </div>
  );
}

function FormularioEdicao({ aula, onPronto, onCancelar }) {
  const [titulo, setTitulo] = useState(aula.titulo);
  const [descricao, setDescricao] = useState(aula.descricao || "");
  const [novoSlide, setNovoSlide] = useState(null);
  const [removerSlide, setRemoverSlide] = useState(false);
  const [atividades, setAtividades] = useState(aula.atividades || []);
  const [links, setLinks] = useState(aula.links || []);
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function salvar(e) {
    e.preventDefault();
    setErro("");

    if (!titulo.trim()) {
      setErro("O título é obrigatório.");
      return;
    }

    const fd = new FormData();
    fd.append("titulo", titulo);
    fd.append("descricao", descricao);
    fd.append("links", JSON.stringify(links));
    fd.append("atividades", JSON.stringify(atividades));
    if (novoSlide) fd.append("slide", novoSlide);
    if (removerSlide && !novoSlide) fd.append("removerSlide", "1");

    setEnviando(true);
    const res = await fetch(`/api/aulas/${aula.id}`, { method: "PATCH", body: fd });
    setEnviando(false);

    if (res.ok) {
      onPronto();
    } else {
      const d = await res.json().catch(() => ({}));
      setErro(d.erro || "Erro ao atualizar a aula.");
    }
  }

  return (
    <form onSubmit={salvar}>
      <h3 style={{ marginTop: 0 }}>Editar aula</h3>
      {erro && <div className="alert alert-error">{erro}</div>}

      <div className="field">
        <label>Título *</label>
        <input type="text" value={titulo} onChange={(e) => setTitulo(e.target.value)} />
      </div>

      <div className="field">
        <label>Descrição</label>
        <textarea value={descricao} onChange={(e) => setDescricao(e.target.value)} />
      </div>

      <div className="field">
        <label>Slide (PDF)</label>
        {aula.slide && !novoSlide && (
          <p className="muted" style={{ margin: "0 0 8px", fontSize: 13 }}>
            Atual: {aula.slide.nome}
            <label style={{ display: "inline-flex", gap: 6, marginLeft: 12, fontWeight: 400 }}>
              <input
                type="checkbox"
                checked={removerSlide}
                onChange={(e) => setRemoverSlide(e.target.checked)}
              />
              remover slide atual
            </label>
          </p>
        )}
        <input
          type="file"
          accept="application/pdf"
          onChange={(e) => setNovoSlide(e.target.files[0] || null)}
        />
        <p className="muted" style={{ margin: "6px 0 0", fontSize: 12 }}>
          Escolha um arquivo para substituir o slide atual.
        </p>
      </div>

      <AtividadesEditor atividades={atividades} onChange={setAtividades} />

      <LinksEditor links={links} onChange={setLinks} />

      <div className="btn-row" style={{ marginTop: 0 }}>
        <button className="btn btn-primary" type="submit" disabled={enviando}>
          {enviando ? "Salvando…" : "Salvar alterações"}
        </button>
        <button className="btn" type="button" onClick={onCancelar} disabled={enviando}>
          Cancelar
        </button>
      </div>
    </form>
  );
}
