import { useEffect } from "react";
import "./ConfirmDialog.css";

export default function ConfirmDialog({ mensagem, onConfirmar, onCancelar }) {
  // Fecha com a tecla Esc
  useEffect(() => {
    function tecla(e) {
      if (e.key === "Escape") onCancelar();
    }
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [onCancelar]);

  return (
    <div className="confirmar-fundo" onClick={onCancelar}>
      <div
        className="confirmar-caixa"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirmar-titulo"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="confirmar-titulo">Tem a certeza?</h2>
        <p>{mensagem}</p>
        <div className="confirmar-botoes">
          <button
            type="button"
            className="confirmar-botao confirmar-cancelar"
            onClick={onCancelar}
            autoFocus
          >
            Cancelar
          </button>
          <button
            type="button"
            className="confirmar-botao confirmar-sim"
            onClick={onConfirmar}
          >
            Sim, desativar
          </button>
        </div>
      </div>
    </div>
  );
}
