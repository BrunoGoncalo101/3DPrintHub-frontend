import { useState } from "react";
import AuthContext from "./AuthContext.js";

function lerUtilizador() {
  try {
    const texto = localStorage.getItem("utilizador");
    return texto ? JSON.parse(texto) : null;
  } catch {
    return null;
  }
}

export default function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem("token"));
  const [utilizador, setUtilizador] = useState(lerUtilizador);

  function guardarSessao(novoToken, novoUtilizador) {
    localStorage.setItem("token", novoToken);
    localStorage.setItem("utilizador", JSON.stringify(novoUtilizador ?? null));
    setToken(novoToken);
    setUtilizador(novoUtilizador ?? null);
  }

  function terminarSessao() {
    localStorage.removeItem("token");
    localStorage.removeItem("utilizador");
    setToken(null);
    setUtilizador(null);
  }

  return (
    <AuthContext.Provider
      value={{
        token,
        utilizador,
        autenticado: !!token,
        eAdmin: !!token && utilizador?.role === "ADMIN",
        guardarSessao,
        terminarSessao,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}