import { useState } from "react";
import { alterarPassword } from "../services/utilizadorService.js";
import "../styles/PerfilPage.css";

export default function AlterarPassword() {
  const [atual, setAtual] = useState("");
  const [nova, setNova] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [aGuardar, setAGuardar] = useState(false);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");

  async function submeter(e) {
    e.preventDefault();
    setAviso("");

    if (nova.length < 8 || nova.length > 72) {
      setErro("A nova palavra-passe tem de ter entre 8 e 72 caracteres.");
      return;
    }
    if (nova !== confirmar) {
      setErro("A nova palavra-passe e a confirmação não coincidem.");
      return;
    }

    setErro("");
    setAGuardar(true);
    try {
      await alterarPassword({ atual, nova });
      setAtual("");
      setNova("");
      setConfirmar("");
      setAviso("Palavra-passe alterada.");
    } catch (err) {
      // Por exemplo, quando a palavra-passe atual está errada
      setErro(err.message);
    } finally {
      setAGuardar(false);
    }
  }

  return (
    <section className="pf-card">
      <h2>Mudar a palavra-passe</h2>
      <p className="pf-suave">Escolhe uma palavra-passe nova, com 8 a 72 caracteres.</p>

      {aviso && <p className="pf-ok">{aviso}</p>}

      <form onSubmit={submeter}>
        <div className="pf-campo">
          <label htmlFor="pw-atual">Palavra-passe atual</label>
          <input
            id="pw-atual"
            type="password"
            autoComplete="current-password"
            value={atual}
            onChange={(e) => setAtual(e.target.value)}
            required
          />
        </div>

        <div className="pf-campo">
          <label htmlFor="pw-nova">Nova palavra-passe</label>
          <input
            id="pw-nova"
            type="password"
            autoComplete="new-password"
            value={nova}
            onChange={(e) => setNova(e.target.value)}
            required
          />
        </div>

        <div className="pf-campo">
          <label htmlFor="pw-confirmar">Confirmar a nova palavra-passe</label>
          <input
            id="pw-confirmar"
            type="password"
            autoComplete="new-password"
            value={confirmar}
            onChange={(e) => setConfirmar(e.target.value)}
            required
          />
        </div>

        {erro && <p className="pf-erro">{erro}</p>}

        <div className="pf-botoes">
          <button type="submit" className="pf-btn" disabled={aGuardar}>
            {aGuardar ? "A guardar..." : "Alterar palavra-passe"}
          </button>
        </div>
      </form>
    </section>
  );
}