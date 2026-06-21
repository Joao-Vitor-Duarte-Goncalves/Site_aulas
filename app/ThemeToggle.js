"use client";

import { useEffect, useState } from "react";

export default function ThemeToggle() {
  const [tema, setTema] = useState("dark");

  useEffect(() => {
    const atual = document.documentElement.getAttribute("data-theme") || "dark";
    setTema(atual);
  }, []);

  function alternar(e) {
    const novo = e.target.checked ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", novo);
    try {
      localStorage.setItem("tema", novo);
    } catch {}
    setTema(novo);
  }

  return (
    <label className="theme-switch" title="Alternar tema claro ou escuro">
      <input
        type="checkbox"
        checked={tema === "dark"}
        onChange={alternar}
        aria-label="Alternar tema claro ou escuro"
      />
      <span className="slider" />
    </label>
  );
}
