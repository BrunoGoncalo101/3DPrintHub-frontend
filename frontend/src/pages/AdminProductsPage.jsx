import { useEffect, useState } from "react";
import {
  criarProduto,
  desativarProduto,
  editarProduto,
  listarCategorias,
  listarMateriais,
  listarProdutos,
} from "../services/adminProductsService.js";
import { formatarPreco } from "../utils/precos.js";
import ConfirmDialog from "../components/ConfirmDialog.jsx"; 
import "../styles/Admin.css";

// Formulário vazio (os números ficam em texto enquanto se escreve)
const VAZIO = {
  name: "",
  description: "",
  basePrice: "",
  oldPrice: "",
  categoryId: "",
  material: "PLA",
  dimensions: "",
  layerHeight: "0.20",
  imageUrl: "",
};

// Passa um produto da API para o formato do formulário
function paraFormulario(p) {
  return {
    name: p.name ?? "",
    description: p.description ?? "",
    basePrice: p.basePrice ?? "",
    oldPrice: p.oldPrice ?? "",
    categoryId: p.categoryId ?? "",
    material: p.material ?? "PLA",
    dimensions: p.dimensions ?? "",
    layerHeight: p.layerHeight ?? "0.20",
    imageUrl: p.imageUrl ?? "", // não aparece no formulário, mas mantém a imagem ao editar
  };
}

// Valida no front, porque o back devolve o erro 400 sem mensagem
function validar(f) {
  if (!f.name.trim()) return "O nome é obrigatório.";
  if (f.name.trim().length > 150) return "O nome tem no máximo 150 caracteres.";
  if (f.description.length > 500)
    return "A descrição tem no máximo 500 caracteres.";
  if (!(Number(f.basePrice) > 0)) return "O preço tem de ser maior que zero.";
  if (f.oldPrice !== "" && !(Number(f.oldPrice) > 0))
    return "O preço antigo tem de ser maior que zero (ou ficar vazio).";
  if (!f.categoryId) return "Escolha uma categoria.";
  return "";
}

// Monta o corpo que o back espera (preços com 2 casas decimais)
function paraApi(f) {
  return {
    name: f.name.trim(),
    description: f.description.trim() || null,
    basePrice: Number(Number(f.basePrice).toFixed(2)),
    oldPrice: f.oldPrice === "" ? null : Number(Number(f.oldPrice).toFixed(2)),
    categoryId: Number(f.categoryId),
    material: f.material,
    dimensions: f.dimensions.trim() || null,
    layerHeight: f.layerHeight === "" ? null : Number(f.layerHeight),
    // As imagens ficam para mais tarde: ao editar envia a que já existia
    // (o back apaga a imagem se não a receber)
    imageUrl: f.imageUrl || null,
  };
}

export default function AdminProductsPage() {
  const [produtos, setProdutos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [materiais, setMateriais] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [pesquisa, setPesquisa] = useState("");
  const [form, setForm] = useState(null); // null = formulário fechado
  const [editarId, setEditarId] = useState(null); // null = produto novo
  const [aEnviar, setAEnviar] = useState(false);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [confirmacao, setConfirmacao] = useState(null); 

  // Carrega produtos, categorias e materiais quando a página abre
  useEffect(() => {
    let ativo = true;
    Promise.all([listarProdutos(), listarCategorias(), listarMateriais()])
      .then(([listaProdutos, listaCategorias, listaMateriais]) => {
        if (!ativo) return;
        setProdutos(listaProdutos);
        setCategorias(listaCategorias);
        setMateriais(listaMateriais);
      })
      .catch((e) => {
        if (ativo) setErro(e.message);
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, []);

  const nomeCategoria = (id) =>
    categorias.find((c) => c.id === id)?.name ?? "—";

  const visiveis = produtos.filter((p) =>
    p.name.toLowerCase().includes(pesquisa.trim().toLowerCase()),
  );

  function abrirNovo() {
    setForm(VAZIO);
    setEditarId(null);
    setErro("");
    setAviso("");
  }

  function abrirEditar(produto) {
    setForm(paraFormulario(produto));
    setEditarId(produto.id);
    setErro("");
    setAviso("");
  }

  function fechar() {
    setForm(null);
    setEditarId(null);
    setErro("");
  }

  function mudar(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function guardar(e) {
    e.preventDefault();
    const problema = validar(form);
    if (problema) {
      setErro(problema);
      return;
    }
    setAEnviar(true);
    setErro("");
    try {
      if (editarId) {
        const atualizado = await editarProduto(editarId, paraApi(form));
        setProdutos((lista) =>
          lista.map((p) => (p.id === editarId ? atualizado : p)),
        );
        setAviso(`"${atualizado.name}" foi atualizado.`);
      } else {
        const novo = await criarProduto(paraApi(form));
        setProdutos((lista) => [novo, ...lista]);
        setAviso(`"${novo.name}" foi adicionado ao catálogo.`);
      }
      fechar();
    } catch (e) {
      // 400 sem mensagem = dados inválidos; 404 = categoria não existe
      setErro(
        e.status === 400 || e.status === 404
          ? "O servidor recusou os dados. Confirme a categoria e os preços."
          : e.message,
      );
    } finally {
      setAEnviar(false);
    }
  }

  // (confirmação): abre a janela antes de desativar
  function pedirDesativar(produto) {
    setConfirmacao({
      mensagem: `Desativar "${produto.name}"? Deixa de aparecer no catálogo e não pode ser reativado pelo site.`,
      acao: () => desativar(produto),
    });
  }

  async function desativar(produto) {
    setErro("");
    try {
      await desativarProduto(produto.id);
      setProdutos((lista) => lista.filter((p) => p.id !== produto.id));
      setAviso(`"${produto.name}" foi desativado.`);
      if (editarId === produto.id) fechar();
    } catch (e) {
      setErro(e.message);
    }
  }

  return (
    <section className="admin">
      {/* NOVO (confirmação) */}
      {confirmacao && (
        <ConfirmDialog
          mensagem={confirmacao.mensagem}
          onCancelar={() => setConfirmacao(null)}
          onConfirmar={() => {
            confirmacao.acao();
            setConfirmacao(null);
          }}
        />
      )}
      <div className="admin-topo">
        <div>
          <h1>
            Gestão de Produtos{" "}
            <span className="admin-etiqueta admin-etiqueta-azul">
              {produtos.length} Ativos
            </span>
          </h1>
          <p className="admin-subtitulo">
            Adicione, edite ou desative os produtos do catálogo.
          </p>
        </div>
        <button
          type="button"
          className="admin-botao admin-botao-azul"
          onClick={abrirNovo}
        >
          + Novo produto
        </button>
      </div>

      {aviso && (
        <p className="admin-aviso" role="status">
          {aviso}
        </p>
      )}
      {erro && !form && (
        <p className="admin-vazio" role="alert">
          {erro}
        </p>
      )}

      {form && (
        <form className="admin-cartao admin-produto-form" onSubmit={guardar}>
          <div className="admin-cartao-topo">
            <h2>{editarId ? `Editar produto #${editarId}` : "Novo produto"}</h2>
            <button
              type="button"
              className="admin-botao admin-botao-escuro"
              onClick={fechar}
            >
              Cancelar
            </button>
          </div>

          <div className="admin-produto-campos">
            <label>
              Nome *
              <input
                name="name"
                value={form.name}
                onChange={mudar}
                maxLength={150}
                required
              />
            </label>

            <label>
              Categoria *
              <select
                name="categoryId"
                value={form.categoryId}
                onChange={mudar}
                required
              >
                <option value="">Escolha...</option>
                {/* Só categorias ativas: o back recusa as inativas */}
                {categorias
                  .filter((c) => c.active)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </select>
            </label>

            <label>
              Preço (€) *
              <input
                name="basePrice"
                type="number"
                min="0.01"
                step="0.01"
                value={form.basePrice}
                onChange={mudar}
                required
              />
            </label>

            <label>
              Preço antigo (€)
              <input
                name="oldPrice"
                type="number"
                min="0.01"
                step="0.01"
                value={form.oldPrice}
                onChange={mudar}
                placeholder="Vazio = sem promoção"
              />
            </label>

            <label>
              Material
              <select name="material" value={form.material} onChange={mudar}>
                {materiais.map((m) => (
                  <option key={m.id} value={m.name}>
                    {m.name}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Altura da camada (mm)
              <input
                name="layerHeight"
                type="number"
                min="0.05"
                step="0.01"
                value={form.layerHeight}
                onChange={mudar}
              />
            </label>

            <label>
              Dimensões
              <input
                name="dimensions"
                value={form.dimensions}
                onChange={mudar}
                placeholder="Ex.: 10 x 8 x 5 cm"
              />
            </label>

            <label className="admin-produto-largo">
              Descrição
              <textarea
                name="description"
                rows="3"
                maxLength={500}
                value={form.description}
                onChange={mudar}
              />
              <small>{form.description.length}/500</small>
            </label>
          </div>

          {erro && (
            <p className="admin-vermelho" role="alert">
              {erro}
            </p>
          )}

          <div className="admin-guardar-botoes">
            <button
              type="submit"
              className="admin-botao admin-botao-verde"
              disabled={aEnviar}
            >
              {aEnviar ? "A guardar..." : "Guardar"}
            </button>
          </div>
        </form>
      )}

      <div className="admin-filtros">
        <input
          type="search"
          className="admin-pesquisa"
          placeholder="Pesquisar pelo nome..."
          value={pesquisa}
          onChange={(e) => setPesquisa(e.target.value)}
        />
      </div>

      <div className="admin-tabela">
        <div className="admin-tabela-cabecalho admin-produtos-grelha">
          <span>Nome</span>
          <span>Categoria</span>
          <span>Material</span>
          <span>Preço</span>
          <span>Ações</span>
        </div>

        {carregando ? (
          <p className="admin-vazio">A carregar...</p>
        ) : visiveis.length === 0 ? (
          <p className="admin-vazio">Não há produtos.</p>
        ) : (
          visiveis.map((p) => (
            <div
              key={p.id}
              className="admin-tabela-linha admin-produtos-grelha"
            >
              <span className="admin-forte">{p.name}</span>
              <span>{nomeCategoria(p.categoryId)}</span>
              <span>{p.material}</span>
              <span className="admin-valor">{formatarPreco(p.basePrice)}</span>
              <span className="admin-produto-acoes">
                <button
                  type="button"
                  className="admin-botao admin-botao-contorno"
                  onClick={() => abrirEditar(p)}
                >
                  Editar
                </button>
                <button
                  type="button"
                  className="admin-botao admin-botao-escuro admin-vermelho"
                  onClick={() => pedirDesativar(p)}
                >
                  Desativar
                </button>
              </span>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
