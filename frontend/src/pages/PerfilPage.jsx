import { useEffect, useState } from "react";
import { obterPerfil, atualizarPerfil } from "../services/utilizadorService.js";
import { useAuth } from "../context/useAuth.js";
import "../styles/PerfilPage.css";
import AlterarPassword from "../components/AlterarPassword.jsx";

function formatarData(valor) {
  if (!valor) return "—";
  return new Date(valor).toLocaleDateString("pt-PT");
}

export default function PerfilPage() {
  const { token, guardarSessao } = useAuth();

  const [perfil, setPerfil] = useState(null);
  const [aCarregar, setACarregar] = useState(true);
  const [erro, setErro] = useState("");

  const [aEditar, setAEditar] = useState(false);
  const [form, setForm] = useState({ nome: "", telefone: "", morada: "" });
  const [aGuardar, setAGuardar] = useState(false);
  const [aviso, setAviso] = useState("");
  const [erroForm, setErroForm] = useState("");

  useEffect(() => {
    let ativo = true;
    obterPerfil()
      .then((dados) => {
        if (ativo) setPerfil(dados);
      })
      .catch((err) => {
        if (ativo) setErro(err.message);
      })
      .finally(() => {
        if (ativo) setACarregar(false);
      });
    return () => {
      ativo = false;
    };
  }, []);

  function comecarEdicao() {
    setForm({
      nome: perfil.name ?? "",
      telefone: perfil.phone ?? "",
      morada: perfil.address ?? "",
    });
    setErroForm("");
    setAviso("");
    setAEditar(true);
  }

  function alterar(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function guardar(e) {
    e.preventDefault();
    if (!form.nome.trim()) {
      setErroForm("O nome é obrigatório.");
      return;
    }
    setErroForm("");
    setAGuardar(true);
    try {
      const atualizado = await atualizarPerfil({
        nome: form.nome.trim(),
        telefone: form.telefone.trim(),
        morada: form.morada.trim(),
      });
      setPerfil(atualizado);
      guardarSessao(token, atualizado); // mantém os dados guardados no browser em dia
      setAEditar(false);
      setAviso("Dados guardados.");
    } catch (err) {
      setErroForm(err.message);
    } finally {
      setAGuardar(false);
    }
  }

  if (aCarregar) {
    return (
      <main className="pf-page">
        <p className="pf-suave">A carregar...</p>
      </main>
    );
  }

  if (erro || !perfil) {
    return (
      <main className="pf-page">
        <section className="pf-card">
          <h1>O meu perfil</h1>
          <p className="pf-erro">{erro || "Não foi possível carregar o perfil."}</p>
        </section>
      </main>
    );
  }

  return (
    <main className="pf-page">
      <section className="pf-card">
        <div className="pf-topo">
          <h1>O meu perfil</h1>
          {!aEditar && (
            <button type="button" className="pf-btn" onClick={comecarEdicao}>
              Editar
            </button>
          )}
        </div>
        <p className="pf-suave">Os teus dados de contacto e de entrega.</p>

        {aviso && <p className="pf-ok">{aviso}</p>}

        {aEditar ? (
          <form onSubmit={guardar}>
            <div className="pf-campo">
              <label htmlFor="email">E-mail (não pode ser alterado)</label>
              <input id="email" type="email" value={perfil.email} disabled />
            </div>

            <div className="pf-campo">
              <label htmlFor="nome">Nome</label>
              <input
                id="nome"
                name="nome"
                maxLength={100}
                value={form.nome}
                onChange={alterar}
                required
              />
            </div>

            <div className="pf-campo">
              <label htmlFor="telefone">Telefone</label>
              <input
                id="telefone"
                name="telefone"
                maxLength={20}
                value={form.telefone}
                onChange={alterar}
              />
            </div>

            <div className="pf-campo">
              <label htmlFor="morada">Morada</label>
              <textarea
                id="morada"
                name="morada"
                rows="3"
                maxLength={255}
                value={form.morada}
                onChange={alterar}
              />
            </div>

            {erroForm && <p className="pf-erro">{erroForm}</p>}

            <div className="pf-botoes">
              <button
                type="button"
                className="pf-btn pf-btn-escuro"
                onClick={() => setAEditar(false)}
              >
                Cancelar
              </button>
              <button type="submit" className="pf-btn" disabled={aGuardar}>
                {aGuardar ? "A guardar..." : "Guardar"}
              </button>
            </div>
          </form>
        ) : (
          <dl className="pf-dados">
            <div>
              <dt>Nome</dt>
              <dd>{perfil.name}</dd>
            </div>
            <div>
              <dt>E-mail</dt>
              <dd>{perfil.email}</dd>
            </div>
            <div>
              <dt>Telefone</dt>
              <dd>{perfil.phone || "—"}</dd>
            </div>
            <div>
              <dt>Morada</dt>
              <dd>{perfil.address || "—"}</dd>
            </div>
            <div>
              <dt>Cliente desde</dt>
              <dd>{formatarData(perfil.createdAt)}</dd>
            </div>
          </dl>
        )}
      </section>
        <AlterarPassword />
    </main>
  );
}