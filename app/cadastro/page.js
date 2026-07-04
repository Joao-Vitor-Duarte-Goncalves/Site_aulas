"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import ThemeToggle from "../ThemeToggle";
import { createClientSupabase } from "@/lib/supabase/client";

export default function CadastroPage() {
  const router = useRouter();
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [ok, setOk] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function cadastrar(e) {
    e.preventDefault();
    setErro("");
    setOk("");
    if (!nome.trim()) {
      setErro("Digite seu nome.");
      return;
    }
    if (senha.length < 6) {
      setErro("A senha precisa ter ao menos 6 caracteres.");
      return;
    }
    setEnviando(true);
    const supabase = createClientSupabase();
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password: senha,
      options: { data: { nome: nome.trim() } },
    });
    setEnviando(false);

    if (error) {
      setErro(error.message);
      return;
    }
    if (data.session) {
      // Confirmação de email desligada: o aluno já entra direto.
      router.push("/");
      router.refresh();
    } else {
      // Confirmação de email ligada: precisa confirmar antes de entrar.
      setOk(
        "Conta criada! Enviamos um email de confirmação. Confirme para poder entrar."
      );
    }
  }

  return (
    <main className="container">
      <div className="topbar">
        <Link className="nav-link" href="/">
          Voltar
        </Link>
        <ThemeToggle />
      </div>

      <form onSubmit={cadastrar} style={{ maxWidth: 360 }}>
        <h1>Criar conta</h1>
        <p className="subtitle">Cadastre-se para acompanhar as aulas.</p>
        {erro && <div className="alert alert-error">{erro}</div>}
        {ok && <div className="alert alert-ok">{ok}</div>}
        <div className="field">
          <label htmlFor="nome">Nome</label>
          <input
            id="nome"
            type="text"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            autoFocus
          />
        </div>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="senha">Senha</label>
          <input
            id="senha"
            type="password"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
          />
        </div>
        <button className="btn btn-primary" type="submit" disabled={enviando}>
          {enviando ? "Criando…" : "Criar conta"}
        </button>
        <p className="muted" style={{ marginTop: 16, fontSize: 14 }}>
          Já tem conta? <Link href="/login">Entrar</Link>
        </p>
      </form>
    </main>
  );
}
