"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import ThemeToggle from "../ThemeToggle";
import { createClientSupabase } from "@/lib/supabase/client";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") || "/";

  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function entrar(e) {
    e.preventDefault();
    setErro("");
    setEnviando(true);
    const supabase = createClientSupabase();
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password: senha,
    });
    setEnviando(false);
    if (error) {
      setErro("Email ou senha incorretos.");
      return;
    }
    router.push(next);
    router.refresh();
  }

  return (
    <form onSubmit={entrar} style={{ maxWidth: 360 }}>
      <h1>Entrar</h1>
      <p className="subtitle">Acesse sua conta para continuar.</p>
      {erro && <div className="alert alert-error">{erro}</div>}
      <div className="field">
        <label htmlFor="email">Email</label>
        <input
          id="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoFocus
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
        {enviando ? "Entrando…" : "Entrar"}
      </button>
      <p className="muted" style={{ marginTop: 16, fontSize: 14 }}>
        Ainda não tem conta? <Link href="/cadastro">Criar conta</Link>
      </p>
    </form>
  );
}

export default function LoginPage() {
  return (
    <main className="container">
      <div className="topbar">
        <Link className="nav-link" href="/">
          Voltar
        </Link>
        <ThemeToggle />
      </div>
      <Suspense fallback={<p className="muted">Carregando…</p>}>
        <LoginForm />
      </Suspense>
    </main>
  );
}
