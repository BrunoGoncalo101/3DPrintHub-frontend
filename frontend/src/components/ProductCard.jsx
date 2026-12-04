import { useState } from "react"; 
import { Link, useNavigate } from "react-router-dom";
import "./ProductCard.css";
import { urlImagem } from "../services/API";

// Formata um número como preço em euros
function formatarPreco(valor) {
  return valor.toLocaleString("pt-PT", { style: "currency", currency: "EUR" });
}

// Todos os campos vêm da API (name, description, basePrice, imageUrl,
// material, rating, ratingCount, layerHeight, oldPrice)
export default function ProductCard({ produto }) {
  const navigate = useNavigate();
  const [imagemFalhou, setImagemFalhou] = useState(false); // Fica true se a imagem não carregar.
  const imagem = urlImagem(produto.imageUrl); 
  
  return (
    <article className="cartao-produto">
      <div className="cartao-imagem">
        <span className="cartao-material">{produto.material}</span>
        {/* Se a imagem falhar, mostra o ⬡ como quando não há imagem */}
        {imagem && !imagemFalhou ? (
          <img
            src={imagem}
            alt={produto.name}
            onError={() => setImagemFalhou(true)}
          />
        ) : (
          <span className="cartao-sem-imagem">⬡</span>
        )}
      </div>
      <div className="cartao-info">
        {/* Avaliação e altura da camada vêm da API (só aparecem se existirem) */}
        {produto.rating != null && (
          <div className="cartao-detalhes">
            <span>
              ★ {Number(produto.rating).toFixed(1)} ({produto.ratingCount ?? 0})
            </span>
            {produto.layerHeight != null && (
              <span className="cartao-camada">
                {Number(produto.layerHeight).toFixed(2)}mm
              </span>
            )}
          </div>
        )}
        <Link to={`/produtos/${produto.id}`} className="cartao-nome">
          {produto.name}
        </Link>
        <p className="cartao-descricao">{produto.description}</p>
        <div className="cartao-rodape">
          <p className="cartao-preco">
            {formatarPreco(produto.basePrice)}
            {/* precoAntigo -> oldPrice (vem da API) */}
            {produto.oldPrice != null && (
              <span className="cartao-preco-antigo">
                {formatarPreco(Number(produto.oldPrice))}
              </span>
            )}
          </p>
          {/* O carrinho precisa de material e cor, que se escolhem na página do produto */}
          <button
            type="button"
            className="cartao-adicionar"
            aria-label="Escolher material e cor"
            title="Escolher material e cor"
            onClick={() => navigate(`/produtos/${produto.id}`)}
          >
            +
          </button>
        </div>
      </div>
    </article>
  );
}