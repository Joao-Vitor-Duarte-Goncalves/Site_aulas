"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClientSupabase } from "@/lib/supabase/client";

// Mostra os links de autenticação na barra superior conforme o estado do usuário.
export default function AuthNav() {
  const [usuario, setUsuario] = useState(undefined); // undefined = carregando

  useEffect(() => {
    fetch("/api/me")
      .then((r) => r.json())
      .then((d) => setUsuario(d.usuario))
      .catch(() => setUsuario(null));
  }, []);

  async function sair() {
    const supabase = createClientSupabase();
    await supabase.auth.signOut();
    window.location.reload();
  }

  if (usuario === undefined) return null; // evita "piscar" enquanto carrega

  if (!usuario) {
    return (
      <>
        <Link className="nav-link" href="/login">
          Entrar
        </Link>
        <Link className="nav-link" href="/cadastro">
          Criar conta
        </Link>
      </>
    );
  }

  const primeiroNome = (usuario.nome || "").split(/[ @]/)[0];

  return (
    <>
      {usuario.papel === "admin" && (
        <Link className="nav-link" href="/admin">
          Painel
        </Link>
      )}
      <span className="nav-link" style={{ opacity: 0.7 }}>
        Olá, {primeiroNome}
      </span>
      <button className="nav-link" onClick={sair} style={{ cursor: "pointer" }}>
        Sair
      </button>
    </>
  );
}
