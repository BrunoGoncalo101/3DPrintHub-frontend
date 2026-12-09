import { useState } from "react";
import { Link } from "react-router-dom";
import "../styles/LoginPage.css";
import { pedirRecuperacao } from "../services/authService.js";

function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [aEnviar, setAEnviar] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setErro("");
    setAEnviar(true);
    try {
      const resposta = await pedirRecuperacao(email.trim());
      setMensagem(resposta.message);
    } catch (err) {
      setErro(err.message);
    } finally {
      setAEnviar(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-card">
        <h1>Recuperar palavra-passe</h1>
        <p className="login-sub">
          Indica o email da tua conta e enviamos-te um link para criares uma
          nova palavra-passe.
        </p>

        {erro && (
          <div className="login-alerta">
            <div>
              <strong>ERRO</strong>
              <p>{erro}</p>
            </div>
            <button type="button" onClick={() => setErro("")}>
              ✕
            </button>
          </div>
        )}

        {/* Depois de enviar mostra a mensagem da API em vez do formulário */}
        {mensagem ? (
          <p className="login-sucesso" role="status">
            {mensagem}
          </p>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="login-campo">
              <label htmlFor="email-recuperar">
                <span>E-mail da conta</span>
              </label>
              <input
                id="email-recuperar"
                type="email"
                placeholder="o.teu@email.pt"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="login-btn" disabled={aEnviar}>
              {aEnviar ? "A enviar..." : "Enviar link →"}
            </button>
          </form>
        )}

        <p className="login-registo">
          Lembraste-te? <Link to="/login">Inicia sessão</Link>
        </p>
      </section>
    </main>
  );
}

export default ForgotPasswordPage;
