export default function ConfirmarAcao({
  texto,
  aGuardar,
  onConfirmar,
  onCancelar,
}) {
  return (
    <div className="admin-cartao admin-confirmar" role="alertdialog">
      <p>{texto}</p>
      <div className="admin-guardar-botoes">
        <button
          type="button"
          className="admin-botao admin-botao-escuro"
          onClick={onCancelar}
          disabled={aGuardar}
        >
          Cancelar
        </button>
        <button
          type="button"
          className="admin-botao admin-botao-roxo"
          onClick={onConfirmar}
          disabled={aGuardar}
        >
          {aGuardar ? "A guardar..." : "Confirmar"}
        </button>
      </div>
    </div>
  );
}