import { useState } from "react";
import AuthContext from "./AuthContext.js";

export default function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem("token"));
  // Perfil do utilizador que a API devolve no login (CUSTOMER ou ADMIN)
  const [perfil, setPerfil] = useState(() => localStorage.getItem("perfil"));

  function guardarSessao(novoToken, novoPerfil) {
    localStorage.setItem("token", novoToken);
    if (novoPerfil) localStorage.setItem("perfil", novoPerfil);
    else localStorage.removeItem("perfil");
    setToken(novoToken);
    setPerfil(novoPerfil ?? null);
  }

  function terminarSessao() {
    localStorage.removeItem("token");
    localStorage.removeItem("perfil");
    setToken(null);
    setPerfil(null);
  }

  return (
    <AuthContext.Provider
      value={{
        token,
        autenticado: !!token,
        admin: !!token && perfil === "ADMIN",
        guardarSessao,
        terminarSessao,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
