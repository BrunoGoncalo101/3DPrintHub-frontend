import logo from "../assets/logo.png";
import { useCarrinho } from "../context/useCarrinho.js";
import "./Header.css";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth.js";
import { useAdmin } from "../context/useAdmin.js";
import NotificationBell from "./NotificationBell.jsx";

export default function Header() {
  // Número de artigos no carrinho (muda sempre que se adiciona ou remove)
  const { totalItens } = useCarrinho();
  const { autenticado, admin, terminarSessao } = useAuth();
  const { modoAdmin, alterarModoAdmin } = useAdmin();
  const navigate = useNavigate();

  function sair() {
    terminarSessao();
    navigate("/");
  }

  // Liga e desliga o modo admin (o botão só aparece a contas de administrador)
  function alternarAdmin() {
    alterarModoAdmin(!modoAdmin);
    navigate(modoAdmin ? "/" : "/admin/encomendas");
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
        {modoAdmin && <span className="marca-admin">Admin</span>}

        {/* O botão só aparece a quem entrou com uma conta de administrador */}
        {admin && (
          <button
            type="button"
            className="auth-botao auth-botao-contorno botao-modo-admin"
            onClick={alternarAdmin}
          >
            {modoAdmin ? "Sair do modo admin" : "Modo admin"}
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
        {modoAdmin ? (
          <>
            <NavLink to="/admin/encomendas">Lista de Encomendas</NavLink>
            <NavLink to="/admin/ficheiros">Ficheiros</NavLink>
            {/* (gerir produtos) */}
            <NavLink to="/admin/produtos">Produtos</NavLink>
            {/* (gerir materiais e cores) */}
            <NavLink to="/admin/materiais">Materiais</NavLink>
            {/* (estatísticas) */}
            <NavLink to="/admin/estatisticas">Estatísticas</NavLink>
            {/* (stock) */}
            <NavLink to="/admin/stock">Stock</NavLink>
            {/* (auditoria) */}
            <NavLink to="/admin/auditoria">Auditoria</NavLink>
            {/* ALTERADO: estes dois links estavam no menu do cliente */}
            <NavLink to="/admin/utilizadores">Utilizadores</NavLink>
            <NavLink to="/admin/categorias">Categorias</NavLink>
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
            {/* NOVO: link para o perfil (só com sessão iniciada) */}
            {autenticado && <NavLink to="/perfil">O meu Perfil</NavLink>}
          </>
        )}
      </nav>
    </header>
  );
}
