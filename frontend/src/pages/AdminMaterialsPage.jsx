import { useEffect, useState } from "react";
import {
  criarCor,
  criarMaterial,
  desativarCor,
  desativarMaterial,
  editarCor,
  editarMaterial,
  listarMateriais,
} from "../services/adminMaterialsService.js";
import ConfirmDialog from "../components/ConfirmDialog.jsx"; // NOVO (confirmação)
import "../styles/Admin.css";

const MATERIAL_VAZIO = {
  name: "",
  pricePerGram: "",
  density: "",
  printTemperature: "",
  strength: "",
  recommendedFor: "",
  description: "",
};

const COR_VAZIA = { name: "", hexCode: "#FFFFFF" };

// Passa um material da API para o formato do formulário
function paraFormulario(m) {
  return {
    name: m.name ?? "",
    pricePerGram: m.pricePerGram ?? "",
    density: m.density ?? "",
    printTemperature: m.printTemperature ?? "",
    strength: m.strength ?? "",
    recommendedFor: m.recommendedFor ?? "",
    description: m.description ?? "",
  };
}

// O back devolve o erro 400 sem mensagem, por isso valida-se aqui
function validarMaterial(f) {
  if (!f.name.trim()) return "O nome é obrigatório.";
  if (f.name.trim().length > 100) return "O nome tem no máximo 100 caracteres.";
  if (!(Number(f.pricePerGram) > 0))
    return "O preço por grama tem de ser maior que zero.";
  if (!(Number(f.density) > 0)) return "A densidade tem de ser maior que zero.";
  return "";
}

function validarCor(c) {
  if (!c.name.trim()) return "O nome da cor é obrigatório.";
  if (c.name.trim().length > 100) return "O nome tem no máximo 100 caracteres.";
  if (!/^#[0-9A-Fa-f]{6}$/.test(c.hexCode))
    return "O código tem de ter o formato #RRGGBB.";
  return "";
}

// Monta o corpo que o back espera (4 casas no preço, 3 na densidade)
function materialParaApi(f) {
  return {
    name: f.name.trim(),
    pricePerGram: Number(Number(f.pricePerGram).toFixed(4)),
    density: Number(Number(f.density).toFixed(3)),
    printTemperature: f.printTemperature.trim(),
    strength: f.strength.trim(),
    recommendedFor: f.recommendedFor.trim(),
    description: f.description.trim(),
  };
}

// Mensagem para os erros sem texto do back
function mensagemErro(e) {
  if (e.status === 400)
    return "O servidor recusou os dados. Confirme se o nome já existe.";
  if (e.status === 404) return "Não encontrado. Atualize a página.";
  return e.message;
}

export default function AdminMaterialsPage() {
  const [materiais, setMateriais] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [selecionadoId, setSelecionadoId] = useState(null);
  const [form, setForm] = useState(MATERIAL_VAZIO);
  const [novo, setNovo] = useState(false); // true = a criar um material
  const [cor, setCor] = useState(COR_VAZIA);
  const [corEditarId, setCorEditarId] = useState(null); // null = cor nova
  const [aEnviar, setAEnviar] = useState(false);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [confirmacao, setConfirmacao] = useState(null); 

  // Volta a pedir os materiais à API depois de cada alteração
  async function carregar() {
    setMateriais(await listarMateriais());
  }

  // Pede os materiais à API quando a página abre
  useEffect(() => {
    let ativo = true;
    listarMateriais()
      .then((lista) => {
        if (ativo) setMateriais(lista);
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

  const material = materiais.find((m) => m.id === selecionadoId) ?? null;

  function limparMensagens() {
    setErro("");
    setAviso("");
  }

  function escolher(m) {
    setSelecionadoId(m.id);
    setForm(paraFormulario(m));
    setNovo(false);
    setCor(COR_VAZIA);
    setCorEditarId(null);
    limparMensagens();
  }

  function abrirNovo() {
    setSelecionadoId(null);
    setForm(MATERIAL_VAZIO);
    setNovo(true);
    limparMensagens();
  }

  function mudar(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function guardarMaterial(e) {
    e.preventDefault();
    const problema = validarMaterial(form);
    if (problema) {
      setErro(problema);
      return;
    }
    setAEnviar(true);
    limparMensagens();
    try {
      if (novo) {
        const criado = await criarMaterial(materialParaApi(form));
        setSelecionadoId(criado.id);
        setNovo(false);
        setAviso(`Material "${criado.name}" criado. Já pode adicionar cores.`);
      } else {
        await editarMaterial(material.id, materialParaApi(form));
        setAviso(`Material "${form.name.trim()}" atualizado.`);
      }
      await carregar();
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setAEnviar(false);
    }
  }

  // Ativa ou desativa o material (reativar usa o PUT com active: true)
  // (confirmação): para desativar pede confirmação na janela do site
  function alternarAtivo() {
    if (material.active) {
      setConfirmacao({
        mensagem: `Desativar "${material.name}"? Deixa de poder ser escolhido nas encomendas.`,
        acao: () => mudarAtivo(material),
      });
    } else {
      mudarAtivo(material);
    }
  }

  async function mudarAtivo(material) {
    const desativar = material.active;
    setAEnviar(true);
    limparMensagens();
    try {
      if (desativar) {
        await desativarMaterial(material.id);
      } else {
        await editarMaterial(material.id, {
          ...materialParaApi(paraFormulario(material)),
          active: true,
        });
      }
      setAviso(
        `Material "${material.name}" ${desativar ? "desativado" : "reativado"}.`,
      );
      await carregar();
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setAEnviar(false);
    }
  }

  function editarUmaCor(c) {
    setCor({ name: c.name, hexCode: c.hexCode });
    setCorEditarId(c.id);
    limparMensagens();
  }

  function cancelarCor() {
    setCor(COR_VAZIA);
    setCorEditarId(null);
  }

  async function guardarCor(e) {
    e.preventDefault();
    const problema = validarCor(cor);
    if (problema) {
      setErro(problema);
      return;
    }
    const corpo = {
      name: cor.name.trim(),
      hexCode: cor.hexCode.toUpperCase(),
      materialId: material.id,
    };
    setAEnviar(true);
    limparMensagens();
    try {
      if (corEditarId) {
        await editarCor(corEditarId, corpo);
        setAviso(`Cor "${corpo.name}" atualizada.`);
      } else {
        await criarCor(corpo);
        setAviso(`Cor "${corpo.name}" adicionada a ${material.name}.`);
      }
      cancelarCor();
      await carregar();
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setAEnviar(false);
    }
  }

  // (confirmação): abre a janela antes de desativar a cor
  function pedirTirarCor(c) {
    setConfirmacao({
      mensagem: `Desativar a cor "${c.name}"? Deixa de aparecer e não pode ser reativada pelo site.`,
      acao: () => tirarCor(c),
    });
  }

  async function tirarCor(c) {
    setAEnviar(true);
    limparMensagens();
    try {
      await desativarCor(c.id);
      setAviso(`Cor "${c.name}" desativada.`);
      if (corEditarId === c.id) cancelarCor();
      await carregar();
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setAEnviar(false);
    }
  }

  const formAberto = novo || material;

  return (
    <section className="admin">
      {/* (confirmação) */}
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
            Materiais e Cores{" "}
            <span className="admin-etiqueta admin-etiqueta-azul">
              {materiais.filter((m) => m.active).length} Ativos
            </span>
          </h1>
          <p className="admin-subtitulo">
            Crie e edite os materiais de impressão e as cores de cada um.
          </p>
        </div>
        <button
          type="button"
          className="admin-botao admin-botao-azul"
          onClick={abrirNovo}
        >
          + Novo material
        </button>
      </div>

      {aviso && (
        <p className="admin-aviso" role="status">
          {aviso}
        </p>
      )}
      {erro && (
        <p className="admin-aviso admin-aviso-erro" role="alert">
          {erro}
        </p>
      )}

      <div className="admin-materiais">
        {/* Lista de materiais */}
        <aside>
          {carregando ? (
            <p className="admin-vazio">A carregar...</p>
          ) : materiais.length === 0 ? (
            <p className="admin-vazio">Não há materiais.</p>
          ) : (
            materiais.map((m) => (
              <button
                key={m.id}
                type="button"
                className={`admin-fila-item ${m.id === selecionadoId ? "ativo" : ""}`}
                onClick={() => escolher(m)}
              >
                <span className="admin-fila-linha">
                  <strong>{m.name}</strong>
                  {!m.active && <span className="admin-etiqueta">Inativo</span>}
                </span>
                <span className="admin-fila-linha admin-suave">
                  <small>{m.pricePerGram} €/g</small>
                  <small>
                    {m.colors.length} {m.colors.length === 1 ? "cor" : "cores"}
                  </small>
                </span>
              </button>
            ))
          )}
        </aside>

        {!formAberto ? (
          <p className="admin-vazio">
            Escolha um material da lista ou crie um novo.
          </p>
        ) : (
          <div>
            {/* Dados do material */}
            <form className="admin-cartao" onSubmit={guardarMaterial}>
              <div className="admin-cartao-topo">
                <h2>{novo ? "Novo material" : `Editar ${material.name}`}</h2>
                {!novo && (
                  <button
                    type="button"
                    className={`admin-botao admin-botao-escuro ${material.active ? "admin-vermelho" : "admin-verde"}`}
                    onClick={alternarAtivo}
                    disabled={aEnviar}
                  >
                    {material.active ? "Desativar" : "Reativar"}
                  </button>
                )}
              </div>

              <div className="admin-produto-campos">
                <label>
                  Nome *
                  <input
                    name="name"
                    value={form.name}
                    onChange={mudar}
                    maxLength={100}
                    required
                  />
                </label>
                <label>
                  Preço por grama (€) *
                  <input
                    name="pricePerGram"
                    type="number"
                    min="0.0001"
                    step="0.0001"
                    value={form.pricePerGram}
                    onChange={mudar}
                    required
                  />
                </label>
                <label>
                  Densidade (g/cm³) *
                  <input
                    name="density"
                    type="number"
                    min="0.001"
                    step="0.001"
                    value={form.density}
                    onChange={mudar}
                    required
                  />
                </label>
                <label>
                  Temperatura de impressão
                  <input
                    name="printTemperature"
                    value={form.printTemperature}
                    onChange={mudar}
                    placeholder="Ex.: 190–220 °C"
                  />
                </label>
                <label>
                  Resistência
                  <input
                    name="strength"
                    value={form.strength}
                    onChange={mudar}
                    placeholder="Ex.: Média"
                  />
                </label>
                <label>
                  Recomendado para
                  <input
                    name="recommendedFor"
                    value={form.recommendedFor}
                    onChange={mudar}
                  />
                </label>
                <label className="admin-produto-largo">
                  Descrição
                  <textarea
                    name="description"
                    rows="3"
                    value={form.description}
                    onChange={mudar}
                  />
                </label>
              </div>

              <div className="admin-guardar-botoes">
                <button
                  type="submit"
                  className="admin-botao admin-botao-verde"
                  disabled={aEnviar}
                >
                  {aEnviar ? "A guardar..." : "Guardar material"}
                </button>
              </div>
            </form>

            {/* Cores do material (só depois de o material existir) */}
            {material && (
              <div className="admin-cartao">
                <div className="admin-cartao-topo">
                  <h2>Cores de {material.name}</h2>
                  <span className="admin-mono admin-suave">
                    {material.colors.length} disponíveis
                  </span>
                </div>

                {material.colors.length === 0 ? (
                  <p className="admin-suave">
                    Este material ainda não tem cores.
                  </p>
                ) : (
                  <ul className="admin-cores">
                    {material.colors.map((c) => (
                      <li key={c.id}>
                        <span
                          className="admin-cor-amostra"
                          style={{ backgroundColor: c.hexCode }}
                        />
                        <span className="admin-forte">{c.name}</span>
                        <span className="admin-mono admin-suave">
                          {c.hexCode}
                        </span>
                        <span className="admin-produto-acoes">
                          <button
                            type="button"
                            className="admin-botao admin-botao-contorno"
                            onClick={() => editarUmaCor(c)}
                          >
                            Editar
                          </button>
                          <button
                            type="button"
                            className="admin-botao admin-botao-escuro admin-vermelho"
                            onClick={() => pedirTirarCor(c)}
                            disabled={aEnviar}
                          >
                            Desativar
                          </button>
                        </span>
                      </li>
                    ))}
                  </ul>
                )}

                {/* Formulário de cor: nova ou a editar */}
                {material.active ? (
                  <form className="admin-cor-form" onSubmit={guardarCor}>
                    <p className="admin-mono admin-rotulo">
                      {corEditarId ? "Editar cor" : "Adicionar cor"}
                    </p>
                    <div className="admin-cor-campos">
                      <input
                        aria-label="Nome da cor"
                        placeholder="Nome (ex.: Azul)"
                        value={cor.name}
                        maxLength={100}
                        onChange={(e) =>
                          setCor({ ...cor, name: e.target.value })
                        }
                      />
                      <input
                        type="color"
                        aria-label="Escolher cor"
                        value={cor.hexCode}
                        onChange={(e) =>
                          setCor({
                            ...cor,
                            hexCode: e.target.value.toUpperCase(),
                          })
                        }
                      />
                      <input
                        aria-label="Código hexadecimal"
                        className="admin-mono"
                        value={cor.hexCode}
                        maxLength={7}
                        onChange={(e) =>
                          setCor({ ...cor, hexCode: e.target.value })
                        }
                      />
                      <button
                        type="submit"
                        className="admin-botao admin-botao-verde"
                        disabled={aEnviar}
                      >
                        {corEditarId ? "Guardar" : "Adicionar"}
                      </button>
                      {corEditarId && (
                        <button
                          type="button"
                          className="admin-botao admin-botao-escuro"
                          onClick={cancelarCor}
                        >
                          Cancelar
                        </button>
                      )}
                    </div>
                  </form>
                ) : (
                  <p className="admin-suave">
                    Reative o material para lhe adicionar cores.
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
