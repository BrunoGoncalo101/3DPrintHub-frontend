import { useEffect, useState } from "react";
import ConfirmarAcao from "../components/ConfirmarAcao.jsx";
import {
  atualizarCategoria,
  criarCategoria,
  desativarCategoria,
  listarCategorias,
} from "../services/categoriasService.js";
import "../styles/Admin.css";

export default function AdminCategoriasPage() {
  const [categorias, setCategorias] = useState([]);
  const [aCarregar, setACarregar] = useState(true);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [recarregar, setRecarregar] = useState(0);

  const [novoNome, setNovoNome] = useState("");
  const [aEditarId, setAEditarId] = useState(null);
  const [nomeEditado, setNomeEditado] = useState("");
  const [confirmar, setConfirmar] = useState(null); // categoria a desativar
  const [aGuardar, setAGuardar] = useState(false);

  useEffect(() => {
    let ativo = true;
    listarCategorias()
      .then((lista) => {
        if (ativo) {
          setCategorias(lista);
          setErro("");
        }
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
  }, [recarregar]);

  // Executa uma ação, mostra o resultado e volta a ler a lista
  async function correr(acao, mensagem) {
    setAGuardar(true);
    setErro("");
    setAviso("");
    try {
      await acao();
      setAviso(mensagem);
      setRecarregar((n) => n + 1);
      return true;
    } catch (err) {
      setErro(err.message);
      return false;
    } finally {
      setAGuardar(false);
    }
  }

  async function criar(e) {
    e.preventDefault();
    const nome = novoNome.trim();
    if (!nome) {
      setErro("Indica o nome da categoria.");
      return;
    }
    if (await correr(() => criarCategoria(nome), `Categoria "${nome}" criada.`)) {
      setNovoNome("");
    }
  }

  function comecarRenomear(c) {
    setAEditarId(c.id);
    setNomeEditado(c.name);
    setErro("");
    setAviso("");
  }

  async function guardarNome(c) {
    const nome = nomeEditado.trim();
    if (!nome) {
      setErro("O nome não pode ficar vazio.");
      return;
    }
    const ok = await correr(
      () => atualizarCategoria(c.id, { nome, ativa: c.active }),
      `Categoria renomeada para "${nome}".`,
    );
    if (ok) setAEditarId(null);
  }

  function ativar(c) {
    correr(
      () => atualizarCategoria(c.id, { nome: c.name, ativa: true }),
      `"${c.name}" ativada.`,
    );
  }

  async function confirmarDesativar() {
    const c = confirmar;
    await correr(() => desativarCategoria(c.id), `"${c.name}" desativada.`);
    setConfirmar(null);
  }

  return (
    <section className="admin">
      <div className="admin-topo">
        <div>
          <h1>Categorias</h1>
          <p className="admin-subtitulo">
            Gere as categorias que aparecem no catálogo.
          </p>
        </div>
      </div>

      {aviso && (
        <p className="admin-aviso" role="status">
          {aviso}
        </p>
      )}
      {erro && (
        <p className="admin-aviso" role="alert">
          {erro}
        </p>
      )}

      {confirmar && (
        <ConfirmarAcao
          texto={`Desativar a categoria "${confirmar.name}"? Deixa de aparecer no catálogo.`}
          aGuardar={aGuardar}
          onConfirmar={confirmarDesativar}
          onCancelar={() => setConfirmar(null)}
        />
      )}

      <form className="admin-form-linha" onSubmit={criar}>
        <input
          type="text"
          placeholder="Nome da nova categoria"
          aria-label="Nome da nova categoria"
          maxLength={100}
          value={novoNome}
          onChange={(e) => setNovoNome(e.target.value)}
        />
        <button
          type="submit"
          className="admin-botao admin-botao-roxo"
          disabled={aGuardar}
        >
          + Criar categoria
        </button>
      </form>

      <div className="admin-tabela">
        <div className="admin-tabela-cabecalho admin-grelha-categorias">
          <span>Nome</span>
          <span>Estado</span>
          <span className="admin-direita">Ações</span>
        </div>

        {aCarregar ? (
          <p className="admin-vazio">A carregar...</p>
        ) : categorias.length === 0 ? (
          <p className="admin-vazio">Ainda não há categorias.</p>
        ) : (
          categorias.map((c) => (
            <div
              key={c.id}
              className="admin-tabela-linha admin-grelha-categorias"
            >
              <span>
                {aEditarId === c.id ? (
                  <input
                    type="text"
                    aria-label="Novo nome"
                    maxLength={100}
                    value={nomeEditado}
                    onChange={(e) => setNomeEditado(e.target.value)}
                    autoFocus
                  />
                ) : (
                  <strong>{c.name}</strong>
                )}
              </span>
              <span>
                <span
                  className={`admin-estado ${c.active ? "admin-estado-concluido" : "admin-estado-rejeitado"}`}
                >
                  {c.active ? "Ativa" : "Inativa"}
                </span>
              </span>
              <span className="admin-acoes-linha">
                {aEditarId === c.id ? (
                  <>
                    <button
                      type="button"
                      className="admin-botao admin-botao-escuro"
                      onClick={() => setAEditarId(null)}
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      className="admin-botao admin-botao-roxo"
                      onClick={() => guardarNome(c)}
                      disabled={aGuardar}
                    >
                      Guardar
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      className="admin-botao admin-botao-escuro"
                      onClick={() => comecarRenomear(c)}
                    >
                      Mudar nome
                    </button>
                    {c.active ? (
                      <button
                        type="button"
                        className="admin-botao admin-botao-escuro"
                        onClick={() => setConfirmar(c)}
                      >
                        Desativar
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="admin-botao admin-botao-escuro"
                        onClick={() => ativar(c)}
                        disabled={aGuardar}
                      >
                        Ativar
                      </button>
                    )}
                  </>
                )}
              </span>
            </div>
          ))
        )}
      </div>
    </section>
  );
}