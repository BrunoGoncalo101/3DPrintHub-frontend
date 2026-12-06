import logo from "../assets/logo.png";
import { useCarrinho } from "../context/useCarrinho.js";
import "./Header.css";
import { useAuth } from "../context/useAuth.js";
import NotificationBell from "./NotificationBell.jsx"; // NOVO (tarefa 115)
import { Link, NavLink, useNavigate, useLocation } from "react-router-dom";

export default function Header() {
  // Número de artigos no carrinho (muda sempre que se adiciona ou remove)
  const { totalItens } = useCarrinho();
const { autenticado, eAdmin, terminarSessao } = useAuth();
const navigate = useNavigate();
const { pathname } = useLocation();

// O menu de admin só aparece a administradores, dentro das páginas /admin
const emAdmin = eAdmin && pathname.startsWith("/admin");

function sair() {
  terminarSessao();
  navigate("/");
}

function alternarAdmin() {
  navigate(emAdmin ? "/" : "/admin/encomendas");
}
  return (
    <header className="cabecalho">
      <div className="cabecalho-topo">
        <Link to="/" className="marca">
          <img src={logo} alt="Logótipo 3D Print Hub" className="marca-logo" />
          <div>
            <p className="marca-nome">3D Print Hub</p>
            <p className="marca-slogan">Tecnologia aditiva</p>
          </div>
        </Link>
        {emAdmin && <span className="marca-admin">Admin</span>}

{/* O botão só aparece a quem tem perfil ADMIN */}
{eAdmin && (
  <button
    type="button"
    className="auth-botao auth-botao-contorno botao-modo-admin"
    onClick={alternarAdmin}
  >
    {emAdmin ? "Sair do modo admin" : "Modo admin"}
  </button>
)}

        {/* O sino só aparece com sessão iniciada */}
        {autenticado && <NotificationBell />}

        <Link to="/carrinho" className="botao-carrinho">
          Carrinho <span className="carrinho-contador">{totalItens}</span>
        </Link>
        {autenticado ? (
          <button
            type="button"
            className="auth-botao auth-botao-contorno"
            onClick={sair}
          >
            Terminar sessão
          </button>
        ) : (
          <div className="auth-botoes">
            <Link to="/login" className="auth-botao auth-botao-contorno">
              Entrar
            </Link>
            <Link to="/registo" className="auth-botao auth-botao-gradiente">
              Registo
            </Link>
          </div>
        )}
      </div>

      <nav className="cabecalho-menu">
        {emAdmin ? (
          <>
            <NavLink to="/admin/encomendas">Lista de Encomendas</NavLink>
            <NavLink to="/admin/ficheiros">Ficheiros</NavLink>
          </>
        ) : (
          <>
            <NavLink to="/catalogo">Catálogo Geral</NavLink>
            <NavLink to="/impressao">Impressão Sob Medida (STL)</NavLink>
            <NavLink to="/materiais">Materiais &amp; Fichas Técnicas</NavLink>
            {autenticado && <NavLink to="/pedidos">Os meus pedidos</NavLink>}
            {autenticado && (
              <NavLink to="/encomendas">As Minhas Encomendas</NavLink>
            )}
          </>
        )}
      </nav>
    </header>
  );
}
