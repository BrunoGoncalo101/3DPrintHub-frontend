import { useEffect, useState } from "react";
import {
  adicionarItem,
  mudarQuantidadeItem,
  obterCarrinho,
  removerItem,
} from "../services/carrinhoService.js";
import { CarrinhoContext, QUANTIDADE_MAXIMA } from "./CarrinhoContext.js";
import { useAuth } from "./useAuth.js";

// Onde o carrinho de quem não tem sessão fica guardado no browser
const CHAVE_CONVIDADO = "carrinhoConvidado";

// Mantém a quantidade entre 1 e o máximo (10)
function limitarQuantidade(quantidade) {
  return Math.min(QUANTIDADE_MAXIMA, Math.max(1, quantidade));
}

// Lê o carrinho do convidado (lista vazia se não existir ou estiver estragado)
function lerCarrinhoConvidado() {
  try {
    const guardado = JSON.parse(localStorage.getItem(CHAVE_CONVIDADO));
    if (!Array.isArray(guardado)) return [];
    // Ignora artigos incompletos, que dariam preços "NaN"
    return guardado.filter(
      (i) => i && i.nome && Number.isFinite(i.precoUnitario),
    );
  } catch {
    return [];
  }
}

// Quando a pessoa entra na conta, junta ao carrinho da API
// os artigos que tinha como convidado. Devolve true se havia artigos.
// Se um artigo falhar (ex.: sem stock), os outros passam na mesma.
async function juntarCarrinhoConvidado() {
  const artigos = lerCarrinhoConvidado();
  if (artigos.length === 0) return false;

  // Apaga já do browser para os artigos não serem enviados duas vezes
  localStorage.removeItem(CHAVE_CONVIDADO);

  for (const artigo of artigos) {
    try {
      await adicionarItem({
        produtoId: artigo.produtoId,
        materialId: artigo.materialId,
        corId: artigo.corId,
        quantidade: artigo.quantidade,
      });
    } catch {
      // ignora este artigo e continua
    }
  }
  return true;
}

export default function CarrinhoProvider({ children }) {
  const { token, autenticado, terminarSessao } = useAuth();
  // O carrinho guarda a sessão a que pertence, para nunca mostrar o carrinho de outra pessoa
  const [carrinho, setCarrinho] = useState({
    token: null,
    itens: [],
    total: 0,
  });
  const [convidado, setConvidado] = useState(lerCarrinhoConvidado);
  const [erro, setErro] = useState("");

  const doUtilizador = carrinho.token === token; // já chegou o carrinho desta sessão?
  const carregando = autenticado && !doUtilizador;

  // Sem sessão usa o carrinho do browser; com sessão usa o da API
  let itens = [];
  let totalApi = 0; // com sessão o total vem da API
  if (!token) {
    itens = convidado;
    totalApi = convidado.reduce(
      (t, i) => t + i.precoUnitario * i.quantidade,
      0,
    );
  } else if (doUtilizador) {
    itens = carrinho.itens;
    totalApi = carrinho.total;
  }

  // Guarda o carrinho do convidado sempre que muda
  useEffect(() => {
    try {
      localStorage.setItem(CHAVE_CONVIDADO, JSON.stringify(convidado));
    } catch {
      // Sem espaço ou sem permissão: o carrinho fica só enquanto a página estiver aberta
    }
  }, [convidado]);

  // Quando há sessão, pede o carrinho à API. Sem sessão o carrinho fica no browser.
  useEffect(() => {
    if (!token) return;

    let ativo = true; // evita atualizar o estado se o componente já saiu
    juntarCarrinhoConvidado() // Primeiro passa os artigos do convidado para a conta
      .then((juntou) => {
        if (juntou) setConvidado([]);
        return obterCarrinho();
      })
      .then((dados) => {
        if (!ativo) return;
        setCarrinho({ token, itens: dados.itens, total: dados.total });
        setErro("");
      })
      .catch((e) => {
        if (!ativo) return;
        if (e.status === 401)
          terminarSessao(); // sessão expirada
        else {
          setCarrinho({ token, itens: [], total: 0 });
          setErro(e.message);
        }
      });

    return () => {
      ativo = false;
    };
  }, [token, terminarSessao]);

  // Corre um pedido à API que muda o carrinho.
  // Devolve null se correu bem, ou a mensagem de erro da API.
  async function mudarNaApi(pedido) {
    try {
      const dados = await pedido();
      setCarrinho({ token, itens: dados.itens, total: dados.total });
      setErro("");
      return null;
    } catch (e) {
      if (e.status === 401) terminarSessao(); // sessão expirada
      setErro(e.message);
      return e.message;
    }
  }

  // Carrinho do convidado: o mesmo artigo (produto, material e cor) soma a quantidade
  function adicionarConvidado(item, quantidade) {
    const id = `${item.produtoId}-${item.materialId}-${item.corId}`;

    setConvidado((atual) => {
      if (atual.some((i) => i.id === id)) {
        return atual.map((i) =>
          i.id === id
            ? { ...i, quantidade: limitarQuantidade(i.quantidade + quantidade) }
            : i,
        );
      }

      // Mesmo formato dos itens que vêm da API (ver carrinhoService)
      return [
        ...atual,
        {
          id,
          tipo: "catalogo",
          origem: "Catálogo oficial",
          sku: null,
          produtoId: item.produtoId,
          materialId: item.materialId,
          corId: item.corId,
          nome: item.nome,
          imagem: item.imagem,
          etiqueta: item.nomeMaterial,
          precoUnitario: item.precoUnitario,
          quantidade,
          detalhes: [
            { rotulo: "Material", valor: item.nomeMaterial },
            { rotulo: "Cor", valor: item.nomeCor },
          ],
        },
      ];
    });
    setErro("");
    return null;
  }

  function adicionar(item) {
    const quantidade = limitarQuantidade(item.quantidade);
    if (!token) return adicionarConvidado(item, quantidade);

    return mudarNaApi(() =>
      adicionarItem({
        produtoId: item.produtoId,
        materialId: item.materialId,
        corId: item.corId,
        quantidade,
      }),
    );
  }

  function remover(id) {
    if (!token) {
      setConvidado((atual) => atual.filter((i) => i.id !== id));
      return null;
    }
    return mudarNaApi(() => removerItem(id));
  }

  function mudarQuantidade(id, quantidade) {
    const nova = limitarQuantidade(quantidade);
    const atual = itens.find((i) => i.id === id);
    if (atual && atual.quantidade === nova) return null; // nada a mudar

    if (!token) {
      setConvidado((lista) =>
        lista.map((i) => (i.id === id ? { ...i, quantidade: nova } : i)),
      );
      return null;
    }
    return mudarNaApi(() => mudarQuantidadeItem(id, nova));
  }

  // Depois de a encomenda ser criada o carrinho fica vazio
  // (com sessão o back-end já o esvaziou; sem sessão esvaziamos o do browser)
  function limpar() {
    if (!token) {
      setConvidado([]);
      return;
    }
    setCarrinho({ token, itens: [], total: 0 });
  }

  const totalItens = itens.reduce((t, i) => t + i.quantidade, 0);

  const valor = {
    itens,
    subtotal: totalApi,
    totalItens,
    carregando,
    erro,
    adicionar,
    remover,
    mudarQuantidade,
    limpar,
  };

  return (
    <CarrinhoContext.Provider value={valor}>
      {children}
    </CarrinhoContext.Provider>
  );
}
