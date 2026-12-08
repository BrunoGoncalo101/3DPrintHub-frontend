import { useState } from "react";
import AdminContext from "./AdminContext.js";
import { useAuth } from "./useAuth.js";
import { ficheirosPendentes } from "../mocks/admin.js";

// O "modo admin" só pode ser ligado por quem fez login com uma conta ADMIN.
// A lista de ficheiros ainda é de exemplo (mocks), sem API.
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
  // Decisões do admin sobre os ficheiros de exemplo
  const [decisoes, setDecisoes] = useState(() =>
    lerGuardado("adminDecisoes", {}),
  );

  function alterarModoAdmin(ativo) {
    guardar("modoAdmin", ativo);
    setModoLigado(ativo);
  }

  // Ficheiros que ainda esperam decisão
  const ficheiros = ficheirosPendentes.filter((f) => !decisoes[f.id]);

  // decisao: { resultado: "aceite" | "rejeitado", nota?: string }
  function decidirFicheiro(id, decisao) {
    const seguinte = { ...decisoes, [id]: decisao };
    guardar("adminDecisoes", seguinte);
    setDecisoes(seguinte);
  }

  function repor() {
    guardar("adminDecisoes", {});
    setDecisoes({});
  }

  return (
    <AdminContext.Provider
      value={{
        modoAdmin,
        alterarModoAdmin,
        ficheiros,
        decisoes,
        decidirFicheiro,
        repor,
      }}
    >
      {children}
    </AdminContext.Provider>
  );
}
