import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import "../styles/LoginPage.css";
import { redefinirPassword } from "../services/authService.js";

function ResetPasswordPage() {
  const [parametros] = useSearchParams();
  const token = parametros.get("token") ?? ""; // vem no link: ?token=...

  const [password, setPassword] = useState("");
  const [confirmacao, setConfirmacao] = useState("");
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [erro, setErro] = useState("");
  const [concluido, setConcluido] = useState(false);
  const [aEnviar, setAEnviar] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setErro("");

    // As mesmas regras do back-end: 8 a 72 caracteres
    if (password.length < 8 || password.length > 72) {
      setErro("A palavra-passe tem de ter entre 8 e 72 caracteres.");
      return;
    }
    if (password !== confirmacao) {
      setErro("As palavras-passe não são iguais.");
      return;
    }

    setAEnviar(true);
    try {
      await redefinirPassword(token, password);
      setConcluido(true);
    } catch (err) {
      setErro(err.message);
    } finally {
      setAEnviar(false);
    }
  }

  // Sem token no endereço não há nada a fazer
  if (!token) {
    return (
      <main className="login-page">
        <section className="login-card">
          <h1>Link inválido</h1>
          <p className="login-sub">
            Este link de recuperação não é válido. Pede um novo.
          </p>
          <p className="login-registo">
            <Link to="/recuperar-password">Pedir novo link</Link>
          </p>
        </section>
      </main>
    );
  }

  return (
    <main className="login-page">
      <section className="login-card">
        <h1>Nova palavra-passe</h1>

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

        {concluido ? (
          <>
            <p className="login-sucesso" role="status">
              Palavra-passe alterada. Já podes iniciar sessão.
            </p>
            <p className="login-registo">
              <Link to="/login">Iniciar sessão</Link>
            </p>
          </>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="login-campo">
              <label htmlFor="nova-password">
                <span>Nova palavra-passe</span>
                <span>Mín. 8 chars</span>
              </label>
              <div className="login-pass">
                <input
                  id="nova-password"
                  type={mostrarPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  minLength={8}
                  maxLength={72}
                  autoComplete="new-password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setMostrarPassword(!mostrarPassword)}
                >
                  {mostrarPassword ? "Esconder" : "Ver"}
                </button>
              </div>
            </div>

            <div className="login-campo">
              <label htmlFor="confirmar-password">
                <span>Repete a palavra-passe</span>
              </label>
              <input
                id="confirmar-password"
                type={mostrarPassword ? "text" : "password"}
                value={confirmacao}
                onChange={(e) => setConfirmacao(e.target.value)}
                maxLength={72}
                autoComplete="new-password"
                required
              />
            </div>

            <button type="submit" className="login-btn" disabled={aEnviar}>
              {aEnviar ? "A guardar..." : "Guardar palavra-passe →"}
            </button>
          </form>
        )}
      </section>
    </main>
  );
}

export default ResetPasswordPage;
