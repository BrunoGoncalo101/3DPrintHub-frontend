import { useState } from "react";
import AdminContext from "./AdminContext.js";
import { useAuth } from "./useAuth.js";

// O "modo admin" só pode ser ligado por quem fez login com uma conta ADMIN.
// Os ficheiros já vêm da API (ver AdminFicheirosPage e pedidosService).
// As encomendas já vêm da API (ver adminEncomendasService).

function lerGuardado(chave, valorInicial) {
  try {
    const texto = localStorage.getItem(chave);
    return texto ? JSON.parse(texto) : valorInicial;
  } catch {
    return valorInicial;
  }
}

function guardar(chave, valor) {
  try {
    localStorage.setItem(chave, JSON.stringify(valor));
  } catch {
    // sem armazenamento: as alterações ficam só nesta sessão
  }
}

export default function AdminProvider({ children }) {
  const { admin } = useAuth();
  const [modoLigado, setModoLigado] = useState(() =>
    lerGuardado("modoAdmin", false),
  );
  // Sem conta admin o modo fica sempre desligado, mesmo que tenha ficado guardado
  const modoAdmin = admin && modoLigado;

  function alterarModoAdmin(ativo) {
    guardar("modoAdmin", ativo);
    setModoLigado(ativo);
  }

  return (
    <AdminContext.Provider
      value={{
        modoAdmin,
        alterarModoAdmin, 
      }}
    >
      {children}
    </AdminContext.Provider>
  );
}
