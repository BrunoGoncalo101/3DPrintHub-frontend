import { useState } from "react";
import AdminContext from "./AdminContext.js";
import { useAuth } from "./useAuth.js";
import { encomendasAdmin, ficheirosPendentes } from "../mocks/admin.js";

// O "modo admin" só pode ser ligado por quem fez login com uma conta ADMIN.
// Os dados desta área ainda são de exemplo (mocks), sem API.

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
  // Alterações feitas pelo admin por cima dos dados de exemplo
  const [estados, setEstados] = useState(() => lerGuardado("adminEstados", {}));
  const [decisoes, setDecisoes] = useState(() =>
    lerGuardado("adminDecisoes", {}),
  );

  function alterarModoAdmin(ativo) {
    guardar("modoAdmin", ativo);
    setModoLigado(ativo);
  }

  // Encomendas com as alterações já aplicadas
  const encomendas = encomendasAdmin.map((e) => ({
    ...e,
    ...estados[e.numero],
  }));

  // novoEstado: { fase, pendente, cancelada }
  function mudarEstado(numero, novoEstado) {
    const seguinte = { ...estados, [numero]: novoEstado };
    guardar("adminEstados", seguinte);
    setEstados(seguinte);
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
    guardar("adminEstados", {});
    guardar("adminDecisoes", {});
    setEstados({});
    setDecisoes({});
  }

  return (
    <AdminContext.Provider
      value={{
        modoAdmin,
        alterarModoAdmin,
        encomendas,
        mudarEstado,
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
